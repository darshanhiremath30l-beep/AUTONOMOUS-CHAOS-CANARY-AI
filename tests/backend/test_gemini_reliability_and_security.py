import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db
from backend.app.modules.ai.security import is_sensitive_path


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_sensitive_file_exclusions():
    """Verify comprehensive sensitive file and path blocking."""
    # Excluded files
    forbidden_paths = [
        ".env",
        ".env.local",
        ".env.production",
        "subfolder/.env",
        "keys/id_rsa",
        "ssh/id_ed25519",
        "certs/server.pem",
        "certs/private.key",
        "config/credentials.json",
        "deploy/secrets.yaml",
        "service-account-key.json",
        "backup/db.sqlite",
        "dumps/database.sql",
        "node_modules/axios/index.js",
        ".venv/Lib/site-packages/pkg.py",
        ".git/config",
        "dist/bundle.js",
        ".pytest_cache/v/cache",
        "assets/app.exe",
        "image.png",
        "document.pdf",
    ]
    for path in forbidden_paths:
        is_sens, reason = is_sensitive_path(path)
        assert is_sens is True, f"Expected {path} to be flagged as sensitive, reason: {reason}"

    # Allowed safe developer source files
    allowed_paths = [
        "src/App.tsx",
        "backend/app/main.py",
        "components/Navbar.tsx",
        "tests/test_gemini.py",
        "docs/guide.md",
        "package.json",
        "vite.config.ts",
        "tsconfig.json",
    ]
    for path in allowed_paths:
        is_sens, reason = is_sensitive_path(path)
        assert is_sens is False, f"Expected {path} to be allowed, but flagged: {reason}"


def test_context_attachments_sanitization_and_status():
    """Verify backend sanitization blocks sensitive files and attaches safe files with status."""
    with TestClient(app) as client:
        conv_res = client.post("/api/v1/ai/conversations", json={"title": "Security Test Conv"})
        assert conv_res.status_code == 201
        conv_id = conv_res.json()["id"]

        # Send message with mixed attachments (1 sensitive, 1 safe)
        payload = {
            "content": "Review this implementation",
            "context_attachments": [
                {
                    "fileName": ".env",
                    "path": "root/.env",
                    "content": "SECRET_KEY=supersecret123",
                    "language": "shell",
                    "type": "file"
                },
                {
                    "fileName": "safe_calculator.py",
                    "path": "src/safe_calculator.py",
                    "content": "def add(a, b): return a + b",
                    "language": "python",
                    "type": "file"
                }
            ]
        }
        res = client.post(f"/api/v1/ai/conversations/{conv_id}/messages", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["status"] in ("completed", "error")

        # Check conversation history to verify .env was stripped out
        hist_res = client.get(f"/api/v1/ai/conversations/{conv_id}")
        assert hist_res.status_code == 200
        msgs = hist_res.json()["messages"]
        user_msg = msgs[0]
        # Only safe_calculator.py should be in context_attachments
        assert len(user_msg["context_attachments"]) == 1
        assert user_msg["context_attachments"][0]["fileName"] == "safe_calculator.py"


def test_conversation_deletion_and_regeneration():
    """Verify DELETE /conversations/{id} and POST /conversations/{id}/regenerate."""
    with TestClient(app) as client:
        conv_res = client.post("/api/v1/ai/conversations", json={"title": "Regen Test Conv"})
        assert conv_res.status_code == 201
        conv_id = conv_res.json()["id"]

        # Send initial message
        client.post(f"/api/v1/ai/conversations/{conv_id}/messages", json={"content": "Hello Gemini"})

        hist = client.get(f"/api/v1/ai/conversations/{conv_id}").json()["messages"]
        assert len(hist) == 2
        first_assistant_id = hist[1]["id"]

        # Regenerate stream
        with client.stream("POST", f"/api/v1/ai/conversations/{conv_id}/regenerate") as response:
            assert response.status_code == 200
            events = [line for line in response.iter_lines() if line.startswith("data: ")]
            assert len(events) >= 2

        # Verify assistant message was replaced, NOT duplicated
        hist_after = client.get(f"/api/v1/ai/conversations/{conv_id}").json()["messages"]
        assert len(hist_after) == 2  # exactly 1 user, 1 assistant (no duplicate!)
        assert hist_after[1]["id"] != first_assistant_id  # new message ID

        # Delete conversation completely
        del_res = client.delete(f"/api/v1/ai/conversations/{conv_id}")
        assert del_res.status_code == 200

        # Verify not found now
        check_res = client.get(f"/api/v1/ai/conversations/{conv_id}")
        assert check_res.status_code == 404
