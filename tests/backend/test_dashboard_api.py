import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_dashboard_overview_default():
    with TestClient(app) as client:
        # Ensure at least the default workspace project exists on fresh databases
        active_res = client.get("/api/v1/projects/active")
        assert active_res.status_code == 200

        res = client.get("/api/v1/dashboard/overview")
        assert res.status_code == 200
        data = res.json()

        # Check top level structure
        assert "stats" in data
        assert "projects" in data
        assert "environments" in data
        assert "recent_activities" in data
        assert "execution_analytics" in data
        assert "failure_analytics" in data
        assert "coverage_overview" in data
        assert "ai_insights" in data
        assert "generated_at" in data

        # Check stats cards
        stats = data["stats"]
        assert stats["total_projects"]["status"] == "available"
        assert stats["total_projects"]["value"] >= 1
        assert stats["total_executions"]["status"] == "awaiting_engine"
        assert stats["passed_tests"]["status"] == "awaiting_engine"
        assert stats["failed_tests"]["status"] == "awaiting_engine"
        assert stats["detected_bugs"]["status"] == "awaiting_engine"
        assert stats["test_coverage"]["status"] == "awaiting_engine"
        assert stats["total_environments"]["status"] == "available"

        # Check analytics states
        assert data["execution_analytics"]["is_available"] is False
        assert "Phase 3" in data["execution_analytics"]["status_message"]
        assert data["failure_analytics"]["is_available"] is False
        assert data["coverage_overview"]["is_available"] is False

        # Check projects and environments lists
        assert len(data["projects"]) >= 1
        first_proj = data["projects"][0]
        assert "name" in first_proj
        assert "target_url" in first_proj
        assert "environments_count" in first_proj

        # Check AI insights
        assert len(data["ai_insights"]) >= 1


def test_dashboard_overview_project_filter():
    with TestClient(app) as client:
        # Retrieve active project
        active_res = client.get("/api/v1/projects/active")
        assert active_res.status_code == 200
        proj_id = active_res.json()["id"]

        # Filter dashboard by this project
        res = client.get(f"/api/v1/dashboard/overview?project_id={proj_id}")
        assert res.status_code == 200
        data = res.json()
        assert data["project_id"] == proj_id

        # All returned environments must belong to this project
        for env in data["environments"]:
            assert env["project_id"] == proj_id


def test_dashboard_overview_invalid_project():
    with TestClient(app) as client:
        res = client.get("/api/v1/dashboard/overview?project_id=proj_nonexistent_99999")
        assert res.status_code == 404
        assert "not found" in res.json()["detail"].lower()


def test_dashboard_overview_mismatched_environment():
    with TestClient(app) as client:
        # Create a second project to guarantee two distinct projects
        p2_res = client.post("/api/v1/projects", json={
            "name": "Dashboard Second Project",
            "target_url": "http://localhost:5000",
            "allowed_domains": ["localhost"]
        })
        assert p2_res.status_code in [200, 201]
        p2_id = p2_res.json()["id"]

        # Create an environment under p2
        env2_res = client.post(f"/api/v1/projects/{p2_id}/environments", json={
            "name": "P2 Staging",
            "environment_type": "staging",
            "target_url": "http://localhost:5000"
        })
        assert env2_res.status_code in [200, 201]
        env2_id = env2_res.json()["id"]

        # Get project 1
        active_res = client.get("/api/v1/projects/active")
        p1_id = active_res.json()["id"]

        if p1_id != p2_id:
            # Query dashboard with project 1 but environment from project 2
            bad_res = client.get(f"/api/v1/dashboard/overview?project_id={p1_id}&environment_id={env2_id}")
            assert bad_res.status_code == 400
            assert "does not belong" in bad_res.json()["detail"]


def test_dashboard_overview_date_ranges():
    with TestClient(app) as client:
        for rng in ["today", "7d", "30d", "all"]:
            res = client.get(f"/api/v1/dashboard/overview?date_range={rng}")
            assert res.status_code == 200
            assert res.json()["date_range"] == rng


def test_dashboard_activity_endpoint():
    with TestClient(app) as client:
        res = client.get("/api/v1/dashboard/activity?page=1&page_size=5")
        assert res.status_code == 200
        data = res.json()
        assert "items" in data
        assert "total_count" in data
        assert "page" in data
        assert data["page"] == 1
        assert data["page_size"] == 5
        assert isinstance(data["items"], list)
        if len(data["items"]) > 0:
            item = data["items"][0]
            assert "event_type" in item
            assert "title" in item
            assert "timestamp" in item
