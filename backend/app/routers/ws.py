import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.services import diagram_service
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["websocket"])

STRUCTURAL_OPS = {
    "update_node", "add_node", "delete_node",
    "add_edge", "update_edge", "delete_edge",
    "replace_all", "commit_positions",
}


@router.websocket("/ws/diagrams/{diagram_id}")
async def diagram_ws(diagram_id: uuid.UUID, ws: WebSocket):
    async with async_session_factory() as db:
        diagram = await diagram_service.get_diagram(db, diagram_id)
        if not diagram:
            await ws.close(code=4004)
            return

    session = await ws_manager.connect(diagram_id, ws)

    # Tell the new client its session identity
    await ws_manager.send_to(diagram_id, session.session_id, {
        "op": "session_assigned",
        "payload": session.to_dict(),
    })

    # Broadcast updated presence list to everyone (including the new client)
    sessions = ws_manager.get_sessions(diagram_id)
    await ws_manager.broadcast(diagram_id, {
        "op": "presence_update",
        "payload": {"sessions": [s.to_dict() for s in sessions]},
    })

    try:
        while True:
            data = await ws.receive_json()
            op = data.get("op")
            payload = data.get("payload", {})

            if op == "cursor_move":
                await ws_manager.broadcast(diagram_id, {
                    "op": "cursor_move",
                    "session_id": session.session_id,
                    "payload": payload,
                }, exclude_session_id=session.session_id)

            elif op in STRUCTURAL_OPS:
                await ws_manager.broadcast(diagram_id, {
                    "op": op,
                    "session_id": session.session_id,
                    "payload": payload,
                }, exclude_session_id=session.session_id)

    except WebSocketDisconnect:
        ws_manager.disconnect(diagram_id, session.session_id)
        remaining = ws_manager.get_sessions(diagram_id)
        await ws_manager.broadcast(diagram_id, {
            "op": "presence_update",
            "payload": {"sessions": [s.to_dict() for s in remaining]},
        })
