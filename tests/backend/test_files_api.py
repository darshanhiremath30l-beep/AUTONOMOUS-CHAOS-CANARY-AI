import os
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app


def test_files_tree_and_read():
    with TestClient(app) as client:
        # 1. Tree
        tree_res = client.get("/api/v1/files/tree")
        assert tree_res.status_code == 200
        nodes = tree_res.json()
        assert len(nodes) > 0
        names = [n["name"] for n in nodes]
        assert "backend" in names or "frontend" in names
        assert ".git" not in names
        assert ".venv" not in names

        # 2. Read existing file
        read_res = client.get("/api/v1/files/read", params={"path": "DEVELOPMENT_STATUS.md"})
        assert read_res.status_code == 200
        data = read_res.json()
        assert data["name"] == "DEVELOPMENT_STATUS.md"
        assert "FaultNova" in data["content"]
        assert data["language"] == "markdown"

        # 3. Path traversal attack check
        traversal_res = client.get("/api/v1/files/read", params={"path": "../../windows/system32/drivers/etc/hosts"})
        assert traversal_res.status_code == 400


def test_files_create_save_rename_delete_lifecycle():
    with TestClient(app) as client:
        test_dir = "tests/scratch_ide_test"
        test_file = f"{test_dir}/sample_file.py"
        renamed_file = f"{test_dir}/sample_renamed.py"

        # 1. Create directory
        res_dir = client.post("/api/v1/files/create", json={"path": test_dir, "is_directory": True})
        assert res_dir.status_code == 201

        # 2. Create file
        res_file = client.post("/api/v1/files/create", json={"path": test_file, "is_directory": False})
        assert res_file.status_code == 201

        # 3. Save / write content to file
        sample_code = "def canary_test():\n    return 'chaos passed'\n"
        res_save = client.post("/api/v1/files/save", json={"path": test_file, "content": sample_code})
        assert res_save.status_code == 200

        # Read back
        res_read = client.get("/api/v1/files/read", params={"path": test_file})
        assert res_read.status_code == 200
        assert res_read.json()["content"] == sample_code
        assert res_read.json()["language"] == "python"

        # 4. Rename file
        res_rename = client.post("/api/v1/files/rename", json={"old_path": test_file, "new_path": renamed_file})
        assert res_rename.status_code == 200

        # Verify old path 404, new path exists
        assert client.get("/api/v1/files/read", params={"path": test_file}).status_code == 404
        assert client.get("/api/v1/files/read", params={"path": renamed_file}).status_code == 200

        # 5. Clean up / Delete
        res_del = client.delete("/api/v1/files", params={"path": test_dir})
        assert res_del.status_code == 200

        # Verify deletion
        assert client.get("/api/v1/files/read", params={"path": renamed_file}).status_code == 404


def test_search_and_replace_in_files():
    with TestClient(app) as client:
        test_file = "tests/test_search_scratch.txt"
        create_res = client.post("/api/v1/files/create", json={"path": test_file, "is_directory": False})
        assert create_res.status_code == 201

        save_res = client.post("/api/v1/files/save", json={
            "path": test_file,
            "content": "alpha_chaos_marker beta gamma alpha_chaos_marker"
        })
        assert save_res.status_code == 200

        # Search for alpha_chaos_marker
        search_res = client.post("/api/v1/files/search", json={"query": "alpha_chaos_marker"})
        assert search_res.status_code == 200
        data = search_res.json()
        assert data["total_matches"] >= 2
        assert any(m["path"] == test_file for m in data["matches"])

        # Replace in files
        replace_res = client.post("/api/v1/files/replace-in-files", json={
            "query": "alpha_chaos_marker",
            "replacement": "delta_replaced_marker",
            "paths": [test_file]
        })
        assert replace_res.status_code == 200
        assert replace_res.json()["total_replacements"] == 2

        # Verify replacement
        read_res = client.get("/api/v1/files/read", params={"path": test_file})
        assert "delta_replaced_marker beta gamma delta_replaced_marker" in read_res.json()["content"]

        # Clean up
        client.delete("/api/v1/files", params={"path": test_file})
