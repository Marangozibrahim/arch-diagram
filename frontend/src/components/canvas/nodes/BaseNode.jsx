import { useState, useRef, useEffect, useCallback } from "react";
import { Handle, Position } from "@xyflow/react";
import { COMPONENT_TYPES, COLOR_CLASSES } from "../../../utils/componentTypes";
import Icon from "../../shared/Icon";
import TypeBadge from "../../shared/TypeBadge";
import { useUIStore } from "../../../store/uiStore";
import { useDiagramStore } from "../../../store/diagramStore";
import { useCollabStore } from "../../../store/collaborationStore";

export default function BaseNode({ data, selected }) {
  const { type, label, icon_type, properties, style } = data;
  const meta = COMPONENT_TYPES[type] || COMPONENT_TYPES.service;
  const colorName = style?.color_scheme || meta.color;
  const colors = COLOR_CLASSES[colorName] || COLOR_CLASSES.gray;
  const setSelectedNode = useUIStore((s) => s.setSelectedNode);
  const updateNode = useDiagramStore((s) => s.updateNode);
  const sendWs = useCollabStore((s) => s.sendWs);

  const firstProp = Object.entries(properties || {})[0];
  const propHint = firstProp ? `${firstProp[1]}` : null;
  const propKey = firstProp ? firstProp[0] : null;

  // editing: null | "label" | "prop"
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const startEdit = useCallback((field, e) => {
    e.stopPropagation();
    setDraft(field === "label" ? (label || "") : (propHint || ""));
    setEditing(field);
  }, [label, propHint]);

  const commit = useCallback(() => {
    if (editing === "label") {
      updateNode(data.id, { label: draft });
      sendWs?.("update_node", { id: data.id, label: draft });
    } else if (editing === "prop" && propKey) {
      const properties = { ...data.properties, [propKey]: draft };
      updateNode(data.id, { properties });
      sendWs?.("update_node", { id: data.id, properties });
    }
    setEditing(null);
  }, [editing, draft, data.id, data.properties, propKey, updateNode, sendWs]);

  const onKeyDown = useCallback((e) => {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { setEditing(null); }
    e.stopPropagation();
  }, [commit]);

  return (
    <div
      className={`
        relative w-44 rounded-xl border-2 shadow-sm cursor-pointer select-none
        ${colors.bg} ${colors.border}
        ${selected ? "ring-2 ring-offset-1 ring-blue-500" : ""}
        hover:shadow-md transition-shadow
      `}
      onDoubleClick={() => setSelectedNode(data.id)}
    >
      <Handle type="target" position={Position.Top} className="!bg-zinc-400 dark:!bg-zinc-500" />
      <Handle type="target" position={Position.Left} className="!bg-zinc-400 dark:!bg-zinc-500" />

      <div className="px-3 pt-2.5 pb-1">
        <div className="mb-1.5">
          <TypeBadge type={type} />
        </div>

        <div className="flex items-center gap-2">
          <div className={`shrink-0 ${colors.icon}`}>
            <Icon name={icon_type || meta.icon_type} size={22} />
          </div>
          {editing === "label" ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={onKeyDown}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex-1 min-w-0 border border-blue-400 dark:border-blue-500 rounded px-1.5 py-0.5 text-sm font-semibold text-gray-800 dark:text-zinc-100 bg-white dark:bg-zinc-800 outline-none shadow-sm nodrag"
            />
          ) : (
            <span
              className="text-sm font-semibold text-gray-800 dark:text-zinc-100 leading-tight truncate"
              onDoubleClick={(e) => startEdit("label", e)}
              title="Double-click to edit"
            >
              {label}
            </span>
          )}
        </div>
      </div>

      {propHint && (
        <div className={`px-3 py-1 rounded-b-xl border-t ${colors.border} bg-white/80 dark:bg-zinc-900`}>
          {editing === "prop" ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={onKeyDown}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="w-full border border-blue-400 dark:border-blue-500 rounded px-1.5 py-0.5 text-[11px] text-gray-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 outline-none shadow-sm nodrag"
            />
          ) : (
            <span
              className="text-[11px] text-gray-500 dark:text-zinc-400 truncate block"
              onDoubleClick={(e) => startEdit("prop", e)}
              title="Double-click to edit"
            >
              {propHint}
            </span>
          )}
        </div>
      )}

      <Handle type="source" position={Position.Bottom} className="!bg-zinc-400 dark:!bg-zinc-500" />
      <Handle type="source" position={Position.Right} className="!bg-zinc-400 dark:!bg-zinc-500" />
    </div>
  );
}
