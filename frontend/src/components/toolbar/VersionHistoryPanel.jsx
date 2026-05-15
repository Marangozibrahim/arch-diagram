import { useEffect, useState } from "react";
import { History, X, RotateCcw } from "lucide-react";
import { listVersions, getVersion } from "../../api/diagrams";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { useReactFlow } from "@xyflow/react";

function fmt(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function VersionHistoryPanel() {
  const { fitView } = useReactFlow();
  const diagramId = useDiagramStore((s) => s.diagramId);
  const currentVersion = useDiagramStore((s) => s.version);
  const currentNodes = useDiagramStore((s) => s.nodes);
  const currentEdges = useDiagramStore((s) => s.edges);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const loadDiagram = useDiagramStore((s) => s.loadDiagram);
  const markDirty = useDiagramStore((s) => s.markDirty);
  const title = useDiagramStore((s) => s.title);
  const toggleHistory = useUIStore((s) => s.toggleHistory);

  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!diagramId) return;
    setLoading(true);
    listVersions(diagramId)
      .then(setVersions)
      .catch(() => setError("Failed to load history."))
      .finally(() => setLoading(false));
  }, [diagramId]);

  const restore = async (versionNum) => {
    setRestoring(versionNum);
    try {
      const v = await getVersion(diagramId, versionNum);
      loadDiagram({ id: diagramId, title, data: v.data });
      markDirty();
      setTimeout(() => fitView({ duration: 600, padding: 0.15 }), 50);
      toggleHistory();
    } catch {
      setError(`Failed to restore v${versionNum}.`);
    } finally {
      setRestoring(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={(e) => { if (e.target === e.currentTarget) toggleHistory(); }}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/20" onClick={toggleHistory} />

      {/* Panel */}
      <div className="relative z-10 w-72 h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
            <History size={15} />
            Version History
          </div>
          <button onClick={toggleHistory} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {/* Current save — always shown first */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-blue-100 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  v{currentVersion ?? "—"} · Current
                </span>
                {isDirty && (
                  <span className="text-xs text-orange-500 dark:text-orange-400">(unsaved changes)</span>
                )}
              </div>
              <div className="text-xs text-blue-400 dark:text-blue-600 mt-0.5">
                {currentNodes.length} nodes · {currentEdges.length} edges
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center h-24 text-sm text-gray-400">Loading…</div>
          )}
          {error && (
            <p className="m-4 text-xs text-red-500 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg border border-red-200 dark:border-red-800">{error}</p>
          )}
          {!loading && !error && versions.length === 0 && (
            <div className="flex flex-col items-center justify-center h-32 gap-2 text-gray-400 dark:text-gray-600">
              <History size={24} />
              <p className="text-xs">No previous versions yet.</p>
              <p className="text-xs text-center px-6">Versions are created each time you save.</p>
            </div>
          )}
          {versions.map((v) => (
            <div
              key={v.id}
              className="group flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">v{v.version_num}</span>
                  <span className="text-xs text-gray-400 dark:text-gray-500 truncate">{fmt(v.snapshot_at)}</span>
                </div>
                <div className="text-xs text-gray-400 dark:text-gray-600 mt-0.5">
                  {v.data?.nodes?.length ?? 0} nodes · {v.data?.edges?.length ?? 0} edges
                </div>
              </div>
              <button
                onClick={() => restore(v.version_num)}
                disabled={restoring === v.version_num}
                title={`Restore v${v.version_num}`}
                className="ml-2 flex items-center gap-1 px-2 py-1 rounded text-xs text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-40 transition-colors opacity-0 group-hover:opacity-100"
              >
                {restoring === v.version_num ? (
                  <span className="animate-spin inline-block w-3 h-3 border border-blue-400 border-t-transparent rounded-full" />
                ) : (
                  <RotateCcw size={12} />
                )}
                Restore
              </button>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 shrink-0">
          <p className="text-xs text-gray-400 dark:text-gray-600">Restoring loads the version into the canvas. Save to keep it.</p>
        </div>
      </div>
    </div>
  );
}
