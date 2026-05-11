import { BaseEdge, EdgeLabelRenderer, getStraightPath } from "@xyflow/react";

export default function AsyncEdge({ id, sourceX, sourceY, targetX, targetY, label, selected }) {
  const [edgePath, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{ stroke: selected ? "#f97316" : "#fdba74", strokeWidth: selected ? 2 : 1.5, strokeDasharray: "6 3" }}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)` }}
            className="absolute pointer-events-none bg-orange-50 border border-orange-200 rounded px-1.5 py-0.5 text-[10px] text-orange-700 shadow-sm"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
