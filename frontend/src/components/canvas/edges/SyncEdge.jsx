import { BaseEdge, EdgeLabelRenderer, getStraightPath } from "@xyflow/react";

export default function SyncEdge({ id, sourceX, sourceY, targetX, targetY, label, data, selected }) {
  const [edgePath, labelX, labelY] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{ stroke: selected ? "#3b82f6" : "#94a3b8", strokeWidth: selected ? 2 : 1.5 }} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)` }}
            className="absolute pointer-events-none bg-white border border-gray-200 rounded px-1.5 py-0.5 text-[10px] text-gray-600 shadow-sm"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
