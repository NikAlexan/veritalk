"""Tests of /reports against a real PostgreSQL. Skipped when TEST_DATABASE_URL is not set.

The tests delete all reports, so TEST_DATABASE_URL must point to a throwaway database, as for
tests/test_migrations.py.
"""

import os

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

from app.db import get_engine, get_session
from app.main import app
from app.models import EvidencePhrase, Report
from app.routes.reports import MAX_EVIDENCE, MAX_PHRASE_LENGTH

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")

# A marker that would show up if a rejected request were repeated in the answer.
SECRET = "SECRET-PHRASE-41c9"

HIGH = {
    "risk_level": "high",
    "evidence": [{"phrase": "не хочу жить"}, {"phrase": "попрощаться"}],
    "model_version": "fake-1",
}


@pytest.fixture
def engine(monkeypatch):
    if not TEST_DATABASE_URL:
        pytest.skip("needs a throwaway PostgreSQL in TEST_DATABASE_URL")
    # migrations/env.py and app/db.py read DATABASE_URL, so point it at the test database.
    monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
    command.upgrade(Config("alembic.ini"), "head")
    engine = create_engine(TEST_DATABASE_URL)
    with engine.begin() as connection:
        connection.execute(text("TRUNCATE reports CASCADE"))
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


def count(engine, model):
    with Session(engine) as session:
        return session.scalar(select(func.count()).select_from(model))


def test_saves_a_report_and_opens_it(client):
    response = client.post("/reports", json=HIGH)

    assert response.status_code == 201
    report = response.json()
    assert report["risk_level"] == "high"
    assert report["evidence"] == HIGH["evidence"]
    assert report["model_version"] == "fake-1"
    assert report["id"] and report["created_at"]

    opened = client.get(f"/reports/{report['id']}")
    assert opened.status_code == 200
    assert opened.json() == report


def test_saves_the_answer_of_analyze_as_it_is(client):
    analysis = client.post("/analyze", json={"text": "Привет, как дела?"}).json()

    response = client.post("/reports", json=analysis)

    assert response.status_code == 201
    assert response.json()["risk_level"] == "none"
    assert response.json()["evidence"] == []
    assert response.json()["model_version"] == "stub-0"


def test_report_survives_a_server_restart(engine):
    # No dependency override: the app uses its own engine from DATABASE_URL.
    get_engine.cache_clear()
    report_id = TestClient(app).post("/reports", json=HIGH).json()["id"]

    # A restart drops the engine and its connections; the report must come from the database.
    get_engine().dispose()
    get_engine.cache_clear()
    response = TestClient(app).get(f"/reports/{report_id}")

    assert response.status_code == 200
    assert response.json()["evidence"] == HIGH["evidence"]
    get_engine().dispose()
    get_engine.cache_clear()


def test_lists_reports_newest_first_in_pages(client):
    ids = [
        client.post("/reports", json=HIGH | {"model_version": f"v{n}"}).json()["id"]
        for n in range(3)
    ]

    first = client.get("/reports", params={"limit": 2}).json()
    second = client.get("/reports", params={"limit": 2, "cursor": first["next_cursor"]}).json()

    assert [item["id"] for item in first["items"]] == [ids[2], ids[1]]
    assert first["next_cursor"]
    assert [item["id"] for item in second["items"]] == [ids[0]]
    assert second["next_cursor"] is None
    # The list shows the level and the date, not the phrases.
    assert set(first["items"][0]) == {"id", "risk_level", "model_version", "created_at"}


def test_empty_list(client):
    assert client.get("/reports").json() == {"items": [], "next_cursor": None}


@pytest.mark.parametrize(
    "params", [{"limit": 0}, {"limit": 101}, {"cursor": "not-a-cursor"}, {"cursor": "WzFd"}]
)
def test_rejects_a_bad_page_request(client, params):
    assert client.get("/reports", params=params).status_code == 422


def test_deletes_a_report_with_its_phrases(client, engine):
    report_id = client.post("/reports", json=HIGH).json()["id"]
    kept_id = client.post("/reports", json=HIGH).json()["id"]

    response = client.delete(f"/reports/{report_id}")

    assert response.status_code == 204
    assert client.get(f"/reports/{report_id}").status_code == 404
    assert client.get(f"/reports/{kept_id}").status_code == 200
    assert count(engine, EvidencePhrase) == len(HIGH["evidence"])
    # Deleting it again finds nothing.
    assert client.delete(f"/reports/{report_id}").status_code == 404


def test_deletes_all_reports(client, engine):
    for _ in range(2):
        client.post("/reports", json=HIGH)

    response = client.delete("/reports")

    assert response.status_code == 204
    assert client.get("/reports").json()["items"] == []
    assert count(engine, Report) == 0
    assert count(engine, EvidencePhrase) == 0


def test_unknown_report_is_a_problem_404(client):
    response = client.get("/reports/8c5e2a1f-3f7b-4d0e-9a51-1b2c3d4e5f60")

    assert response.status_code == 404
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json() == {
        "type": "about:blank",
        "title": "Not found",
        "status": 404,
        "code": "not_found",
    }


def test_malformed_report_id_is_rejected(client):
    assert client.get("/reports/42").status_code == 422


@pytest.mark.parametrize(
    "body",
    [
        HIGH | {"risk_level": "severe"},
        HIGH | {"evidence": [{"phrase": SECRET + "a" * MAX_PHRASE_LENGTH}]},
        HIGH | {"evidence": [{"phrase": "  "}]},
        HIGH | {"evidence": [{"phrase": SECRET}] * (MAX_EVIDENCE + 1)},
        HIGH | {"model_version": ""},
        {"risk_level": "high", "evidence": []},
    ],
)
def test_rejects_an_invalid_report_without_saving_or_repeating_it(client, engine, body):
    response = client.post("/reports", json=body)

    assert response.status_code == 422
    assert SECRET not in response.text
    assert count(engine, Report) == 0


def test_openapi_describes_the_report_endpoints():
    paths = TestClient(app).get("/openapi.json").json()["paths"]

    assert set(paths["/reports"]) == {"get", "post", "delete"}
    assert set(paths["/reports/{report_id}"]) == {"get", "delete"}
