import uuid
from collections import defaultdict

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, diagram_id: uuid.UUID, ws: WebSocket) -> None:
        await ws.accept()
        self._connections[str(diagram_id)].add(ws)

    def disconnect(self, diagram_id: uuid.UUID, ws: WebSocket) -> None:
        key = str(diagram_id)
        self._connections[key].discard(ws)
        if not self._connections[key]:
            del self._connections[key]

    async def broadcast(self, diagram_id: uuid.UUID, message: dict, exclude: WebSocket | None = None) -> None:
        key = str(diagram_id)
        dead: list[WebSocket] = []
        for ws in self._connections.get(key, set()):
            if ws is exclude:
                continue
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(diagram_id, ws)


ws_manager = ConnectionManager()
