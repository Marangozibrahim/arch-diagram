import { Undo, Redo, Cpu, History, LayoutGrid, LogOut, LogIn } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useDiagram } from "../../hooks/useDiagram";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";
import ExportMenu from "./ExportMenu";
import ImportButton from "./ImportButton";
import DiagramPicker from "./DiagramPicker";
import ThemeToggle from "./ThemeToggle";
import VersionHistoryPanel from "./VersionHistoryPanel";
import PresenceAvatars from "../collaboration/PresenceAvatars";
import { useCollabStore } from "../../store/collaborationStore";
import ShareButton from "./ShareButton";
import { useRequireAuth } from "../../hooks/useRequireAuth";

export default function Toolbar({ shareToken = null }) {
  const { save } = useDiagram(shareToken);
  const { requireAuth } = useRequireAuth();
  const { user, logout } = useAuthStore();
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const title = useDiagramStore((s) => s.title);
  const setTitle = useDiagramStore((s) => s.setTitle);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const diagramId = useDiagramStore((s) => s.diagramId);
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const historyIndex = useDiagramStore((s) => s.historyIndex);
  const history = useDiagramStore((s) => s.history);
  const nodes = useDiagramStore((s) => s.nodes);
  const tidyLayout = useDiagramStore((s) => s.tidyLayout);
  const isHistoryOpen = useUIStore((s) => s.isHistoryOpen);
  const toggleHistory = useUIStore((s) => s.toggleHistory);
  const sendWs = useCollabStore((s) => s.sendWs);
  const { fitView } = useReactFlow();

  return (
    <>
      <div className="h-12 bg-gray-50 dark:bg-zinc-900 border-b border-gray-300 dark:border-zinc-700 flex items-center px-4 gap-3 shrink-0">
        <div className="flex items-center gap-2 mr-2">
          <Cpu size={18} className="text-blue-500" />
          <span className="font-semibold text-gray-800 dark:text-zinc-100 text-sm">ArchDiagram</span>
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border-b border-transparent hover:border-gray-200 dark:hover:border-zinc-600 focus:border-blue-400 focus:outline-none text-sm text-gray-700 dark:text-zinc-300 bg-transparent px-1 py-0.5 w-48 transition-colors"
          placeholder="Untitled Diagram"
        />

        {isDirty
          ? <button onClick={() => requireAuth(save)} title="Unsaved changes — click or Ctrl+S to save" className="w-2 h-2 rounded-full bg-orange-400 hover:bg-orange-500 transition-colors shrink-0" />
          : <span className="w-2 h-2 rounded-full bg-gray-200 dark:bg-zinc-700 shrink-0" title="Saved" />
        }

        <div className="h-5 w-px bg-gray-200 dark:bg-zinc-700" />

        <button
          onClick={undo}
          disabled={historyIndex <= 0}
          className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-zinc-400"
          title="Undo"
        >
          <Undo size={14} />
        </button>
        <button
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-zinc-400"
          title="Redo"
        >
          <Redo size={14} />
        </button>
        <button
          onClick={() => {
            const positioned = tidyLayout();
            if (positioned.length) sendWs?.("commit_positions", { nodes: positioned.map((n) => ({ id: n.id, position: n.position })) });
            setTimeout(() => fitView({ duration: 400, padding: 0.15 }), 50);
          }}
          disabled={!nodes.length}
          className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-zinc-400"
          title="Tidy layout (Ctrl+Shift+F)"
        >
          <LayoutGrid size={14} />
        </button>

        <div className="h-5 w-px bg-gray-200 dark:bg-zinc-700" />

        <DiagramPicker />

        <div className="ml-auto flex items-center gap-2">
          <PresenceAvatars />
          <ShareButton />
          <ThemeToggle />
          <button
            onClick={toggleHistory}
            disabled={!diagramId}
            title="Version history"
            className={`p-1.5 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
              isHistoryOpen
                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-500"
                : "hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-600 dark:text-zinc-400"
            }`}
          >
            <History size={14} />
          </button>
          <ImportButton />
          <ExportMenu />
          {user ? (
            <>
              <div className="h-5 w-px bg-gray-200 dark:bg-zinc-700" />
              <span className="text-xs text-gray-500 dark:text-zinc-400 select-none">{user.username}</span>
              <button
                onClick={logout}
                title="Sign out"
                className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-500 dark:text-zinc-400 transition-colors"
              >
                <LogOut size={14} />
              </button>
            </>
          ) : (
            <>
              <div className="h-5 w-px bg-gray-200 dark:bg-zinc-700" />
              <button
                onClick={() => openAuthModal(null)}
                title="Sign in"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 text-blue-500 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
              >
                <LogIn size={13} />
                Sign in
              </button>
            </>
          )}
        </div>
      </div>

      {isHistoryOpen && <VersionHistoryPanel />}
    </>
  );
}
