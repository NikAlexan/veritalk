import logging

import pytest
from fastapi.testclient import TestClient

from app.analysis import AnalysisResult, RiskLevel, get_analyzer
from app.main import app
from app.routes.analyze import MAX_TEXT_LENGTH

# A marker that would show up if the dialogue text leaked into a log or a response.
SECRET = "SECRET-DIALOGUE-7f3a"


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_analyzer(analyzer):
    app.dependency_overrides[get_analyzer] = lambda: analyzer


class FakeAnalyzer:
    def __init__(self, result):
        self.result = result
        self.received = None

    def analyze(self, text):
        self.received = text
        return self.result


class FailingAnalyzer:
    def analyze(self, text):
        raise ValueError(f"cannot analyse {text}")


def test_stub_analyzer_finds_nothing(client):
    response = client.post("/analyze", json={"text": "Привет, как дела?"})

    assert response.status_code == 200
    assert response.json() == {"risk_level": "none", "evidence": [], "model_version": "stub-0"}


def test_returns_what_the_analyzer_found(client):
    analyzer = FakeAnalyzer(
        AnalysisResult(RiskLevel.HIGH, ("не хочу жить", "попрощаться"), "fake-1")
    )
    use_analyzer(analyzer)

    response = client.post("/analyze", json={"text": "  Я не хочу жить, хочу попрощаться  "})

    assert response.status_code == 200
    assert response.json() == {
        "risk_level": "high",
        "evidence": [{"phrase": "не хочу жить"}, {"phrase": "попрощаться"}],
        "model_version": "fake-1",
    }
    # Spaces around the text are removed before analysis.
    assert analyzer.received == "Я не хочу жить, хочу попрощаться"


@pytest.mark.parametrize("body", [{}, {"text": ""}, {"text": "   \n "}, {"text": 42}])
def test_rejects_missing_or_empty_text(client, body):
    response = client.post("/analyze", json=body)

    assert response.status_code == 422


def test_rejects_too_long_text_without_repeating_it(client):
    text = SECRET + "a" * MAX_TEXT_LENGTH

    response = client.post("/analyze", json={"text": text})

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "text"]
    assert SECRET not in response.text


def test_text_is_not_logged(client, caplog):
    caplog.set_level(logging.DEBUG)

    client.post("/analyze", json={"text": f"Мне плохо {SECRET}"})

    assert SECRET not in caplog.text


def test_failed_analysis_gives_no_level_and_does_not_leak_text(client, caplog):
    caplog.set_level(logging.DEBUG)
    use_analyzer(FailingAnalyzer())

    response = client.post("/analyze", json={"text": SECRET})

    assert response.status_code == 503
    assert response.json() == {"detail": "analysis_failed"}
    assert "ValueError" in caplog.text
    assert SECRET not in caplog.text


def test_openapi_describes_the_four_risk_levels(client):
    schema = client.get("/openapi.json").json()

    assert "/analyze" in schema["paths"]
    assert schema["components"]["schemas"]["RiskLevel"]["enum"] == [
        "none",
        "low",
        "moderate",
        "high",
    ]
