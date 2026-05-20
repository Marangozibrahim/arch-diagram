import { X, Trash2 } from "lucide-react";
import { useDiagramStore } from "../../../store/diagramStore";
import { useUIStore } from "../../../store/uiStore";
import { useCollabStore } from "../../../store/collaborationStore";

export default function NodePropertiesPanel() {
  const selectedNodeId = useUIStore((s) => s.selectedNodeId);
  const setSelectedNode = useUIStore((s) => s.setSelectedNode);
  const nodes = useDiagramStore((s) => s.nodes);
  const updateNode = useDiagramStore((s) => s.updateNode);
  const deleteNode = useDiagramStore((s) => s.deleteNode);
  const sendWs = useCollabStore((s) => s.sendWs);

  const node = nodes.find((n) => n.id === selectedNodeId);
  if (!node) return null;

  const { data } = node;

  const handleField = (field, value) => {
    updateNode(selectedNodeId, { [field]: value });
    sendWs?.("update_node", { id: selectedNodeId, [field]: value });
  };
  const handleProp = (key, value) => {
    const properties = { ...data.properties, [key]: value };
    updateNode(selectedNodeId, { properties });
    sendWs?.("update_node", { id: selectedNodeId, properties });
  };

  return (
    <div className="fixed top-4 right-4 bottom-4 w-72 z-40 flex flex-col bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-gray-200/60 dark:border-zinc-700/60 rounded-xl shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-zinc-700">
        <h3 className="font-semibold text-gray-800 dark:text-zinc-100 text-sm">Properties</h3>
        <div className="flex gap-1">
          <button
            onClick={() => {
              deleteNode(selectedNodeId);
              sendWs?.("delete_node", { id: selectedNodeId });
              setSelectedNode(null);
            }}
            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 dark:hover:text-red-400 text-gray-400 dark:text-zinc-500 transition-colors"
            title="Delete node"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => setSelectedNode(null)}
            className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-400 dark:text-zinc-500 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1">Label</label>
          <input
            className="w-full border border-gray-300 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white dark:bg-zinc-800 text-gray-800 dark:text-zinc-200"
            value={data.label || ""}
            onChange={(e) => handleField("label", e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1">Description</label>
          <textarea
            className="w-full border border-gray-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none bg-white dark:bg-zinc-800 text-gray-800 dark:text-zinc-200"
            rows={3}
            value={data.description || ""}
            onChange={(e) => handleField("description", e.target.value)}
          />
        </div>

        {Object.keys(data.properties || {}).length > 0 && (
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-2">Properties</label>
            <div className="space-y-2">
              {Object.entries(data.properties).map(([key, val]) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-zinc-400 w-24 shrink-0 truncate">{key}</span>
                  <input
                    className="flex-1 border border-gray-300 dark:border-zinc-700 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400 bg-white dark:bg-zinc-800 text-gray-800 dark:text-zinc-200"
                    value={String(val)}
                    onChange={(e) => handleProp(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
