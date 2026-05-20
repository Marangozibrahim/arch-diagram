import { X, Trash2 } from "lucide-react";
import { useDiagramStore } from "../../../store/diagramStore";
import { useUIStore } from "../../../store/uiStore";
import { useCollabStore } from "../../../store/collaborationStore";

export default function EdgePropertiesPanel() {
  const selectedEdgeId = useUIStore((s) => s.selectedEdgeId);
  const setSelectedEdge = useUIStore((s) => s.setSelectedEdge);
  const edges = useDiagramStore((s) => s.edges);
  const updateEdge = useDiagramStore((s) => s.updateEdge);
  const onEdgesChange = useDiagramStore((s) => s.onEdgesChange);
  const sendWs = useCollabStore((s) => s.sendWs);

  const edge = edges.find((e) => e.id === selectedEdgeId);
  if (!edge) return null;

  const isAsync = edge.type === "asyncEdge";

  const handleTypeToggle = (type) => {
    const patch = {
      type: type === "async" ? "asyncEdge" : "syncEdge",
      animated: type === "async",
      data: { ...edge.data, edge_type: type },
    };
    updateEdge(selectedEdgeId, patch);
    sendWs?.("update_edge", { id: selectedEdgeId, ...patch });
  };

  const handleLabelChange = (value) => {
    updateEdge(selectedEdgeId, { label: value });
    sendWs?.("update_edge", { id: selectedEdgeId, label: value });
  };

  const handleDelete = () => {
    onEdgesChange([{ type: "remove", id: selectedEdgeId }]);
    sendWs?.("delete_edge", { id: selectedEdgeId });
    setSelectedEdge(null);
  };

  return (
    <div className="fixed top-4 right-4 bottom-4 w-72 z-40 flex flex-col bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-gray-200/60 dark:border-zinc-700/60 rounded-xl shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-zinc-700">
        <h3 className="font-semibold text-gray-800 dark:text-zinc-100 text-sm">Edge Properties</h3>
        <div className="flex gap-1">
          <button
            onClick={handleDelete}
            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 dark:hover:text-red-400 text-gray-400 dark:text-zinc-500 transition-colors"
            title="Delete edge"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => setSelectedEdge(null)}
            className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-400 dark:text-zinc-500 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-2">Type</label>
          <div className="flex rounded-lg overflow-hidden border border-gray-300 dark:border-zinc-700 text-xs">
            <button
              onClick={() => handleTypeToggle("sync")}
              className={`flex-1 py-1.5 font-medium transition-colors ${
                !isAsync
                  ? "bg-blue-500 text-white"
                  : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700"
              }`}
            >
              Sync
            </button>
            <button
              onClick={() => handleTypeToggle("async")}
              className={`flex-1 py-1.5 font-medium transition-colors ${
                isAsync
                  ? "bg-sky-500 text-white"
                  : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 hover:bg-gray-200 dark:hover:bg-zinc-700"
              }`}
            >
              Async
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1">Label</label>
          <input
            className="w-full border border-gray-300 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white dark:bg-zinc-800 text-gray-800 dark:text-zinc-200"
            value={edge.label || ""}
            onChange={(e) => handleLabelChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
