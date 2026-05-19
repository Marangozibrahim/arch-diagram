import { useCallback, useEffect, useRef } from "react";
import { useDiagramStore } from "../store/diagramStore";
import { useCollabStore } from "../store/collaborationStore";

export function useWebSocket(diagramId, shareToken = null) {
  const wsRef = useRef(null);

  const applyRemoteUpdateNode      = useDiagramStore((s) => s.applyRemoteUpdateNode);
  const applyRemoteAddNode         = useDiagramStore((s) => s.applyRemoteAddNode);
  const applyRemoteDeleteNode      = useDiagramStore((s) => s.applyRemoteDeleteNode);
  const applyRemoteAddEdge         = useDiagramStore((s) => s.applyRemoteAddEdge);
  const applyRemoteUpdateEdge      = useDiagramStore((s) => s.applyRemoteUpdateEdge);
  const applyRemoteDeleteEdge      = useDiagramStore((s) => s.applyRemoteDeleteEdge);
  const applyRemoteCommitPositions = useDiagramStore((s) => s.applyRemoteCommitPositions);
  const applyRemoteReplaceAll      = useDiagramStore((s) => s.applyRemoteReplaceAll);

  const setMySession      = useCollabStore((s) => s.setMySession);
  const applyPresence     = useCollabStore((s) => s.applyPresenceUpdate);
  const applyRemoteCursor = useCollabStore((s) => s.applyRemoteCursor);

  useEffect(() => {
    if (!diagramId) return;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const base = `${protocol}://${window.location.host}/ws/diagrams/${diagramId}`;
    const url = shareToken ? `${base}?share_token=${shareToken}` : base;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      switch (msg.op) {
        case "session_assigned":
          setMySession(msg.payload);
          break;
        case "presence_update":
          applyPresence(msg.payload.sessions);
          break;
        case "cursor_move":
          applyRemoteCursor(msg.session_id, msg.payload.x, msg.payload.y);
          break;
        case "replace_all":
          applyRemoteReplaceAll(msg.payload);
          break;
        case "update_node":
          applyRemoteUpdateNode(msg.payload.id, msg.payload);
          break;
        case "add_node":
          applyRemoteAddNode(msg.payload);
          break;
        case "delete_node":
          applyRemoteDeleteNode(msg.payload.id);
          break;
        case "add_edge":
          applyRemoteAddEdge(msg.payload);
          break;
        case "update_edge":
          applyRemoteUpdateEdge(msg.payload.id, msg.payload);
          break;
        case "delete_edge":
          applyRemoteDeleteEdge(msg.payload.id);
          break;
        case "commit_positions":
          applyRemoteCommitPositions(msg.payload.nodes);
          break;
      }
    };

    return () => ws.close();
  }, [diagramId, shareToken]);

  const send = useCallback((op, payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ op, payload }));
    }
  }, []);

  return { send };
}
