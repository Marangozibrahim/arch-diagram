import { COMPONENT_TYPES, COLOR_CLASSES } from "../../utils/componentTypes";

export default function TypeBadge({ type }) {
  const meta = COMPONENT_TYPES[type] || COMPONENT_TYPES.service;
  const colors = COLOR_CLASSES[meta.color] || COLOR_CLASSES.gray;
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full uppercase tracking-wide ${colors.badge}`}>
      {meta.label}
    </span>
  );
}
