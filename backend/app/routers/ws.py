import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.db.session import async_session_factory
from app.dependencies import COOKIE_NAME
from app.services import diagram_service
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["websocket"])

STRUCTURAL_OPS = {
    "update_node", "add_node", "delete_node",
    "add_edge", "update_edge", "delete_edge",
    "replace_all", "commit_positions",
}


@router.websocket("/ws/diagrams/{diagram_id}")
async def diagram_ws(diagram_id: uuid.UUID, ws: WebSocket, share_token: str | None = None):
    async with async_session_factory() as db:
        diagram = await diagram_service.get_diagram(db, diagram_id)
        if not diagram:
            await ws.close(code=4004)
            return

        # Resolve authenticated user from session cookie
        current_user = None
        session_id = ws.cookies.get(COOKIE_NAME)
        if session_id:
            from app.services.auth_service import get_session, get_user_by_id
            redis = ws.app.state.redis
            user_id = await get_session(redis, session_id)
            if user_id:
                current_user = await get_user_by_id(db, user_id)

        allowed = await diagram_service.check_diagram_access(db, diagram, current_user, share_token)
        if not allowed:
            await ws.close(code=4003)
            return

    display_name = current_user.username if current_user else None
    session = await ws_manager.connect(diagram_id, ws, display_name=display_name)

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
