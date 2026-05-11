import { Handle, Position } from "@xyflow/react";
import { Pencil } from "lucide-react";
import { COMPONENT_TYPES, COLOR_CLASSES } from "../../../utils/componentTypes";
import Icon from "../../shared/Icon";
import TypeBadge from "../../shared/TypeBadge";
import { useUIStore } from "../../../store/uiStore";

export default function BaseNode({ data, selected }) {
  const { type, label, icon_type, properties, style } = data;
  const meta = COMPONENT_TYPES[type] || COMPONENT_TYPES.service;
  const colorName = style?.color_scheme || meta.color;
  const colors = COLOR_CLASSES[colorName] || COLOR_CLASSES.gray;
  const setSelectedNode = useUIStore((s) => s.setSelectedNode);

  const firstProp = Object.entries(properties || {})[0];
  const propHint = firstProp ? `${firstProp[1]}` : null;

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
      <Handle type="target" position={Position.Top} className="!bg-gray-400 dark:!bg-gray-500" />
      <Handle type="target" position={Position.Left} className="!bg-gray-400 dark:!bg-gray-500" />

      <div className="px-3 pt-2.5 pb-1">
        <div className="flex items-center justify-between mb-1.5">
          <TypeBadge type={type} />
          <button
            className="opacity-0 group-hover:opacity-100 hover:opacity-100 p-0.5 rounded hover:bg-white/60 transition-opacity"
            onClick={(e) => { e.stopPropagation(); setSelectedNode(data.id); }}
          >
            <Pencil size={11} className="text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className={`shrink-0 ${colors.icon}`}>
            <Icon name={icon_type || meta.icon_type} size={22} />
          </div>
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-tight truncate">{label}</span>
        </div>
      </div>

      {propHint && (
        <div className={`px-3 py-1 rounded-b-xl border-t ${colors.border} bg-white/50 dark:bg-black/20`}>
          <span className="text-[11px] text-gray-500 dark:text-gray-400 truncate block">{propHint}</span>
        </div>
      )}

      <Handle type="source" position={Position.Bottom} className="!bg-gray-400 dark:!bg-gray-500" />
      <Handle type="source" position={Position.Right} className="!bg-gray-400 dark:!bg-gray-500" />
    </div>
  );
}
