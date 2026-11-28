import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database.session import init_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()


def test_gemini_chat_multi_turn_and_missing_key_graceful():
    with TestClient(app) as client:
        # 1. Get or create active conversation
        conv_res = client.get("/api/v1/ai/conversations/active")
        assert conv_res.status_code == 200
        conv_id = conv_res.json()["id"]

        # 2. Send message with context attachment
        payload = {
            "content": "Explain how this network simulator works.",
            "context_attachments": [
                {
                    "fileName": "network_sim.py",
                    "path": "backend/app/modules/network/simulator.py",
                    "content": "class NetworkSimulator: pass",
                    "language": "python",
                    "type": "file"
                }
            ]
        }
        send_res = client.post(f"/api/v1/ai/conversations/{conv_id}/messages", json=payload)
        assert send_res.status_code == 200
        data = send_res.json()
        assert data["conversation_id"] == conv_id
        assert data["role"] == "assistant"
        # Should return valid AI response or friendly config guidance:
        assert len(data["content"]) > 10

        # 3. Verify conversation now contains both user and assistant messages
        history_res = client.get(f"/api/v1/ai/conversations/{conv_id}")
        assert history_res.status_code == 200
        messages = history_res.json()["messages"]
        assert len(messages) >= 2
        assert messages[-2]["role"] == "user"
        assert messages[-2]["content"] == "Explain how this network simulator works."
        assert len(messages[-2]["context_attachments"]) == 1
        assert messages[-1]["role"] == "assistant"

        # 4. Clear conversation messages
        clear_res = client.delete(f"/api/v1/ai/conversations/{conv_id}/messages")
        assert clear_res.status_code == 200
        
        # Verify cleared
        history_res2 = client.get(f"/api/v1/ai/conversations/{conv_id}")
        assert len(history_res2.json()["messages"]) == 0
