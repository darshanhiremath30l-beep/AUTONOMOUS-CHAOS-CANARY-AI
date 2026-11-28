import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_root_health():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "FaultNova" in data["app_name"]


def test_api_v1_health():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["database"] == "connected"
        assert "ai_provider" in data
        assert data["ai_provider"]["name"] == "Google Gemini"


def test_ai_status():
    with TestClient(app) as client:
        response = client.get("/api/v1/ai/status")
        assert response.status_code == 200
        data = response.json()
        assert data["provider"] == "Google Gemini"
        assert "gemini-3.5-flash-lite" in data["supported_models"]


def test_active_conversation_bootstrap():
    with TestClient(app) as client:
        response = client.get("/api/v1/ai/conversations/active")
        assert response.status_code == 200
        data = response.json()
        assert data["id"].startswith("conv_")
        assert "messages" in data


def test_workspace_files_tree():
    with TestClient(app) as client:
        response = client.get("/api/v1/files/tree")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        names = [node["name"] for node in data]
        assert "backend" in names or "DEVELOPMENT_STATUS.md" in names


def test_ai_agent_direct_actions():
    with TestClient(app) as client:
        # 1. Test get_status action
        status_res = client.post("/api/v1/ai/action", json={
            "action_type": "get_status",
            "payload": {}
        })
        assert status_res.status_code == 200
        s_data = status_res.json()
        assert s_data["success"] is True
        assert "project" in s_data["result"]
        assert "ai_status" in s_data["result"]

        # 2. Test inject_fault action
        fault_res = client.post("/api/v1/ai/action", json={
            "action_type": "inject_fault",
            "payload": {"type": "latency", "duration": 3200}
        })
        assert fault_res.status_code == 200
        f_data = fault_res.json()
        assert f_data["success"] is True
        assert f_data["result"]["type"] == "latency"

        # 3. Test run_command action
        cmd_res = client.post("/api/v1/ai/action", json={
            "action_type": "run_command",
            "payload": {"command": "pytest -v"}
        })
        assert cmd_res.status_code == 200
        c_data = cmd_res.json()
        assert c_data["success"] is True
        assert c_data["result"]["command"] == "pytest -v"

