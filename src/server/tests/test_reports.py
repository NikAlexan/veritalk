"""Tests of /v0/reports against a real PostgreSQL. Skipped when TEST_DATABASE_URL is not set.

The tests delete all users and their reports, so TEST_DATABASE_URL must point to a throwaway
database, as for tests/test_migrations.py.
"""

import os

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

from app.analysis import AnalysisResult, Finding, RiskLevel, get_analyzer
from app.db import get_session
from app.main import app
from app.models import Report, ReportFinding

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
TEST_SECRET = "test-only-secret-0123456789abcdef0123456789"
PASSWORD = "correct horse battery"
UNKNOWN_ID = "8c5e2a1f-3f7b-4d0e-9a51-1b2c3d4e5f60"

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
        connection.execute(text("TRUNCATE users CASCADE"))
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


def sign_up(client, email: str = "alice@example.com") -> dict[str, str]:
    response = client.post("/v0/auth/register", json={"email": email, "password": PASSWORD})
    assert response.status_code == 201
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    for scope in ("analysis", "storage"):
        consent = {"granted": True, "text_version": "1.0"}
        assert client.put(f"/v0/consents/{scope}", json=consent, headers=headers).status_code == 200
    return headers


def save_report(client, headers) -> str:
    response = client.post("/v0/analyses", json={"utterances": DIALOGUE}, headers=headers)
    assert response.status_code == 200
    assert response.json()["saved"] is True
    return response.json()["id"]


def assert_problem(response, status: int, code: str) -> dict:
    assert response.status_code == status
    assert response.headers["content-type"].startswith("application/problem+json")
    body = response.json()
    assert body["status"] == status
    assert body["code"] == code
    return body


def count(engine, model) -> int:
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(model))


def test_opens_a_saved_report(client):
    headers = sign_up(client)
    report_id = save_report(client, headers)

    response = client.get(f"/v0/reports/{report_id}", headers=headers)

    assert response.status_code == 200
    report = response.json()
    assert report["id"] == report_id
    assert report["level"] == "high"
    assert report["languages"] == ["ru"]
    assert report["risk_indicators"] == [
        {"type": "desire_to_die", "speaker": "other", "phrase": "не хочу жить", "unclear": False}
    ]
    assert report["protective_factors"] == []
    assert report["model_version"] == "fake-1"
    assert report["taxonomy_version"] == "1.0"
    assert report["share_count"] == 0
    assert report["created_at"]


def test_lists_reports_newest_first_in_pages(client):
    headers = sign_up(client)
    ids = [save_report(client, headers) for _ in range(3)]

    first = client.get("/v0/reports", params={"limit": 2}, headers=headers).json()
    second = client.get(
        "/v0/reports", params={"limit": 2, "cursor": first["next_cursor"]}, headers=headers
    ).json()

    assert [item["id"] for item in first["items"]] == [ids[2], ids[1]]
    assert first["next_cursor"]
    assert [item["id"] for item in second["items"]] == [ids[0]]
    assert second["next_cursor"] is None
    # The list shows the level and the date, not the findings.
    assert set(first["items"][0]) == {"id", "level", "languages", "created_at", "share_count"}


def test_empty_list(client):
    headers = sign_up(client)

    assert client.get("/v0/reports", headers=headers).json() == {"items": [], "next_cursor": None}


@pytest.mark.parametrize(
    ("params", "field"),
    [
        ({"limit": 0}, "limit"),
        ({"limit": 101}, "limit"),
        ({"cursor": "not-a-cursor"}, "cursor"),
        ({"cursor": "WzFd"}, "cursor"),
    ],
)
def test_rejects_a_bad_page_request(client, params, field):
    headers = sign_up(client)

    response = client.get("/v0/reports", params=params, headers=headers)

    problem = assert_problem(response, 422, "validation_error")
    assert [error["field"] for error in problem["errors"]] == [field]


def test_a_user_sees_only_their_own_reports(client, engine):
    alice = sign_up(client, "alice@example.com")
    bob = sign_up(client, "bob@example.com")
    alice_report = save_report(client, alice)
    bob_report = save_report(client, bob)

    alice_list = client.get("/v0/reports", headers=alice).json()["items"]
    assert [item["id"] for item in alice_list] == [alice_report]

    # Another user's report is answered as one that does not exist.
    assert_problem(client.get(f"/v0/reports/{bob_report}", headers=alice), 404, "not_found")
    assert_problem(client.delete(f"/v0/reports/{bob_report}", headers=alice), 404, "not_found")
    assert client.delete("/v0/reports", headers=alice).status_code == 204

    assert client.get(f"/v0/reports/{bob_report}", headers=bob).status_code == 200
    assert count(engine, Report) == 1


def test_deletes_a_report_with_its_findings(client, engine):
    headers = sign_up(client)
    report_id = save_report(client, headers)
    kept_id = save_report(client, headers)

    response = client.delete(f"/v0/reports/{report_id}", headers=headers)

    assert response.status_code == 204
    assert response.content == b""
    assert client.get(f"/v0/reports/{report_id}", headers=headers).status_code == 404
    assert client.get(f"/v0/reports/{kept_id}", headers=headers).status_code == 200
    assert count(engine, ReportFinding) == 1
    # Deleting it again finds nothing.
    assert_problem(client.delete(f"/v0/reports/{report_id}", headers=headers), 404, "not_found")


def test_deletes_all_reports_of_the_user(client, engine):
    headers = sign_up(client)
    for _ in range(2):
        save_report(client, headers)

    response = client.delete("/v0/reports", headers=headers)

    assert response.status_code == 204
    assert client.get("/v0/reports", headers=headers).json()["items"] == []
    assert count(engine, Report) == 0
    assert count(engine, ReportFinding) == 0


def test_deleting_the_account_deletes_its_reports(client, engine):
    headers = sign_up(client)
    save_report(client, headers)

    assert client.delete("/v0/me", headers=headers).status_code == 204

    assert count(engine, Report) == 0
    assert count(engine, ReportFinding) == 0


@pytest.mark.parametrize("report_id", [UNKNOWN_ID, "42", "not-an-id"])
def test_unknown_or_malformed_report_is_a_problem_404(client, report_id):
    headers = sign_up(client)

    for response in (
        client.get(f"/v0/reports/{report_id}", headers=headers),
        client.delete(f"/v0/reports/{report_id}", headers=headers),
    ):
        assert_problem(response, 404, "not_found")
        assert response.json() == {
            "type": "about:blank",
            "title": "Not found",
            "status": 404,
            "code": "not_found",
        }


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", "/v0/reports"),
        ("delete", "/v0/reports"),
        ("get", f"/v0/reports/{UNKNOWN_ID}"),
        ("delete", f"/v0/reports/{UNKNOWN_ID}"),
    ],
)
def test_reports_need_a_token(client, method, path):
    assert_problem(client.request(method, path), 401, "unauthorized")


def test_openapi_describes_the_report_endpoints():
    paths = TestClient(app).get("/openapi.json").json()["paths"]

    assert set(paths["/v0/reports"]) == {"get", "delete"}
    assert set(paths["/v0/reports/{report_id}"]) == {"get", "delete"}
    assert set(paths["/v0/analyses"]) == {"post"}
    # The prototype endpoints of VRT-48 are gone.
    assert "/reports" not in paths
    assert "/reports/{report_id}" not in paths
