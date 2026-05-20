import { Minus, Plus, Undo2, Redo2 } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useDiagramStore } from "../../store/diagramStore";

const GLASS = "bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-gray-200/60 dark:border-zinc-700/60";

export default function FloatingControls() {
  const { zoomIn, zoomOut } = useReactFlow();
  const zoom = useDiagramStore((s) => Math.round((s.viewport?.zoom ?? 1) * 100));
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const historyIndex = useDiagramStore((s) => s.historyIndex);
  const historyLen = useDiagramStore((s) => s.history.length);

  const btn = "p-2 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-zinc-400";

  return (
    <div className="fixed bottom-[15px] left-4 z-40 flex items-center gap-2 w-56">
      {/* Zoom group */}
      <div className={`flex flex-1 items-center gap-0.5 px-2.5 py-2 rounded-lg shadow-lg ${GLASS}`}>
        <button onClick={() => zoomOut({ duration: 200 })} className={btn} title="Zoom out">
          <Minus size={15} />
        </button>
        <span className="text-sm font-mono flex-1 text-center select-none text-gray-700 dark:text-zinc-300">
          {zoom}%
        </span>
        <button onClick={() => zoomIn({ duration: 200 })} className={btn} title="Zoom in">
          <Plus size={15} />
        </button>
      </div>

      {/* Undo/Redo group */}
      <div className={`flex items-center gap-0.5 px-2.5 py-2 rounded-lg shadow-lg ${GLASS}`}>
        <button onClick={undo} disabled={historyIndex <= 0} className={btn} title="Undo (Ctrl+Z)">
          <Undo2 size={15} />
        </button>
        <button onClick={redo} disabled={historyIndex >= historyLen - 1} className={btn} title="Redo (Ctrl+Y)">
          <Redo2 size={15} />
        </button>
      </div>
    </div>
  );
}
