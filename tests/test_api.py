import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.api.routes import engine
from ai.providers.mock import MockProvider


@pytest.fixture()
def client(monkeypatch):
    # Tests use a deterministic fake provider; production defaults remain local Ollama.
    monkeypatch.setattr(engine, "provider", MockProvider())
    with TestClient(
        app, headers={"Authorization": "Bearer test-mobile-token"}
    ) as test_client:
        yield test_client


def _login(client, username="alice", password="secret123"):
    client.post("/api/auth/register", json={"username": username, "password": password})
    return client.post("/api/auth/login", json={"username": username, "password": password})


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


# ---------- authentication ----------

def test_csrf_token_endpoint(client):
    response = client.get("/api/auth/csrf")
    assert response.status_code == 200
    assert "csrf_token" in response.json()


def test_register_then_login_then_me(client):
    _login(client)
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["username"] == "alice"
    assert me.json()["role"] == "user"


def test_login_rejects_wrong_password(client):
    _login(client)
    response = client.post("/api/auth/login", json={"username": "alice", "password": "wrong"})
    assert response.status_code == 401


def test_duplicate_register_returns_409(client):
    _login(client)
    response = client.post("/api/auth/register", json={"username": "alice", "password": "secret123"})
    assert response.status_code == 409


def test_logout_clears_session(client):
    _login(client)
    assert client.get("/api/auth/me").status_code == 200
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401


def test_login_rate_limiting(client):
    responses = [
        client.post("/api/auth/login", json={"username": "alice", "password": "bad"})
        for _ in range(6)
    ]
    assert any(r.status_code == 429 for r in responses)


# ---------- streaming ----------

def test_chat_stream_returns_chunks(client):
    response = client.post(
        "/api/chat/stream", json={"message": "Say hello in three words."}
    )
    assert response.status_code == 200
    body = response.text
    assert body.strip()


def test_chat_stream_persists_history(client):
    client.post("/api/chat/stream", json={"message": "Streaming persistence check."})
    history = client.get("/api/chat/history")
    assert history.status_code == 200
    contents = [row["content"] for row in history.json()]
    assert "Streaming persistence check." in contents


# ---------- user isolation ----------

def test_authenticated_user_isolation(client):
    alice = TestClient(app)
    bob = TestClient(app)
    from ai.providers.mock import MockProvider as _MP
    import backend.api.routes as routes_mod
    monkeypatch = pytest.MonkeyPatch()
    monkeypatch.setattr(routes_mod.engine, "provider", _MP())

    _login(alice, "alice_iso", "password1")
    _login(bob, "bob_iso", "password2")

    alice.post("/api/chat", json={"message": "Alice's private note."})
    bob.post("/api/chat", json={"message": "Bob's private note."})

    alice_history = [row["content"] for row in alice.get("/api/chat/history").json()]
    bob_history = [row["content"] for row in bob.get("/api/chat/history").json()]

    assert "Alice's private note." in alice_history
    assert "Alice's private note." not in bob_history
    assert "Bob's private note." in bob_history
    assert "Bob's private note." not in alice_history
    monkeypatch.undo()


# ---------- security / abuse protection ----------

def test_protected_endpoints_require_auth():
    with TestClient(app) as anon:
        assert anon.post("/api/chat", json={"message": "hello"}).status_code == 401
        assert anon.post("/api/chat/stream", json={"message": "hello"}).status_code == 401
        assert anon.get("/api/chat/history").status_code == 401
        assert anon.delete("/api/chat/history").status_code == 401
        assert anon.get("/api/memory").status_code == 401
        assert anon.post("/api/memory", json={"content": "secret"}).status_code == 401
        assert anon.delete("/api/memory/1").status_code == 401
        assert anon.post("/api/agents/coding/run", json={"task": "hello"}).status_code == 401
        upload = anon.post("/api/files/upload", files={"file": ("x.txt", b"x")})
        assert upload.status_code == 401


def test_public_endpoints_do_not_require_auth():
    with TestClient(app) as anon:
        assert anon.get("/api/health").status_code == 200
        assert anon.get("/api/tools").status_code == 200
        assert anon.get("/api/agents").status_code == 200


def test_mobile_token_authenticates_and_scopes_history(client):
    response = client.post("/api/chat", json={"message": "Mobile token check."})
    assert response.status_code == 200
    history = client.get("/api/chat/history").json()
    assert any(row["content"] == "Mobile token check." for row in history)


def test_chat_rate_limiting(client):
    results = [
        client.post("/api/chat", json={"message": f"rate limit probe {i}"})
        for i in range(10)
    ]
    assert any(r.status_code == 429 for r in results)
    assert results[-1].status_code == 429


def test_memory_is_per_user(client):
    other = TestClient(app)
    _login(other, "memory_other", "password123")

    client.post("/api/memory", json={"content": "mobile memory"})
    other.post("/api/memory", json={"content": "other memory"})

    mobile_contents = [m["content"] for m in client.get("/api/memory").json()]
    other_contents = [m["content"] for m in other.get("/api/memory").json()]
    assert "mobile memory" in mobile_contents
    assert "mobile memory" not in other_contents
    assert "other memory" in other_contents
    assert "other memory" not in mobile_contents
