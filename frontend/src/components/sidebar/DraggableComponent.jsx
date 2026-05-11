import { COLOR_CLASSES } from "../../utils/componentTypes";
import Icon from "../shared/Icon";

export default function DraggableComponent({ type, meta }) {
  const colors = COLOR_CLASSES[meta.color] || COLOR_CLASSES.gray;

  const onDragStart = (e) => {
    e.dataTransfer.setData("application/reactflow", JSON.stringify({ type }));
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-grab active:cursor-grabbing hover:shadow-sm transition-shadow ${colors.bg} ${colors.border}`}
    >
      <span className={`shrink-0 ${colors.icon}`}>
        <Icon name={meta.icon_type} size={14} />
      </span>
      <span className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate">{meta.label}</span>
    </div>
  );
}
