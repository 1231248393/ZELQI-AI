from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)

def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["name"] == "ZELQI"

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200

def test_tools():
    response = client.get("/api/tools")
    assert response.status_code == 200
    assert len(response.json()) > 0
