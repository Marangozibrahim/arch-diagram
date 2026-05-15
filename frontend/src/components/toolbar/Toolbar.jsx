import { Undo, Redo, Cpu } from "lucide-react";
import { useDiagram } from "../../hooks/useDiagram";
import { useDiagramStore } from "../../store/diagramStore";
import ExportMenu from "./ExportMenu";
import ImportButton from "./ImportButton";
import DiagramPicker from "./DiagramPicker";
import ThemeToggle from "./ThemeToggle";

export default function Toolbar() {
  const { save } = useDiagram();
  const title = useDiagramStore((s) => s.title);
  const setTitle = useDiagramStore((s) => s.setTitle);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const historyIndex = useDiagramStore((s) => s.historyIndex);
  const history = useDiagramStore((s) => s.history);

  return (
    <div className="h-12 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 gap-3 shrink-0">
      <div className="flex items-center gap-2 mr-2">
        <Cpu size={18} className="text-blue-500" />
        <span className="font-semibold text-gray-800 dark:text-gray-100 text-sm">ArchDiagram</span>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="border-b border-transparent hover:border-gray-200 dark:hover:border-gray-600 focus:border-blue-400 focus:outline-none text-sm text-gray-700 dark:text-gray-300 bg-transparent px-1 py-0.5 w-48 transition-colors"
        placeholder="Untitled Diagram"
      />

      {isDirty
        ? <button onClick={save} title="Unsaved changes — click or Ctrl+S to save" className="w-2 h-2 rounded-full bg-orange-400 hover:bg-orange-500 transition-colors shrink-0" />
        : <span className="w-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700 shrink-0" title="Saved" />
      }

      <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />

      <button
        onClick={undo}
        disabled={historyIndex <= 0}
        className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-gray-400"
        title="Undo"
      >
        <Undo size={14} />
      </button>
      <button
        onClick={redo}
        disabled={historyIndex >= history.length - 1}
        className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-gray-400"
        title="Redo"
      >
        <Redo size={14} />
      </button>

      <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />

      <DiagramPicker />

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <ImportButton />
        <ExportMenu />
      </div>
    </div>
  );
}
