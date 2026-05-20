import { useEffect, useRef, useCallback } from "react";
import { Menu, X, Cpu, Undo, Redo, LayoutGrid, History, LogOut, LogIn } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useDiagram } from "../../hooks/useDiagram";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";
import { useCollabStore } from "../../store/collaborationStore";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import ExportMenu from "./ExportMenu";
import ImportButton from "./ImportButton";
import DiagramPicker from "./DiagramPicker";
import ThemeToggle from "./ThemeToggle";
import ShareButton from "./ShareButton";
import PresenceAvatars from "../collaboration/PresenceAvatars";

const GLASS = "bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-gray-200/60 dark:border-zinc-700/60";

export default function HamburgerMenu({ shareToken = null }) {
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
  const isMenuOpen = useUIStore((s) => s.isMenuOpen);
  const toggleMenu = useUIStore((s) => s.toggleMenu);
  const sendWs = useCollabStore((s) => s.sendWs);
  const { fitView } = useReactFlow();

  const drawerRef = useRef(null);
  const btnRef = useRef(null);
  const closeTimer = useRef(null);

  const scheduleClose = useCallback(() => {
    closeTimer.current = setTimeout(() => {
      if (isMenuOpen) toggleMenu();
    }, 300);
  }, [isMenuOpen, toggleMenu]);

  const cancelClose = useCallback(() => {
    clearTimeout(closeTimer.current);
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!isMenuOpen) return;
    const handler = (e) => {
      if (
        drawerRef.current && !drawerRef.current.contains(e.target) &&
        btnRef.current && !btnRef.current.contains(e.target)
      ) {
        toggleMenu();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isMenuOpen, toggleMenu]);

  const iconBtn = "p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors text-gray-600 dark:text-zinc-400";

  return (
    <>
      {/* Hamburger button */}
      <button
        ref={btnRef}
        onClick={toggleMenu}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        title={isMenuOpen ? "Close menu" : "Open menu"}
        className={`fixed top-4 left-4 z-50 w-9 h-9 flex items-center justify-center rounded-xl ${GLASS} shadow-lg transition-colors hover:bg-white dark:hover:bg-zinc-800`}
      >
        {isMenuOpen ? <X size={16} className="text-gray-700 dark:text-zinc-300" /> : <Menu size={16} className="text-gray-700 dark:text-zinc-300" />}
      </button>

      {/* Drawer — opens below the hamburger button */}
      <div
        ref={drawerRef}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        className={`fixed top-14 left-4 z-50 w-72 rounded-xl shadow-2xl transition-all duration-150 ${GLASS} ${
          isMenuOpen
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-center gap-2 pb-1">
            <Cpu size={16} className="text-blue-500 shrink-0" />
            <span className="font-semibold text-gray-800 dark:text-zinc-100 text-sm">ArchDiagram</span>
            <div className="ml-auto">
              <PresenceAvatars />
            </div>
          </div>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70" />

          {/* Title + save dot */}
          <div className="flex items-center gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 border-b border-transparent hover:border-gray-200 dark:hover:border-gray-600 focus:border-blue-400 focus:outline-none text-sm text-gray-700 dark:text-zinc-300 bg-transparent px-1 py-0.5 transition-colors"
              placeholder="Untitled Diagram"
            />
            {isDirty
              ? <button onClick={() => { requireAuth(save); }} title="Unsaved — click to save" className="w-2 h-2 rounded-full bg-orange-400 hover:bg-orange-500 transition-colors shrink-0" />
              : <span className="w-2 h-2 rounded-full bg-gray-300 dark:bg-zinc-600 shrink-0" title="Saved" />
            }
          </div>

          {/* Diagram picker */}
          <DiagramPicker />

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70" />

          {/* Edit controls */}
          <div className="flex items-center gap-1">
            <button onClick={undo} disabled={historyIndex <= 0} className={iconBtn} title="Undo">
              <Undo size={14} />
            </button>
            <button onClick={redo} disabled={historyIndex >= history.length - 1} className={iconBtn} title="Redo">
              <Redo size={14} />
            </button>
            <button
              onClick={() => {
                const positioned = tidyLayout();
                if (positioned.length) sendWs?.("commit_positions", { nodes: positioned.map((n) => ({ id: n.id, position: n.position })) });
                setTimeout(() => fitView({ duration: 400, padding: 0.15 }), 50);
              }}
              disabled={!nodes.length}
              className={iconBtn}
              title="Tidy layout (Ctrl+Shift+F)"
            >
              <LayoutGrid size={14} />
            </button>
            <span className="text-xs text-gray-400 dark:text-zinc-500 ml-1">Edit</span>
          </div>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70" />

          {/* Share / Import / Export */}
          <div className="flex items-center gap-1">
            <ShareButton />
            <ImportButton />
            <ExportMenu />
            <span className="text-xs text-gray-400 dark:text-zinc-500 ml-1">Share & Export</span>
          </div>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70" />

          {/* History + Theme */}
          <div className="flex items-center gap-1">
            <button
              onClick={toggleHistory}
              disabled={!diagramId}
              title="Version history (Ctrl+H)"
              className={`${iconBtn} ${isHistoryOpen ? "bg-blue-50 dark:bg-blue-950/40 text-blue-500" : ""}`}
            >
              <History size={14} />
            </button>
            <ThemeToggle />
            <span className="text-xs text-gray-400 dark:text-zinc-500 ml-1">View</span>
          </div>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70" />

          {/* User */}
          {user ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-zinc-400 flex-1 truncate">{user.username}</span>
              <button
                onClick={logout}
                title="Sign out"
                className={iconBtn}
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal(null)}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-zinc-700 text-blue-500 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <LogIn size={13} />
              Sign in
            </button>
          )}
        </div>
      </div>
    </>
  );
}
