import { Minus, Plus, Undo2, Redo2 } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useDiagramStore } from "../../store/diagramStore";

const GLASS = "bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200/60 dark:border-gray-700/60";

export default function FloatingControls() {
  const { zoomIn, zoomOut } = useReactFlow();
  const zoom = useDiagramStore((s) => Math.round((s.viewport?.zoom ?? 1) * 100));
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const historyIndex = useDiagramStore((s) => s.historyIndex);
  const historyLen = useDiagramStore((s) => s.history.length);

  const btn = "p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-gray-400";

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 px-3 py-2 rounded-full shadow-lg ${GLASS}`}
    >
      {/* Zoom out */}
      <button onClick={() => zoomOut({ duration: 200 })} className={btn} title="Zoom out">
        <Minus size={13} />
      </button>

      {/* Zoom value */}
      <span className="text-xs font-mono w-10 text-center select-none text-gray-700 dark:text-gray-300">
        {zoom}%
      </span>

      {/* Zoom in */}
      <button onClick={() => zoomIn({ duration: 200 })} className={btn} title="Zoom in">
        <Plus size={13} />
      </button>

      {/* Separator */}
      <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1" />

      {/* Undo */}
      <button onClick={undo} disabled={historyIndex <= 0} className={btn} title="Undo (Ctrl+Z)">
        <Undo2 size={13} />
      </button>

      {/* Redo */}
      <button onClick={redo} disabled={historyIndex >= historyLen - 1} className={btn} title="Redo (Ctrl+Y)">
        <Redo2 size={13} />
      </button>
    </div>
  );
}
