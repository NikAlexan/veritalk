"""Tests of sharing a report and of /v0/shared-reports (VRT-56) against a real PostgreSQL.
Skipped when TEST_DATABASE_URL is not set.

The tests delete all users, reports and shares, so TEST_DATABASE_URL must point to a throwaway
database, as for tests/test_migrations.py.

Email confirmation is not built yet (SR-10, open point 7 of docs/07), so the tests confirm an
email by setting `email_verified` in the database.
"""

import os

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text, update
from sqlalchemy.orm import Session

from app.analysis import AnalysisResult, Finding, RiskLevel, get_analyzer
from app.db import get_session
from app.main import app
from app.models import Share, User

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
TEST_SECRET = "test-only-secret-0123456789abcdef0123456789"
PASSWORD = "correct horse battery"
UNKNOWN_ID = "8c5e2a1f-3f7b-4d0e-9a51-1b2c3d4e5f60"

OWNER = "alice@example.com"
RELATIVE = "bob@example.com"

DIALOGUE = [
    {"speaker": "user", "text": "Как ты?"},
    {"speaker": "other", "text": "Я больше не хочу жить."},
]


class FakeAnalyzer:
    def analyze(self, text: str) -> AnalysisResult:
        return AnalysisResult(
            level=RiskLevel.HIGH,
            evidence=("не хочу жить",),
            model_version="fake-1",
            findings=(Finding(type="desire_to_die", phrase="не хочу жить"),),
        )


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
        connection.execute(text("TRUNCATE users, shares CASCADE"))
    yield engine
    engine.dispose()


@pytest.fixture
def client(engine):
    def session():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session
    app.dependency_overrides[get_analyzer] = FakeAnalyzer
    yield TestClient(app)
    app.dependency_overrides.clear()


def sign_up(client, email: str, display_name: str | None = None) -> dict[str, str]:
    body = {"email": email, "password": PASSWORD}
    if display_name is not None:
        body["display_name"] = display_name
    response = client.post("/v0/auth/register", json=body)
    assert response.status_code == 201
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    for scope in ("analysis", "storage"):
        consent = {"granted": True, "text_version": "1.0"}
        assert client.put(f"/v0/consents/{scope}", json=consent, headers=headers).status_code == 200
    return headers


def verify(engine, email: str) -> None:
    """Stands in for the email confirmation, which is not built yet."""
    with engine.begin() as connection:
        connection.execute(update(User).where(User.email == email).values(email_verified=True))


def save_report(client, headers) -> str:
    response = client.post("/v0/analyses", json={"utterances": DIALOGUE}, headers=headers)
    assert response.status_code == 200
    return response.json()["id"]


def share(client, headers, report_id: str, email: str):
    return client.post(
        f"/v0/reports/{report_id}/shares", json={"recipient_email": email}, headers=headers
    )


def assert_problem(response, status: int, code: str) -> dict:
    assert response.status_code == status
    assert response.headers["content-type"].startswith("application/problem+json")
    body = response.json()
    assert body["status"] == status
    assert body["code"] == code
    return body


def count_shares(engine) -> int:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(Share))


@pytest.fixture
def owner(client):
    return sign_up(client, OWNER, display_name="Alice")


def test_the_answer_does_not_reveal_whether_an_account_has_the_email(client, owner):
    sign_up(client, RELATIVE)
    report_id = save_report(client, owner)

    registered = share(client, owner, report_id, RELATIVE)
    unknown = share(client, owner, report_id, "nobody@example.com")

    assert registered.status_code == unknown.status_code == 201
    assert registered.headers["content-type"] == unknown.headers["content-type"]
    assert set(registered.json()) == set(unknown.json()) == {"id", "recipient_email", "created_at"}
    assert registered.json()["recipient_email"] == RELATIVE
    assert unknown.json()["recipient_email"] == "nobody@example.com"
    # The recipient's display name is never in the answer.
    assert "display_name" not in registered.text


def test_the_owner_lists_open_shares_and_sees_the_count(client, owner):
    report_id = save_report(client, owner)
    first = share(client, owner, report_id, RELATIVE).json()
    second = share(client, owner, report_id, "carol@example.com").json()

    listed = client.get(f"/v0/reports/{report_id}/shares", headers=owner)

    assert listed.status_code == 200
    assert listed.json() == {"items": [first, second]}
    assert client.get(f"/v0/reports/{report_id}", headers=owner).json()["share_count"] == 2
    items = client.get("/v0/reports", headers=owner).json()["items"]
    assert items[0]["share_count"] == 2


def test_the_email_is_compared_without_regard_to_letter_case(client, owner):
    report_id = save_report(client, owner)

    created = share(client, owner, report_id, "Bob@Example.COM")

    assert created.status_code == 201
    assert created.json()["recipient_email"] == RELATIVE
    assert_problem(share(client, owner, report_id, "BOB@example.com"), 409, "already_shared")


def test_cannot_share_with_yourself(client, owner):
    report_id = save_report(client, owner)

    assert_problem(
        share(client, owner, report_id, "Alice@Example.com"), 422, "cannot_share_with_self"
    )


def test_a_bad_email_is_a_validation_error(client, owner):
    report_id = save_report(client, owner)

    body = assert_problem(share(client, owner, report_id, "not an email"), 422, "validation_error")

    assert body["errors"][0]["field"] == "recipient_email"
    assert "not an email" not in str(body)


def test_another_users_report_cannot_be_shared(client, engine, owner):
    report_id = save_report(client, owner)
    stranger = sign_up(client, "mallory@example.com")

    assert_problem(share(client, stranger, report_id, RELATIVE), 404, "not_found")
    assert_problem(
        client.get(f"/v0/reports/{report_id}/shares", headers=stranger), 404, "not_found"
    )
    assert_problem(
        client.get(f"/v0/reports/{report_id}/share-preview", headers=stranger), 404, "not_found"
    )
    assert count_shares(engine) == 0


@pytest.mark.parametrize("report_id", [UNKNOWN_ID, "not-a-uuid"])
def test_an_unknown_report_cannot_be_shared(client, owner, report_id):
    assert_problem(share(client, owner, report_id, RELATIVE), 404, "not_found")


def test_an_unconfirmed_recipient_sees_no_shares(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]

    listed = client.get("/v0/shared-reports", headers=relative)

    assert listed.status_code == 200
    assert listed.json() == {"items": [], "next_cursor": None}
    assert_problem(client.get(f"/v0/shared-reports/{share_id}", headers=relative), 404, "not_found")
    # The share is kept and shows once the email is confirmed.
    assert count_shares(engine) == 1


def test_a_confirmed_recipient_sees_the_shared_report(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    verify(engine, RELATIVE)
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]

    listed = client.get("/v0/shared-reports", headers=relative).json()
    opened = client.get(f"/v0/shared-reports/{share_id}", headers=relative)

    assert [item["share_id"] for item in listed["items"]] == [share_id]
    assert listed["items"][0]["owner"] == {"email": OWNER, "display_name": "Alice"}
    assert listed["items"][0]["level"] == "high"
    assert listed["next_cursor"] is None
    assert opened.status_code == 200
    report = opened.json()
    assert report["share_id"] == share_id
    assert report["owner"] == {"email": OWNER, "display_name": "Alice"}
    assert report["shared_at"]
    assert report["level"] == "high"
    # The relative gets the phrases without their positions (RD-2), and no owner's fields.
    assert report["risk_indicators"] == [
        {"type": "desire_to_die", "speaker": "other", "phrase": "не хочу жить", "unclear": False}
    ]
    assert "id" not in report
    assert "share_count" not in report


def test_an_account_registered_and_confirmed_later_sees_the_share(client, engine, owner):
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, "Bob@Example.com").json()["id"]

    relative = sign_up(client, RELATIVE)
    assert client.get("/v0/shared-reports", headers=relative).json()["items"] == []
    verify(engine, RELATIVE)

    items = client.get("/v0/shared-reports", headers=relative).json()["items"]
    assert [item["share_id"] for item in items] == [share_id]


def test_a_share_is_seen_only_by_its_recipient(client, engine, owner):
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]
    other = sign_up(client, "carol@example.com")
    verify(engine, "carol@example.com")

    assert client.get("/v0/shared-reports", headers=other).json()["items"] == []
    assert_problem(client.get(f"/v0/shared-reports/{share_id}", headers=other), 404, "not_found")
    # The owner cannot open their own report as a relative either.
    verify(engine, OWNER)
    assert_problem(client.get(f"/v0/shared-reports/{share_id}", headers=owner), 404, "not_found")


def test_closing_access_gives_the_relative_403(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    verify(engine, RELATIVE)
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]

    closed = client.delete(f"/v0/reports/{report_id}/shares/{share_id}", headers=owner)

    assert closed.status_code == 204
    assert_problem(
        client.get(f"/v0/shared-reports/{share_id}", headers=relative), 403, "access_closed"
    )
    assert client.get("/v0/shared-reports", headers=relative).json()["items"] == []
    assert client.get(f"/v0/reports/{report_id}/shares", headers=owner).json() == {"items": []}
    assert client.get(f"/v0/reports/{report_id}", headers=owner).json()["share_count"] == 0
    # A closed share is not listed, so closing it again is 404, and the report can be shared again.
    assert_problem(
        client.delete(f"/v0/reports/{report_id}/shares/{share_id}", headers=owner), 404, "not_found"
    )
    assert share(client, owner, report_id, RELATIVE).status_code == 201


@pytest.mark.parametrize("share_id", [UNKNOWN_ID, "not-a-uuid"])
def test_closing_an_unknown_share_is_404(client, owner, share_id):
    report_id = save_report(client, owner)

    response = client.delete(f"/v0/reports/{report_id}/shares/{share_id}", headers=owner)

    assert_problem(response, 404, "not_found")


def test_a_share_of_another_report_cannot_be_closed_through_this_one(client, owner):
    first = save_report(client, owner)
    second = save_report(client, owner)
    share_id = share(client, owner, first, RELATIVE).json()["id"]

    response = client.delete(f"/v0/reports/{second}/shares/{share_id}", headers=owner)

    assert_problem(response, 404, "not_found")


def test_a_deleted_report_gives_the_relative_404(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    verify(engine, RELATIVE)
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]

    assert client.delete(f"/v0/reports/{report_id}", headers=owner).status_code == 204

    assert_problem(client.get(f"/v0/shared-reports/{share_id}", headers=relative), 404, "not_found")
    assert count_shares(engine) == 0


def test_the_preview_equals_the_relatives_view(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    verify(engine, RELATIVE)
    report_id = save_report(client, owner)
    share_id = share(client, owner, report_id, RELATIVE).json()["id"]

    preview = client.get(f"/v0/reports/{report_id}/share-preview", headers=owner)
    seen = client.get(f"/v0/shared-reports/{share_id}", headers=relative).json()

    assert preview.status_code == 200
    expected = {**seen, "share_id": None, "shared_at": None}
    assert preview.json() == expected


def test_shared_reports_come_in_pages_newest_first(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    verify(engine, RELATIVE)
    ids = [
        share(client, owner, save_report(client, owner), RELATIVE).json()["id"] for _ in range(3)
    ]

    first = client.get("/v0/shared-reports", params={"limit": 2}, headers=relative).json()
    second = client.get(
        "/v0/shared-reports", params={"limit": 2, "cursor": first["next_cursor"]}, headers=relative
    ).json()

    assert [item["share_id"] for item in first["items"]] == [ids[2], ids[1]]
    assert [item["share_id"] for item in second["items"]] == [ids[0]]
    assert second["next_cursor"] is None


@pytest.mark.parametrize(
    ("params", "field"), [({"limit": 0}, "limit"), ({"cursor": "x"}, "cursor")]
)
def test_rejects_a_bad_page_request(client, params, field):
    relative = sign_up(client, RELATIVE)

    response = client.get("/v0/shared-reports", params=params, headers=relative)

    body = assert_problem(response, 422, "validation_error")
    assert body["errors"][0]["field"] == field


def test_deleting_the_recipients_account_deletes_the_shares_to_their_email(client, engine, owner):
    relative = sign_up(client, RELATIVE)
    report_id = save_report(client, owner)
    share(client, owner, report_id, RELATIVE)
    share(client, owner, report_id, "carol@example.com")

    assert client.delete("/v0/me", headers=relative).status_code == 204

    shares = client.get(f"/v0/reports/{report_id}/shares", headers=owner).json()["items"]
    assert [item["recipient_email"] for item in shares] == ["carol@example.com"]


def test_deleting_the_owners_account_deletes_their_shares(client, engine, owner):
    report_id = save_report(client, owner)
    share(client, owner, report_id, RELATIVE)

    assert client.delete("/v0/me", headers=owner).status_code == 204

    assert count_shares(engine) == 0


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", f"/v0/reports/{UNKNOWN_ID}/shares"),
        ("post", f"/v0/reports/{UNKNOWN_ID}/shares"),
        ("delete", f"/v0/reports/{UNKNOWN_ID}/shares/{UNKNOWN_ID}"),
        ("get", f"/v0/reports/{UNKNOWN_ID}/share-preview"),
        ("get", "/v0/shared-reports"),
        ("get", f"/v0/shared-reports/{UNKNOWN_ID}"),
    ],
)
def test_sharing_needs_a_token(client, method, path):
    kwargs = {"json": {"recipient_email": RELATIVE}} if method == "post" else {}
    assert_problem(client.request(method, path, **kwargs), 401, "unauthorized")
