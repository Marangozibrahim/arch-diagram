import { useState, useRef, useEffect } from "react";
import { FolderOpen, ChevronDown } from "lucide-react";
import { listDiagrams } from "../../api/diagrams";
import { useDiagram } from "../../hooks/useDiagram";
import { useRequireAuth } from "../../hooks/useRequireAuth";

export default function DiagramPicker() {
  const [open, setOpen] = useState(false);
  const [diagrams, setDiagrams] = useState([]);
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const { load } = useDiagram();
  const { requireAuth } = useRequireAuth();

  const fetchDiagrams = async () => {
    try {
      const data = await listDiagrams();
      setDiagrams(data);
    } catch {}
  };

  const handleOpen = () => {
    requireAuth(() => {
      setOpen((p) => !p);
      if (!open) fetchDiagrams();
    });
  };

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  };

  const handleMouseEnter = () => {
    clearTimeout(closeTimer.current);
  };

  return (
    <div className="relative" ref={ref} onMouseLeave={handleMouseLeave} onMouseEnter={handleMouseEnter}>
      <button
        onClick={handleOpen}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
      >
        <FolderOpen size={14} />
        Open
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg shadow-lg py-1 z-50 w-64 max-h-64 overflow-y-auto">
          {diagrams.length === 0
            ? <p className="px-3 py-2 text-sm text-gray-400 dark:text-gray-500">No saved diagrams</p>
            : diagrams.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { load(d.id); setOpen(false); }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 truncate text-gray-700 dark:text-gray-300"
                >
                  {d.title}
                </button>
              ))}
        </div>
      )}
    </div>
  );
}
