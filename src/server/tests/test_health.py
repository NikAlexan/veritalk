from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_answers_ok():
    response = client.get("/health")

    assert response.status_code == 200
    # The mobile app (src/mobile/src/api/health.ts) expects exactly this body.
    assert response.json() == {"status": "ok"}
