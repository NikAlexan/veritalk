"""Tests of POST /v0/analyses against a real PostgreSQL. Skipped when TEST_DATABASE_URL is not set.

The tests delete all users and their reports, so TEST_DATABASE_URL must point to a throwaway
database, as for tests/test_migrations.py.
"""

import os
import uuid

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

from app.analysis import AnalysisResult, Finding, RiskLevel, get_analyzer
from app.db import get_session
from app.languages import detect_languages
from app.main import app
from app.models import Report, ReportFinding, User
from app.routes.analyses import MAX_TOTAL_LENGTH, MAX_UTTERANCES

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
TEST_SECRET = "test-only-secret-0123456789abcdef0123456789"
PASSWORD = "correct horse battery"

# A marker that would show up if the text were repeated in an answer.
SECRET = "СЕКРЕТНАЯ-ФРАЗА-41c9"

DIALOGUE = [
    {"speaker": "user", "text": "Ты вчера не ответил. Как ты?"},
    {"speaker": "other", "text": "Устал. Я больше не хочу жить."},
    {"speaker": "user", "text": "Я сейчас приеду. Побудь со мной на связи."},
    {"speaker": "other", "text": "Хорошо, приезжай. Не хочу жить один."},
]


class FakeAnalyzer:
    """Gives fixed findings, as the keyword baseline or the model will."""

    def __init__(self, *findings: Finding, level: RiskLevel = RiskLevel.HIGH):
        self.findings = findings
        self.level = level
        self.texts: list[str] = []

    def analyze(self, text: str) -> AnalysisResult:
        self.texts.append(text)
        return AnalysisResult(
            level=self.level,
            evidence=tuple(finding.phrase for finding in self.findings),
            model_version="fake-1",
            findings=self.findings,
        )


class FailingAnalyzer:
    def analyze(self, text: str) -> AnalysisResult:
        raise RuntimeError(text)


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


def use_analyzer(analyzer) -> None:
    app.dependency_overrides[get_analyzer] = lambda: analyzer


def sign_up(client, email: str = "alice@example.com", consents=("analysis", "storage")) -> dict:
    response = client.post("/v0/auth/register", json={"email": email, "password": PASSWORD})
    assert response.status_code == 201
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    for scope in consents:
        set_consent(client, headers, scope, True)
    return headers


def set_consent(client, headers, scope: str, granted: bool) -> None:
    response = client.put(
        f"/v0/consents/{scope}", json={"granted": granted, "text_version": "1.0"}, headers=headers
    )
    assert response.status_code == 200


def analyse(client, headers, utterances=DIALOGUE):
    return client.post("/v0/analyses", json={"utterances": utterances}, headers=headers)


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


# The analysis and saving


def test_with_storage_consent_the_report_is_saved(client, engine):
    headers = sign_up(client)

    response = analyse(client, headers)

    assert response.status_code == 200
    result = response.json()
    # The stub analyzer finds nothing.
    assert result["saved"] is True
    assert result["level"] == "none"
    assert result["languages"] == ["ru"]
    assert result["risk_indicators"] == []
    assert result["protective_factors"] == []
    assert result["model_version"] == "stub-0"
    assert result["taxonomy_version"] == "1.0"
    with Session(engine) as session:
        report = session.get(Report, uuid.UUID(result["id"]))
        assert report is not None
        assert report.user_id == session.scalar(select(User.id))

    opened = client.get(f"/v0/reports/{result['id']}", headers=headers)
    assert opened.status_code == 200
    assert opened.json()["created_at"] and opened.json()["level"] == "none"


def test_without_storage_consent_nothing_is_saved(client, engine):
    headers = sign_up(client, consents=("analysis",))

    response = analyse(client, headers)

    assert response.status_code == 200
    assert response.json()["saved"] is False
    assert response.json()["id"] is None
    assert response.json()["created_at"]
    assert count(engine, Report) == 0


def test_withdrawn_storage_consent_stops_saving(client, engine):
    headers = sign_up(client)
    assert analyse(client, headers).json()["saved"] is True

    set_consent(client, headers, "storage", False)

    assert analyse(client, headers).json()["saved"] is False
    assert count(engine, Report) == 1


def test_findings_get_their_speaker_and_position(client, engine):
    headers = sign_up(client)
    use_analyzer(
        FakeAnalyzer(
            Finding(type="desire_to_die", phrase="не хочу жить"),
            Finding(type="help_seeking", phrase="приезжай", unclear=True),
            Finding(type="past_attempt", phrase="Устал", recent=True),
        )
    )

    result = analyse(client, headers).json()

    assert result["level"] == "high"
    assert result["model_version"] == "fake-1"
    assert result["risk_indicators"] == [
        {
            "type": "desire_to_die",
            "speaker": "other",
            "phrase": "не хочу жить",
            "unclear": False,
            "position": {"utterance": 1, "start": 16, "end": 28},
        },
        {
            "type": "past_attempt",
            "speaker": "other",
            "phrase": "Устал",
            "unclear": False,
            "recent": True,
            "position": {"utterance": 1, "start": 0, "end": 5},
        },
    ]
    assert result["protective_factors"] == [
        {
            "type": "help_seeking",
            "speaker": "other",
            "phrase": "приезжай",
            "unclear": True,
            "position": {"utterance": 3, "start": 8, "end": 16},
        }
    ]

    # The saved report keeps the findings without their positions (RD-2).
    report = client.get(f"/v0/reports/{result['id']}", headers=headers).json()
    assert report["risk_indicators"] == [
        {key: value for key, value in finding.items() if key != "position"}
        for finding in result["risk_indicators"]
    ]
    assert report["protective_factors"] == [
        {"type": "help_seeking", "speaker": "other", "phrase": "приезжай", "unclear": True}
    ]
    assert count(engine, ReportFinding) == 3


def test_a_repeated_phrase_takes_its_next_occurrence(client):
    headers = sign_up(client)
    use_analyzer(
        FakeAnalyzer(
            Finding(type="desire_to_die", phrase="хочу жить"),
            Finding(type="desire_to_die", phrase="хочу жить"),
        )
    )

    findings = analyse(client, headers).json()["risk_indicators"]

    assert [finding["position"]["utterance"] for finding in findings] == [1, 3]


def test_recent_is_given_only_for_a_past_attempt(client):
    headers = sign_up(client)
    use_analyzer(FakeAnalyzer(Finding(type="hopelessness", phrase="Устал", recent=True)))

    finding = analyse(client, headers).json()["risk_indicators"][0]

    assert "recent" not in finding


def test_the_analyzer_gets_one_utterance_per_line(client):
    headers = sign_up(client)
    analyzer = FakeAnalyzer(level=RiskLevel.NONE)
    use_analyzer(analyzer)

    analyse(client, headers)

    assert analyzer.texts == ["\n".join(item["text"] for item in DIALOGUE)]


@pytest.mark.parametrize(
    "analyzer",
    [
        FailingAnalyzer(),
        # A phrase that is not in the text, a code outside the taxonomy, a phrase over the limit.
        FakeAnalyzer(Finding(type="desire_to_die", phrase="нет такой фразы")),
        FakeAnalyzer(Finding(type="sadness", phrase="Устал")),
        FakeAnalyzer(Finding(type="desire_to_die", phrase="")),
    ],
)
def test_an_invalid_analysis_gives_no_level(client, engine, analyzer):
    headers = sign_up(client)
    use_analyzer(analyzer)

    response = analyse(client, headers)

    body = assert_problem(response, 503, "analysis_unavailable")
    assert "level" not in body
    assert count(engine, Report) == 0


# Checks before the analysis


def test_analysis_needs_a_token(client):
    assert_problem(analyse(client, {}), 401, "unauthorized")


def test_analysis_needs_analysis_consent(client, engine):
    headers = sign_up(client, consents=("storage",))

    response = analyse(client, headers, [{"speaker": "other", "text": SECRET}] * 2)

    assert_problem(response, 403, "consent_required")
    assert SECRET not in response.text
    assert count(engine, Report) == 0


def test_a_text_over_the_limit_is_too_long(client, engine):
    headers = sign_up(client)
    half = MAX_TOTAL_LENGTH // 2
    utterances = [
        {"speaker": "user", "text": SECRET + "а" * (half - len(SECRET))},
        {"speaker": "other", "text": "б" * (half + 1)},
    ]

    response = analyse(client, headers, utterances)

    body = assert_problem(response, 413, "text_too_long")
    assert body["limit"] == MAX_TOTAL_LENGTH
    assert SECRET not in response.text
    assert count(engine, Report) == 0


def test_a_text_at_the_limit_is_analysed(client):
    headers = sign_up(client)
    half = MAX_TOTAL_LENGTH // 2
    utterances = [{"speaker": "user", "text": "а" * half}, {"speaker": "other", "text": "б" * half}]

    assert analyse(client, headers, utterances).status_code == 200


def test_one_utterance_is_too_short(client):
    headers = sign_up(client)

    response = analyse(client, headers, DIALOGUE[:1])

    assert_problem(response, 422, "text_too_short")


def test_a_dialogue_without_russian_or_kazakh_is_unsupported(client, engine):
    headers = sign_up(client)
    utterances = [{"speaker": "user", "text": "How are you?"}, {"speaker": "other", "text": "Fine"}]

    response = analyse(client, headers, utterances)

    assert_problem(response, 422, "unsupported_language")
    assert count(engine, Report) == 0


def test_kazakh_and_mixed_dialogues(client):
    headers = sign_up(client)
    kazakh = [
        {"speaker": "user", "text": "Қалайсың?"},
        {"speaker": "other", "text": "Жақсы, рақмет."},
    ]
    mixed = [
        {"speaker": "user", "text": "Как ты?"},
        {"speaker": "other", "text": "Мен шаршадым, үйдемін."},
    ]

    assert analyse(client, headers, kazakh).json()["languages"] == ["kk"]
    assert analyse(client, headers, mixed).json()["languages"] == ["ru", "kk"]


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({}, "utterances"),
        ({"utterances": []}, "utterances"),
        (
            {"utterances": [{"text": SECRET}, {"speaker": "user", "text": "Да"}]},
            "utterances.0.speaker",
        ),
        (
            {"utterances": [{"speaker": "friend", "text": SECRET}] * 2},
            "utterances.0.speaker",
        ),
        ({"utterances": [{"speaker": "user", "text": "  "}] * 2}, "utterances.0.text"),
        ({"utterances": [{"speaker": "user", "text": ""}] * 2}, "utterances.0.text"),
        (
            {"utterances": [{"speaker": "user", "text": SECRET, "mood": "sad"}] * 2},
            "utterances.0.mood",
        ),
        ({"utterances": DIALOGUE, "text": SECRET}, "text"),
        ({"utterances": [{"speaker": "user", "text": "Да"}] * (MAX_UTTERANCES + 1)}, "utterances"),
    ],
)
def test_an_invalid_request_is_rejected_without_repeating_it(client, engine, body, field):
    headers = sign_up(client)

    response = client.post("/v0/analyses", json=body, headers=headers)

    problem = assert_problem(response, 422, "validation_error")
    assert field in [error["field"] for error in problem["errors"]]
    assert SECRET not in response.text
    assert count(engine, Report) == 0


# The rule on letters, without a database


@pytest.mark.parametrize(
    ("texts", "languages"),
    [
        (["Привет", "Как дела?"], ["ru"]),
        (["Сәлем", "Қалың қалай?"], ["kk"]),
        (["Привет", "Сәлем"], ["ru", "kk"]),
        (["Hello", "123"], []),
        (["Hello", "Привет"], ["ru"]),
    ],
)
def test_detect_languages(texts, languages):
    assert detect_languages(texts) == languages
