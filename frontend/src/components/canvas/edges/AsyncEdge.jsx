import { useState, useRef, useEffect, useCallback } from "react";
import { BaseEdge, EdgeLabelRenderer, getStraightPath } from "@xyflow/react";
import { useDiagramStore } from "../../../store/diagramStore";
import { useCollabStore } from "../../../store/collaborationStore";

export default function AsyncEdge({ id, sourceX, sourceY, targetX, targetY, label, selected }) {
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
      <BaseEdge
        id={id}
        path={edgePath}
        style={{ stroke: selected ? "#38bdf8" : "#7dd3fc", strokeWidth: selected ? 2 : 1.5, strokeDasharray: "6 3" }}
      />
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
              className="border border-sky-400 dark:border-sky-500 rounded px-1.5 py-0.5 text-[10px] text-sky-800 dark:text-sky-200 shadow-sm outline-none text-center bg-sky-50 dark:bg-zinc-800"
            />
          ) : label ? (
            <div className={`bg-sky-50 dark:bg-zinc-800 border border-sky-200 dark:border-sky-700 text-sky-700 dark:text-sky-300 px-1.5 py-0.5 text-[10px] rounded shadow-sm cursor-pointer select-none whitespace-nowrap transition-shadow ${hovered || selected ? "shadow-md ring-1 ring-sky-300 dark:ring-sky-600" : ""}`}>
              {label}
            </div>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
