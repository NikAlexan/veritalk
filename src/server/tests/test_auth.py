"""Tests of /v0/auth and /v0/me against a real PostgreSQL. Skipped when TEST_DATABASE_URL is not
set, except the token tests at the end, which need no database.

The tests delete all users, so TEST_DATABASE_URL must point to a throwaway database, as for
tests/test_migrations.py.
"""

import os
import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text, update
from sqlalchemy.orm import Session

from app.db import get_session
from app.main import app
from app.models import RefreshToken, User
from app.security import (
    ACCESS_TOKEN_LIFETIME,
    create_access_token,
    hash_password,
    read_access_token,
    verify_password,
)

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
TEST_SECRET = "test-only-secret-0123456789abcdef0123456789"

PASSWORD = "correct horse battery"
ALICE = {"email": "Alice@Example.com", "password": PASSWORD, "display_name": "Алиса"}


@pytest.fixture(autouse=True)
def secret(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", TEST_SECRET)


@pytest.fixture
def engine(monkeypatch):
    if not TEST_DATABASE_URL:
        pytest.skip("needs a throwaway PostgreSQL in TEST_DATABASE_URL")
    # migrations/env.py and app/db.py read DATABASE_URL, so point it at the test database.
    monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
    command.upgrade(Config("alembic.ini"), "head")
    engine = create_engine(TEST_DATABASE_URL)
    with engine.begin() as connection:
        connection.execute(text("TRUNCATE users CASCADE"))
    yield engine
    engine.dispose()


@pytest.fixture
def client(engine):
    def session():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session
    yield TestClient(app)
    app.dependency_overrides.clear()


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register(client, **changes) -> dict:
    response = client.post("/v0/auth/register", json={**ALICE, **changes})
    assert response.status_code == 201
    return response.json()


def assert_problem(response, status: int, code: str) -> dict:
    assert response.status_code == status
    assert response.headers["content-type"].startswith("application/problem+json")
    body = response.json()
    assert body["status"] == status
    assert body["code"] == code
    return body


# Registration


def test_register_signs_the_new_user_in(client):
    session = register(client)

    assert session["token_type"] == "bearer"
    assert session["expires_in"] == ACCESS_TOKEN_LIFETIME.total_seconds() == 900
    assert session["access_token"] and session["refresh_token"]
    user = session["user"]
    assert uuid.UUID(user["id"])
    # One address is one account in any letter case, so it is kept in lower case.
    assert user["email"] == "alice@example.com"
    assert user["display_name"] == "Алиса"
    assert user["email_verified"] is False
    assert datetime.fromisoformat(user["created_at"])


def test_display_name_is_optional(client):
    response = client.post(
        "/v0/auth/register", json={"email": "bob@example.com", "password": PASSWORD}
    )

    assert response.status_code == 201
    assert response.json()["user"]["display_name"] is None


def test_the_password_is_stored_only_as_an_argon2_hash(client, engine):
    register(client)

    with Session(engine) as session:
        stored = session.scalar(select(User.password_hash))
    assert PASSWORD not in stored
    assert stored.startswith("$argon2id$")


def test_an_email_cannot_be_registered_twice_in_any_case(client):
    register(client)

    response = client.post("/v0/auth/register", json={**ALICE, "email": "ALICE@example.COM"})

    assert_problem(response, 409, "email_taken")


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"password": "short-pw1"}, "password"),
        ({"password": "x" * 129}, "password"),
        ({"email": "not-an-email"}, "email"),
        ({"email": "a" * 250 + "@example.com"}, "email"),
        ({"display_name": ""}, "display_name"),
        ({"display_name": "x" * 51}, "display_name"),
        ({"phone": "+70000000000"}, "phone"),
    ],
)
def test_register_rejects_an_invalid_request(client, changes, field):
    response = client.post("/v0/auth/register", json={**ALICE, **changes})

    body = assert_problem(response, 422, "validation_error")
    assert [error["field"] for error in body["errors"]] == [field]


def test_a_rejected_password_is_not_repeated_in_the_answer(client):
    response = client.post("/v0/auth/register", json={**ALICE, "password": "Secret-41c"[:9]})

    assert response.status_code == 422
    assert "Secret-41" not in response.text


# Sign-in


def test_sign_in_with_the_right_password(client):
    registered = register(client)

    response = client.post(
        "/v0/auth/sign-in", json={"email": "ALICE@example.com", "password": PASSWORD}
    )

    assert response.status_code == 200
    session = response.json()
    assert session["user"] == registered["user"]
    assert session["refresh_token"] != registered["refresh_token"]


def test_wrong_password_and_unknown_email_get_the_same_answer(client):
    register(client)

    wrong_password = client.post(
        "/v0/auth/sign-in", json={"email": ALICE["email"], "password": "wrong password"}
    )
    unknown_email = client.post(
        "/v0/auth/sign-in", json={"email": "nobody@example.com", "password": PASSWORD}
    )

    assert_problem(wrong_password, 401, "invalid_credentials")
    assert wrong_password.json() == unknown_email.json()
    assert unknown_email.status_code == 401


def test_sign_in_rejects_a_password_over_the_limit(client):
    response = client.post(
        "/v0/auth/sign-in", json={"email": ALICE["email"], "password": "x" * 129}
    )

    assert_problem(response, 422, "validation_error")


# The signed-in user


def test_me_returns_the_signed_in_user(client):
    session = register(client)

    response = client.get("/v0/me", headers=bearer(session["access_token"]))

    assert response.status_code == 200
    assert response.json() == session["user"]


def expired_token(user_id: str) -> str:
    return create_access_token(uuid.UUID(user_id), now=datetime.now(UTC) - timedelta(hours=1))


def forged_token(user_id: str) -> str:
    claims = {
        "sub": user_id,
        "iss": "veritalk",
        "typ": "access",
        "iat": datetime.now(UTC),
        "exp": datetime.now(UTC) + timedelta(minutes=5),
    }
    return jwt.encode(claims, "another-secret-0123456789abcdef0123456789", algorithm="HS256")


@pytest.mark.parametrize(
    "headers",
    [
        lambda session: {},
        lambda session: {"Authorization": session["access_token"]},
        lambda session: bearer("not-a-token"),
        lambda session: bearer(expired_token(session["user"]["id"])),
        lambda session: bearer(forged_token(session["user"]["id"])),
        lambda session: bearer(session["refresh_token"]),
        lambda session: bearer(create_access_token(uuid.uuid4())),
    ],
    ids=["none", "no scheme", "malformed", "expired", "forged", "refresh token", "no such user"],
)
def test_me_rejects_a_bad_token(client, headers):
    session = register(client)

    response = client.get("/v0/me", headers=headers(session))

    assert_problem(response, 401, "unauthorized")
    assert response.headers["www-authenticate"] == "Bearer"


# Refresh and sign-out


def test_refresh_rotates_the_refresh_token(client):
    first = register(client)

    response = client.post("/v0/auth/refresh", json={"refresh_token": first["refresh_token"]})

    assert response.status_code == 200
    second = response.json()
    assert second["refresh_token"] != first["refresh_token"]
    assert client.get("/v0/me", headers=bearer(second["access_token"])).status_code == 200
    # The old refresh token stops working.
    again = client.post("/v0/auth/refresh", json={"refresh_token": first["refresh_token"]})
    assert_problem(again, 401, "invalid_refresh_token")


def test_reusing_an_exchanged_refresh_token_closes_every_session(client):
    first = register(client)
    second = client.post("/v0/auth/refresh", json={"refresh_token": first["refresh_token"]}).json()

    client.post("/v0/auth/refresh", json={"refresh_token": first["refresh_token"]})

    # The token from the second step was issued to whoever had the copied token, so it stops too.
    response = client.post("/v0/auth/refresh", json={"refresh_token": second["refresh_token"]})
    assert_problem(response, 401, "invalid_refresh_token")


@pytest.mark.parametrize("token", ["", "unknown-token"])
def test_refresh_rejects_an_unknown_token(client, token):
    response = client.post("/v0/auth/refresh", json={"refresh_token": token})

    assert_problem(response, 401, "invalid_refresh_token")


def test_refresh_rejects_an_expired_token(client, engine):
    session = register(client)
    with engine.begin() as connection:
        connection.execute(
            update(RefreshToken).values(expires_at=datetime.now(UTC) - timedelta(seconds=1))
        )

    response = client.post("/v0/auth/refresh", json={"refresh_token": session["refresh_token"]})

    assert_problem(response, 401, "invalid_refresh_token")


def test_sign_out_revokes_the_refresh_token(client):
    session = register(client)
    other = client.post("/v0/auth/sign-in", json={"email": ALICE["email"], "password": PASSWORD})

    response = client.post(
        "/v0/auth/sign-out",
        json={"refresh_token": session["refresh_token"]},
        headers=bearer(session["access_token"]),
    )

    assert response.status_code == 204
    assert response.content == b""
    refreshed = client.post("/v0/auth/refresh", json={"refresh_token": session["refresh_token"]})
    assert_problem(refreshed, 401, "invalid_refresh_token")
    # A session on another device stays signed in.
    other_token = other.json()["refresh_token"]
    assert client.post("/v0/auth/refresh", json={"refresh_token": other_token}).status_code == 200


def test_sign_out_cannot_revoke_another_users_token(client):
    alice = register(client)
    bob = register(client, email="bob@example.com")

    response = client.post(
        "/v0/auth/sign-out",
        json={"refresh_token": alice["refresh_token"]},
        headers=bearer(bob["access_token"]),
    )

    assert response.status_code == 204
    refreshed = client.post("/v0/auth/refresh", json={"refresh_token": alice["refresh_token"]})
    assert refreshed.status_code == 200


def test_sign_out_needs_a_token(client):
    session = register(client)

    response = client.post("/v0/auth/sign-out", json={"refresh_token": session["refresh_token"]})

    assert_problem(response, 401, "unauthorized")


# Deleting the account


def test_delete_account_removes_the_user_and_their_sessions(client, engine):
    session = register(client)
    register(client, email="bob@example.com")

    response = client.delete("/v0/me", headers=bearer(session["access_token"]))

    assert response.status_code == 204
    me = client.get("/v0/me", headers=bearer(session["access_token"]))
    assert_problem(me, 401, "unauthorized")
    refreshed = client.post("/v0/auth/refresh", json={"refresh_token": session["refresh_token"]})
    assert_problem(refreshed, 401, "invalid_refresh_token")
    signed_in = client.post(
        "/v0/auth/sign-in", json={"email": ALICE["email"], "password": PASSWORD}
    )
    assert_problem(signed_in, 401, "invalid_credentials")
    with Session(engine) as db:
        assert db.scalars(select(User.email)).all() == ["bob@example.com"]
        assert db.scalar(select(func.count()).select_from(RefreshToken)) == 1


def test_the_email_can_be_registered_again_after_deletion(client):
    session = register(client)
    client.delete("/v0/me", headers=bearer(session["access_token"]))

    response = client.post("/v0/auth/register", json=ALICE)

    assert response.status_code == 201
    assert response.json()["user"]["id"] != session["user"]["id"]


def test_delete_account_needs_a_token(client):
    response = client.delete("/v0/me")

    assert_problem(response, 401, "unauthorized")


# Tokens and passwords, without a database


def test_an_access_token_names_only_the_user():
    user_id = uuid.uuid4()
    token = create_access_token(user_id)

    claims = jwt.decode(token, TEST_SECRET, algorithms=["HS256"], issuer="veritalk")
    assert set(claims) == {"sub", "iss", "typ", "iat", "exp"}
    assert read_access_token(token) == user_id


def test_an_unsigned_token_is_rejected():
    claims = {"sub": str(uuid.uuid4()), "iss": "veritalk", "typ": "access", "iat": 0, "exp": 2**40}
    token = jwt.encode(claims, None, algorithm="none")

    assert read_access_token(token) is None


def test_a_token_without_a_type_is_rejected():
    now = datetime.now(UTC)
    claims = {"sub": str(uuid.uuid4()), "iss": "veritalk", "iat": now, "exp": now + timedelta(1)}
    token = jwt.encode(claims, TEST_SECRET, algorithm="HS256")

    assert read_access_token(token) is None


def test_a_short_secret_is_refused(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "too-short")

    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        create_access_token(uuid.uuid4())


def test_verify_password():
    stored = hash_password(PASSWORD)

    assert verify_password(stored, PASSWORD)
    assert not verify_password(stored, "wrong password")
    assert not verify_password(None, PASSWORD)
    assert not verify_password("not-a-hash", PASSWORD)


def test_without_a_secret_nothing_is_saved(client, engine, monkeypatch):
    monkeypatch.delenv("JWT_SECRET")

    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        client.post("/v0/auth/register", json=ALICE)

    with Session(engine) as session:
        assert session.scalar(select(func.count()).select_from(User)) == 0
