import { useState, useRef, useEffect } from "react";
import { FolderOpen, ChevronDown, Plus, Trash2 } from "lucide-react";
import { listDiagrams, deleteDiagram } from "../../api/diagrams";
import { useDiagram } from "../../hooks/useDiagram";
import { useDiagramStore } from "../../store/diagramStore";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import { useUIStore } from "../../store/uiStore";

export default function DiagramPicker() {
  const [open, setOpen] = useState(false);
  const [diagrams, setDiagrams] = useState([]);
  const [deletingId, setDeletingId] = useState(null); // id pending confirm
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const { load } = useDiagram();
  const reset = useDiagramStore((s) => s.reset);
  const currentId = useDiagramStore((s) => s.diagramId);
  const { requireAuth } = useRequireAuth();
  const closeMenu = useUIStore((s) => s.closeMenu);

  const fetchDiagrams = async () => {
    try {
      const data = await listDiagrams();
      setDiagrams(data);
    } catch {}
  };

  const handleOpen = () => {
    requireAuth(() => {
      const next = !open;
      setOpen(next);
      if (next) fetchDiagrams();
    });
  };

  // close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) {
        setOpen(false);
        setDeletingId(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setDeletingId(null);
      closeMenu();
    }, 200);
  };

  const handleMouseEnter = () => clearTimeout(closeTimer.current);

  const handleNew = () => {
    reset();
    setOpen(false);
    closeMenu();
  };

  const handleLoad = (id) => {
    if (id === currentId) { setOpen(false); closeMenu(); return; }
    load(id);
    setOpen(false);
    closeMenu();
  };

  const handleDeleteClick = (e, id) => {
    e.stopPropagation();
    setDeletingId(id);
  };

  const handleDeleteConfirm = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteDiagram(id);
      // if deleting current diagram, reset canvas
      if (id === currentId) reset();
      setDiagrams((prev) => prev.filter((d) => d.id !== id));
    } catch {}
    setDeletingId(null);
    setOpen(false);
    closeMenu();
  };

  const handleDeleteCancel = (e) => {
    e.stopPropagation();
    setDeletingId(null);
  };

  return (
    <div
      className="relative"
      ref={ref}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
    >
      <button
        onClick={handleOpen}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 transition-colors"
      >
        <FolderOpen size={14} />
        Open
        <ChevronDown size={12} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 bg-gray-50 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-lg shadow-lg py-1 z-50 w-72 max-h-80 overflow-y-auto">
          {/* New diagram */}
          <button
            onClick={handleNew}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-500 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
          >
            <Plus size={14} />
            New diagram
          </button>

          {diagrams.length > 0 && (
            <div className="my-1 border-t border-gray-200 dark:border-zinc-700" />
          )}

          {diagrams.length === 0 ? (
            <p className="px-3 py-2 text-sm text-gray-400 dark:text-zinc-500">No saved diagrams</p>
          ) : (
            diagrams.map((d) => (
              <div
                key={d.id}
                className={`flex items-center gap-1 px-3 py-2 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors group ${
                  d.id === currentId ? "bg-blue-50 dark:bg-blue-950/30" : ""
                }`}
              >
                {deletingId === d.id ? (
                  /* confirm row */
                  <div className="flex items-center gap-2 w-full">
                    <span className="text-xs text-red-500 flex-1">Delete "{d.title}"?</span>
                    <button
                      onClick={(e) => handleDeleteConfirm(e, d.id)}
                      className="text-xs px-2 py-0.5 rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={handleDeleteCancel}
                      className="text-xs px-2 py-0.5 rounded border border-gray-300 dark:border-zinc-600 text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  /* normal row */
                  <>
                    <button
                      onClick={() => handleLoad(d.id)}
                      className="flex-1 text-left text-sm truncate text-gray-700 dark:text-zinc-300"
                    >
                      {d.title}
                    </button>
                    <button
                      onClick={(e) => handleDeleteClick(e, d.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-gray-400 hover:text-red-500 transition-all shrink-0"
                      title="Delete diagram"
                    >
                      <Trash2 size={12} />
                    </button>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
