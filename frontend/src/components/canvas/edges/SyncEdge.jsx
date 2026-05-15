import { useState, useRef, useEffect, useCallback } from "react";
import { BaseEdge, EdgeLabelRenderer, getStraightPath } from "@xyflow/react";
import { useDiagramStore } from "../../../store/diagramStore";

export default function SyncEdge({ id, sourceX, sourceY, targetX, targetY, label, selected }) {
  const [edgePath, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  const updateEdge = useDiagramStore((s) => s.updateEdge);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const startEdit = useCallback((e) => {
    e.stopPropagation();
    setDraft(label || "");
    setEditing(true);
  }, [label]);

  const commit = useCallback(() => {
    setEditing(false);
    updateEdge(id, { label: draft });
  }, [id, draft, updateEdge]);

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
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)` }}
          className="absolute nodrag nopan pointer-events-auto"
          onDoubleClick={startEdit}
        >
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={onKeyDown}
              className="border border-blue-400 rounded px-1.5 py-0.5 text-[10px] text-gray-700 shadow-sm outline-none w-28 text-center bg-white"
            />
          ) : (
            <div className={`px-1.5 py-0.5 text-[10px] rounded shadow-sm cursor-pointer select-none ${
              label
                ? "bg-white border border-gray-200 text-gray-600"
                : "text-transparent border border-dashed border-gray-300 w-12 h-4 hover:border-gray-400"
            }`}>
              {label || " "}
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
