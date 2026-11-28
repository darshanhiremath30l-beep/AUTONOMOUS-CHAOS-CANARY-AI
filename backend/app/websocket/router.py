from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from backend.app.websocket.manager import ws_manager
from backend.app.core.logging import logger

router = APIRouter(tags=["WebSocket Realtime"])

@router.websocket("/ws/canvas")
async def websocket_canvas_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle client ping or control messages
            logger.debug(f"Received WS message: {data}")
            await websocket.send_text(f'{{"type":"pong","received":{data}}}')
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket exception: {e}")
        ws_manager.disconnect(websocket)
