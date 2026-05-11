import { useEffect, useRef } from "react";
import { useDiagramStore } from "../store/diagramStore";

export function useWebSocket(diagramId) {
  const wsRef = useRef(null);
  const updateNode = useDiagramStore((s) => s.updateNode);
  const addNode = useDiagramStore((s) => s.addNode);
  const deleteNode = useDiagramStore((s) => s.deleteNode);
  const applyAIResult = useDiagramStore((s) => s.applyAIResult);

  useEffect(() => {
    if (!diagramId) return;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws/diagrams/${diagramId}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      switch (msg.op) {
        case "replace_all":
          applyAIResult(msg.payload);
          break;
        case "update_node":
          updateNode(msg.payload.id, msg.payload);
          break;
        case "add_node":
          addNode(msg.payload);
          break;
        case "delete_node":
          deleteNode(msg.payload.id);
          break;
      }
    };

    return () => ws.close();
  }, [diagramId]);

  const send = (op, payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "patch", op, payload }));
    }
  };

  return { send };
}
