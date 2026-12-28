"""Tests of /v0/consents and of the consent check before analysis, against a real PostgreSQL.
Skipped when TEST_DATABASE_URL is not set.

The tests delete all users, so TEST_DATABASE_URL must point to a throwaway database, as for
tests/test_migrations.py.
"""

import os
from datetime import datetime

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

from app.consent import AnalysisConsent, has_consent
from app.db import get_session
from app.main import app
from app.models import ConsentChange, User
from app.problems import ProblemError, problem_error

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
TEST_SECRET = "test-only-secret-0123456789abcdef0123456789"

PASSWORD = "correct horse battery"
OFF = {"granted": False, "text_version": None, "changed_at": None}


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


def _override_session(target: FastAPI, engine) -> None:
    def session():
        with Session(engine) as session:
            yield session

    target.dependency_overrides[get_session] = session


@pytest.fixture
def client(engine):
    _override_session(app, engine)
    yield TestClient(app)
    app.dependency_overrides.clear()


# POST /v0/analyses is built in VRT-55. This app stands in for it with the same path and the same
# dependency, so the check is tested on the answers that the contract gives that endpoint: 403
# `consent_required` without consent, and with consent the route answers 503
# `analysis_unavailable`, as the server will while no model exists.
analyses = FastAPI()
analyses.add_exception_handler(ProblemError, problem_error)


@analyses.post("/v0/analyses")
def analyse(user: AnalysisConsent) -> None:
    raise ProblemError(503, "analysis_unavailable", "Analysis is unavailable")


@pytest.fixture
def analysis_client(engine):
    _override_session(analyses, engine)
    yield TestClient(analyses)
    analyses.dependency_overrides.clear()


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def sign_up(client, email: str = "alice@example.com") -> dict[str, str]:
    response = client.post("/v0/auth/register", json={"email": email, "password": PASSWORD})
    assert response.status_code == 201
    return bearer(response.json()["access_token"])


def set_consent(client, headers, scope: str, granted: bool, version: str = "1.0") -> dict:
    response = client.put(
        f"/v0/consents/{scope}",
        json={"granted": granted, "text_version": version},
        headers=headers,
    )
    assert response.status_code == 200
    return response.json()


def assert_problem(response, status: int, code: str) -> dict:
    assert response.status_code == status
    assert response.headers["content-type"].startswith("application/problem+json")
    body = response.json()
    assert body["status"] == status
    assert body["code"] == code
    return body


def analyse_request(client, headers):
    utterances = [
        {"speaker": "user", "text": "Как ты?"},
        {"speaker": "other", "text": "Нормально."},
    ]
    return client.post("/v0/analyses", json={"utterances": utterances}, headers=headers)


# Reading and changing consents


def test_both_consents_are_off_for_a_new_user(client):
    headers = sign_up(client)

    response = client.get("/v0/consents", headers=headers)

    assert response.status_code == 200
    assert response.json() == {"analysis": OFF, "storage": OFF}


def test_granting_a_consent_keeps_the_text_version_and_the_time(client):
    headers = sign_up(client)

    consents = set_consent(client, headers, "analysis", True, "1.2")

    analysis = consents["analysis"]
    assert analysis["granted"] is True
    assert analysis["text_version"] == "1.2"
    assert datetime.fromisoformat(analysis["changed_at"]).tzinfo is not None
    # The two consents are separate (FR-2).
    assert consents["storage"] == OFF
    assert client.get("/v0/consents", headers=headers).json() == consents


def test_withdrawing_a_consent_turns_it_off(client):
    headers = sign_up(client)
    set_consent(client, headers, "storage", True)

    consents = set_consent(client, headers, "storage", False, "1.1")

    assert consents["storage"]["granted"] is False
    assert consents["storage"]["text_version"] == "1.1"
    assert consents["storage"]["changed_at"] is not None
    assert consents["analysis"] == OFF


def test_every_change_is_kept(client, engine):
    headers = sign_up(client)
    set_consent(client, headers, "analysis", True, "1.0")
    set_consent(client, headers, "analysis", False, "1.0")
    set_consent(client, headers, "analysis", True, "1.1")

    with Session(engine) as session:
        history = session.execute(
            select(ConsentChange.granted, ConsentChange.text_version).order_by(ConsentChange.id)
        ).all()
    assert history == [(True, "1.0"), (False, "1.0"), (True, "1.1")]


def test_consents_of_one_user_do_not_change_another(client):
    alice = sign_up(client)
    bob = sign_up(client, "bob@example.com")

    set_consent(client, alice, "analysis", True)

    assert client.get("/v0/consents", headers=bob).json() == {"analysis": OFF, "storage": OFF}


@pytest.mark.parametrize(
    ("scope", "body", "field"),
    [
        ("audio", {"granted": True, "text_version": "1.0"}, "scope"),
        ("analysis", {"granted": True}, "text_version"),
        ("analysis", {"text_version": "1.0"}, "granted"),
        ("analysis", {"granted": True, "text_version": ""}, "text_version"),
        ("analysis", {"granted": True, "text_version": "x" * 33}, "text_version"),
        ("analysis", {"granted": True, "text_version": "1.0", "extra": 1}, "extra"),
    ],
)
def test_an_invalid_change_is_rejected(client, engine, scope, body, field):
    headers = sign_up(client)

    response = client.put(f"/v0/consents/{scope}", json=body, headers=headers)

    problem = assert_problem(response, 422, "validation_error")
    assert field in {error["field"] for error in problem["errors"]}
    with Session(engine) as session:
        assert session.scalar(select(func.count()).select_from(ConsentChange)) == 0


@pytest.mark.parametrize("method", ["get", "put"])
def test_consents_need_a_token(client, method):
    if method == "get":
        response = client.get("/v0/consents")
    else:
        response = client.put("/v0/consents/analysis", json={"granted": True, "text_version": "1"})

    assert_problem(response, 401, "unauthorized")


def test_deleting_the_account_deletes_its_consents(client, engine):
    headers = sign_up(client)
    set_consent(client, headers, "analysis", True)
    set_consent(client, headers, "storage", True)

    assert client.delete("/v0/me", headers=headers).status_code == 204

    with Session(engine) as session:
        assert session.scalar(select(func.count()).select_from(ConsentChange)) == 0


# The check before analysis


def test_analysis_without_consent_is_refused(client, analysis_client):
    headers = sign_up(client)

    response = analyse_request(analysis_client, headers)

    body = assert_problem(response, 403, "consent_required")
    assert body["title"] == "Consent to analysis is required"


def test_analysis_with_consent_goes_ahead(client, analysis_client):
    headers = sign_up(client)
    set_consent(client, headers, "analysis", True)

    response = analyse_request(analysis_client, headers)

    # The route behind the check is reached.
    assert_problem(response, 503, "analysis_unavailable")


def test_withdrawn_analysis_consent_refuses_the_next_analysis(client, analysis_client):
    headers = sign_up(client)
    set_consent(client, headers, "analysis", True)
    set_consent(client, headers, "analysis", False)

    assert_problem(analyse_request(analysis_client, headers), 403, "consent_required")


def test_storage_consent_alone_does_not_allow_analysis(client, analysis_client):
    headers = sign_up(client)
    set_consent(client, headers, "storage", True)

    assert_problem(analyse_request(analysis_client, headers), 403, "consent_required")


def test_analysis_needs_a_token_before_consent(client, analysis_client):
    assert_problem(analyse_request(analysis_client, {}), 401, "unauthorized")


def test_has_consent_follows_the_newest_change(client, engine):
    headers = sign_up(client)
    with Session(engine) as session:
        user_id = session.scalar(select(User.id))
        assert has_consent(session, user_id, "storage") is False

    set_consent(client, headers, "storage", True)
    with Session(engine) as session:
        assert has_consent(session, user_id, "storage") is True
        assert has_consent(session, user_id, "analysis") is False

    set_consent(client, headers, "storage", False)
    with Session(engine) as session:
        assert has_consent(session, user_id, "storage") is False
