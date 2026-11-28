import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_list_and_active_projects():
    with TestClient(app) as client:
        # Active project retrieval
        active_res = client.get("/api/v1/projects/active")
        assert active_res.status_code == 200
        proj = active_res.json()
        assert proj["id"].startswith("proj_")
        assert len(proj["name"]) > 0
        assert proj["target_url"] != ""

        # List projects
        list_res = client.get("/api/v1/projects")
        assert list_res.status_code == 200
        projects = list_res.json()
        assert len(projects) >= 1
        assert any(p["id"] == proj["id"] for p in projects)


def test_get_project_by_id():
    with TestClient(app) as client:
        active_res = client.get("/api/v1/projects/active")
        proj_id = active_res.json()["id"]

        res = client.get(f"/api/v1/projects/{proj_id}")
        assert res.status_code == 200
        assert res.json()["id"] == proj_id

        # Non-existent project
        res_404 = client.get("/api/v1/projects/non_existent_id_999")
        assert res_404.status_code == 404


def test_update_project_details_and_security_validation():
    with TestClient(app) as client:
        active_res = client.get("/api/v1/projects/active")
        proj_id = active_res.json()["id"]

        # 1. Successful update of name, description, and allowed domains
        update_payload = {
            "name": "FaultNova Production Test Suite",
            "description": "Updated verification test workspace",
            "allowed_domains": ["localhost", "127.0.0.1", "example.com", "myapp.internal"],
            "verification_settings": {
                "api_prefix": "/api/v1",
                "auth_header": "Bearer test-token",
                "auto_sync_check": True
            }
        }
        res = client.patch(f"/api/v1/projects/{proj_id}", json=update_payload)
        assert res.status_code == 200
        updated = res.json()
        assert updated["name"] == "FaultNova Production Test Suite"
        assert updated["description"] == "Updated verification test workspace"
        assert "myapp.internal" in updated["allowed_domains"]
        assert updated["verification_settings"]["auto_sync_check"] is True

        # 2. Successful update of target URL with allowed domain
        res_url = client.patch(f"/api/v1/projects/{proj_id}", json={
            "target_url": "http://myapp.internal:8080/app"
        })
        assert res_url.status_code == 200
        assert res_url.json()["target_url"] == "http://myapp.internal:8080/app"

        # 3. Security check: Reject invalid URL protocol
        res_invalid_proto = client.patch(f"/api/v1/projects/{proj_id}", json={
            "target_url": "ftp://myapp.internal/files"
        })
        assert res_invalid_proto.status_code == 400
        assert "protocol" in res_invalid_proto.json()["message"].lower()

        # 4. Security check: Reject cloud metadata IP SSRF
        res_ssrf = client.patch(f"/api/v1/projects/{proj_id}", json={
            "target_url": "http://169.254.169.254/latest/meta-data"
        })
        assert res_ssrf.status_code == 400
        assert "metadata" in res_ssrf.json()["message"].lower()

        # 5. Security check: Reject unauthorized domain
        res_unauth = client.patch(f"/api/v1/projects/{proj_id}", json={
            "target_url": "https://unauthorized-malicious-domain.com"
        })
        assert res_unauth.status_code == 400
        assert "allowed target domains" in res_unauth.json()["message"].lower()
