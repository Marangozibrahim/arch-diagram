import { useReactFlow } from "@xyflow/react";
import { useCollabStore } from "../../../store/collaborationStore";

export default function RemoteCursors() {
  const peers = useCollabStore((s) => s.peers);
  const { flowToScreenPosition } = useReactFlow();

  return (
    <>
      {Object.entries(peers).map(([sessionId, peer]) => {
        if (!peer.cursor) return null;
        const screen = flowToScreenPosition({ x: peer.cursor.x, y: peer.cursor.y });
        return (
          <div
            key={sessionId}
            className="absolute pointer-events-none z-50 flex items-center gap-1"
            style={{ left: screen.x, top: screen.y }}
          >
            <svg width="14" height="18" viewBox="0 0 14 18" fill="none">
              <path
                d="M0 0 L0 14 L3.5 10.5 L7 18 L8.75 17.25 L5.25 9.75 L10.5 9.75 Z"
                fill={peer.color}
                stroke="white"
                strokeWidth="1"
              />
            </svg>
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap leading-none"
              style={{ background: peer.color, color: "white" }}
            >
              {peer.display_name}
            </span>
          </div>
        );
      })}
    </>
  );
}
