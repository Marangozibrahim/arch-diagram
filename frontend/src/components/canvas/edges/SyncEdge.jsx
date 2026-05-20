import { useState, useRef, useEffect, useCallback } from "react";
import { BaseEdge, EdgeLabelRenderer, getStraightPath } from "@xyflow/react";
import { useDiagramStore } from "../../../store/diagramStore";
import { useCollabStore } from "../../../store/collaborationStore";

export default function SyncEdge({ id, sourceX, sourceY, targetX, targetY, label, selected }) {
  const [edgePath, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  const updateEdge = useDiagramStore((s) => s.updateEdge);
  const sendWs = useCollabStore((s) => s.sendWs);
  const [editing, setEditing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);
  const sizerRef = useRef(null);
  const [inputWidth, setInputWidth] = useState(60);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  useEffect(() => {
    if (editing && sizerRef.current) {
      setInputWidth(Math.max(40, sizerRef.current.offsetWidth + 16));
    }
  }, [draft, editing]);

  const startEdit = useCallback((e) => {
    e.stopPropagation();
    setDraft(label || "");
    setEditing(true);
  }, [label]);

  const commit = useCallback(() => {
    setEditing(false);
    updateEdge(id, { label: draft });
    sendWs?.("update_edge", { id, label: draft });
  }, [id, draft, updateEdge, sendWs]);

  const onKeyDown = useCallback((e) => {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { setEditing(false); }
    e.stopPropagation();
  }, [commit]);

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{ stroke: selected ? "#3b82f6" : "#94a3b8", strokeWidth: selected ? 2 : 1.5 }} />
      <EdgeLabelRenderer>
        <div
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`, minWidth: 24, minHeight: 16, zIndex: hovered || selected ? 50 : 1 }}
          className="absolute nodrag nopan pointer-events-auto flex items-center justify-center"
          onDoubleClick={startEdit}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {/* hidden sizer mirrors input text to compute natural width */}
          <span
            ref={sizerRef}
            className="absolute invisible whitespace-pre text-[10px] px-1.5"
            aria-hidden
          >
            {draft || " "}
          </span>
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={onKeyDown}
              style={{ width: inputWidth }}
              className="border border-blue-400 rounded px-1.5 py-0.5 text-[10px] text-gray-700 dark:text-zinc-200 shadow-sm outline-none text-center bg-white dark:bg-zinc-800 dark:border-blue-500"
            />
          ) : label ? (
            <div className={`bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-600 text-gray-600 dark:text-zinc-300 px-1.5 py-0.5 text-[10px] rounded shadow-sm cursor-pointer select-none whitespace-nowrap transition-shadow ${hovered || selected ? "shadow-md ring-1 ring-blue-300 dark:ring-blue-600 z-50" : ""}`}>
              {label}
            </div>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
