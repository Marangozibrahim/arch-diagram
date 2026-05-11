import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.services import diagram_service
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/diagrams/{diagram_id}")
async def diagram_ws(diagram_id: uuid.UUID, ws: WebSocket):
    async with async_session_factory() as db:
        diagram = await diagram_service.get_diagram(db, diagram_id)
        if not diagram:
            await ws.close(code=4004)
            return

    await ws_manager.connect(diagram_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            await ws_manager.broadcast(diagram_id, data, exclude=ws)
    except WebSocketDisconnect:
        ws_manager.disconnect(diagram_id, ws)
