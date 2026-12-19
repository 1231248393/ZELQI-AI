import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.api.routes import engine
from ai.providers.mock import MockProvider


@pytest.fixture()
def client(monkeypatch):
    # Tests use a deterministic fake provider; production defaults remain local Ollama.
    monkeypatch.setattr(engine, "provider", MockProvider())
    with TestClient(app) as test_client:
        yield test_client


def test_root(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["name"] == "ZELQI"


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["database"] == "connected"


def test_ai_status_is_explicit(client):
    response = client.get("/api/ai/status")
    assert response.status_code == 200
    payload = response.json()
    assert payload["mode"] in {"demonstration", "live", "local", "configuration-required"}
    assert "configured" in payload


def test_tools(client):
    response = client.get("/api/tools")
    assert response.status_code == 200
    assert len(response.json()) > 0


def test_agents_are_listed_and_runnable(client):
    agents = client.get("/api/agents")
    assert agents.status_code == 200
    assert {item["id"] for item in agents.json()} == {"research", "writing", "coding"}
    result = client.post("/api/agents/coding/run", json={"task": "Write a hello world function"})
    assert result.status_code == 200
    assert result.json()["agent"] == "coding"
    assert result.json()["response"]


def test_unknown_agent_returns_404(client):
    response = client.post("/api/agents/not-real/run", json={"task": "Do something"})
    assert response.status_code == 404


def test_chat_history_can_be_cleared(client):
    response = client.delete("/api/chat/history")
    assert response.status_code == 200
    assert client.get("/api/chat/history").json() == []
