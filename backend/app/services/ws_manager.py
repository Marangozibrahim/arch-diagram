import uuid
from collections import defaultdict
from dataclasses import dataclass

from fastapi import WebSocket

SESSION_COLORS = [
    "#f97316", "#3b82f6", "#22c55e", "#a855f7",
    "#ec4899", "#14b8a6", "#eab308", "#6366f1",
    "#ef4444", "#06b6d4",
]


@dataclass
class Session:
    ws: WebSocket
    session_id: str
    display_name: str
    color: str

    def to_dict(self) -> dict:
        return {
            "session_id": self.session_id,
            "display_name": self.display_name,
            "color": self.color,
        }


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, list[Session]] = defaultdict(list)
        self._counters: dict[str, int] = defaultdict(int)

    async def connect(
        self, diagram_id: uuid.UUID, ws: WebSocket, display_name: str | None = None
    ) -> Session:
        await ws.accept()
        key = str(diagram_id)
        n = self._counters[key] + 1
        self._counters[key] = n
        color = SESSION_COLORS[(n - 1) % len(SESSION_COLORS)]
        session = Session(
            ws=ws,
            session_id=str(uuid.uuid4()),
            display_name=display_name or f"User {n}",
            color=color,
        )
        self._connections[key].append(session)
        return session

    def disconnect(self, diagram_id: uuid.UUID, session_id: str) -> None:
        key = str(diagram_id)
        self._connections[key] = [
            s for s in self._connections[key] if s.session_id != session_id
        ]
        if not self._connections[key]:
            del self._connections[key]
            del self._counters[key]

    async def broadcast(
        self,
        diagram_id: uuid.UUID,
        message: dict,
        exclude_session_id: str | None = None,
    ) -> None:
        key = str(diagram_id)
        dead: list[str] = []
        for session in list(self._connections.get(key, [])):
            if session.session_id == exclude_session_id:
                continue
            try:
                await session.ws.send_json(message)
            except Exception:
                dead.append(session.session_id)
        for sid in dead:
            self.disconnect(diagram_id, sid)

    async def send_to(
        self, diagram_id: uuid.UUID, session_id: str, message: dict
    ) -> None:
        key = str(diagram_id)
        for session in self._connections.get(key, []):
            if session.session_id == session_id:
                try:
                    await session.ws.send_json(message)
                except Exception:
                    self.disconnect(diagram_id, session_id)
                return

    def get_sessions(self, diagram_id: uuid.UUID) -> list[Session]:
        return list(self._connections.get(str(diagram_id), []))


ws_manager = ConnectionManager()
