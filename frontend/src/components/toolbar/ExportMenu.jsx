import { useState, useRef, useEffect } from "react";
import { Download, ChevronDown } from "lucide-react";
import { useExport } from "../../hooks/useExport";
import { useUIStore } from "../../store/uiStore";
import { useDiagramStore } from "../../store/diagramStore";
import LoadingSpinner from "../shared/LoadingSpinner";

export default function ExportMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const { doExport } = useExport();
  const exportStatus = useUIStore((s) => s.exportStatus);
  const closeMenu = useUIStore((s) => s.closeMenu);
  const diagramId = useDiagramStore((s) => s.diagramId);

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  };
  const handleMouseEnter = () => clearTimeout(closeTimer.current);

  const handle = (fmt) => { setOpen(false); closeMenu(); doExport(fmt); };

  return (
    <div className="relative" ref={ref} onMouseLeave={handleMouseLeave} onMouseEnter={handleMouseEnter}>
      <button
        onClick={() => setOpen((p) => !p)}
        disabled={!diagramId || exportStatus === "loading"}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {exportStatus === "loading" ? <LoadingSpinner size={14} /> : <Download size={14} />}
        Export
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-gray-50 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-lg shadow-lg py-1 z-50 w-36">
          {["json", "png", "svg"].map((fmt) => (
            <button
              key={fmt}
              onClick={() => handle(fmt)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-zinc-700 uppercase text-gray-700 dark:text-zinc-300"
            >
              {fmt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
