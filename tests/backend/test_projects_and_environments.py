import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_project_crud_and_lifecycle():
    with TestClient(app) as client:
        # 1. Create a new project
        create_payload = {
            "name": "Integration Test Project",
            "description": "Project created for automated lifecycle tests",
            "target_url": "http://localhost:4000",
            "allowed_domains": ["localhost", "127.0.0.1", "integ.local"],
            "initial_environment_name": "Development Staging",
            "initial_environment_type": "staging"
        }
        res_create = client.post("/api/v1/projects", json=create_payload)
        assert res_create.status_code == 201
        proj = res_create.json()
        proj_id = proj["id"]
        assert proj["name"] == "Integration Test Project"
        assert proj["target_url"] == "http://localhost:4000"
        assert "integ.local" in proj["allowed_domains"]
        assert proj["is_archived"] is False

        # Verify initial environment was created and active
        res_envs = client.get(f"/api/v1/projects/{proj_id}/environments")
        assert res_envs.status_code == 200
        envs = res_envs.json()
        assert len(envs) == 1
        assert envs[0]["name"] == "Development Staging"
        assert envs[0]["environment_type"] == "staging"
        assert envs[0]["is_active"] is True

        # 2. Search and filter projects
        res_search = client.get("/api/v1/projects", params={"search": "Integration Test"})
        assert res_search.status_code == 200
        matching = res_search.json()
        assert any(p["id"] == proj_id for p in matching)

        # 3. Activate project
        res_act = client.post(f"/api/v1/projects/{proj_id}/activate")
        assert res_act.status_code == 200
        assert res_act.json()["is_active"] is True

        # Check active endpoint
        res_active = client.get("/api/v1/projects/active")
        assert res_active.status_code == 200
        assert res_active.json()["id"] == proj_id

        # 4. Archive project
        res_archive = client.post(f"/api/v1/projects/{proj_id}/archive")
        assert res_archive.status_code == 200
        assert res_archive.json()["is_archived"] is True

        # Archived project should not appear in default list
        res_list_normal = client.get("/api/v1/projects")
        assert not any(p["id"] == proj_id for p in res_list_normal.json())

        # Should appear when include_archived=True
        res_list_all = client.get("/api/v1/projects", params={"include_archived": True})
        assert any(p["id"] == proj_id for p in res_list_all.json())

        # Cannot activate archived project
        res_act_err = client.post(f"/api/v1/projects/{proj_id}/activate")
        assert res_act_err.status_code == 400

        # 5. Restore project
        res_restore = client.post(f"/api/v1/projects/{proj_id}/restore")
        assert res_restore.status_code == 200
        assert res_restore.json()["is_archived"] is False

        # 6. Delete project
        res_del = client.delete(f"/api/v1/projects/{proj_id}")
        assert res_del.status_code == 200
        assert res_del.json()["status"] == "deleted"

        # Verify 404 afterwards
        res_404 = client.get(f"/api/v1/projects/{proj_id}")
        assert res_404.status_code == 404


def test_environments_isolation_activation_and_ssrf():
    with TestClient(app) as client:
        # Create a project to test environments
        p_res = client.post("/api/v1/projects", json={
            "name": "Env Testing Lab",
            "target_url": "http://localhost:5000",
            "allowed_domains": ["localhost", "127.0.0.1", "custom.domain.test"]
        })
        assert p_res.status_code == 201
        proj_id = p_res.json()["id"]

        # List environments
        envs_res = client.get(f"/api/v1/projects/{proj_id}/environments")
        assert envs_res.status_code == 200
        envs = envs_res.json()
        assert len(envs) == 1
        initial_env_id = envs[0]["id"]
        assert envs[0]["is_active"] is True

        # 1. Create a secondary environment (Staging)
        res_create_staging = client.post(f"/api/v1/projects/{proj_id}/environments", json={
            "name": "Staging Cluster",
            "environment_type": "staging",
            "target_url": "http://custom.domain.test:8080",
            "is_active": True
        })
        assert res_create_staging.status_code == 201
        staging_env = res_create_staging.json()
        staging_id = staging_env["id"]
        assert staging_env["is_active"] is True

        # Verify previous initial environment was deactivated
        res_initial_check = client.get(f"/api/v1/projects/{proj_id}/environments/{initial_env_id}")
        assert res_initial_check.status_code == 200
        assert res_initial_check.json()["is_active"] is False

        # 2. SSRF checks on environment target URL
        # Metadata check
        res_meta = client.post(f"/api/v1/projects/{proj_id}/environments", json={
            "name": "Malicious Metadata Env",
            "target_url": "http://169.254.169.254/latest/meta-data"
        })
        assert res_meta.status_code == 400
        assert "metadata" in res_meta.json()["message"].lower()

        # Disallowed domain check
        res_unauth = client.post(f"/api/v1/projects/{proj_id}/environments", json={
            "name": "Disallowed Domain Env",
            "target_url": "https://evil-unauthorized.org"
        })
        assert res_unauth.status_code == 400

        # 3. Update environment
        res_patch = client.patch(f"/api/v1/projects/{proj_id}/environments/{staging_id}", json={
            "name": "Staging Cluster v2",
            "description": "Updated staging cluster description"
        })
        assert res_patch.status_code == 200
        assert res_patch.json()["name"] == "Staging Cluster v2"

        # 4. Activate initial environment back
        res_act_init = client.post(f"/api/v1/projects/{proj_id}/environments/{initial_env_id}/activate")
        assert res_act_init.status_code == 200
        assert res_act_init.json()["is_active"] is True

        # Check staging is now inactive
        res_staging_check = client.get(f"/api/v1/projects/{proj_id}/environments/{staging_id}")
        assert res_staging_check.json()["is_active"] is False

        # 5. Cross-project isolation: try accessing staging_id under a different project
        fake_proj_id = "proj_non_existent_foreign"
        res_iso = client.get(f"/api/v1/projects/{fake_proj_id}/environments/{staging_id}")
        assert res_iso.status_code == 404

        # 6. Delete environment
        res_del_env = client.delete(f"/api/v1/projects/{proj_id}/environments/{staging_id}")
        assert res_del_env.status_code == 200

        # Clean up project
        client.delete(f"/api/v1/projects/{proj_id}")
