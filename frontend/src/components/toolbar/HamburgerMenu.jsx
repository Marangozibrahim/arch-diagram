import { useEffect, useRef, useCallback, useState } from "react";
import {
  Menu, X, FolderOpen, Plus, History, Share2, Check,
  Upload, Download, Sun, Moon, LogOut, LogIn, Trash2, ChevronRight,
  FileJson, Image, FileCode, LayoutGrid,
} from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { useDiagram } from "../../hooks/useDiagram";
import { useDiagramStore } from "../../store/diagramStore";
import { useUIStore } from "../../store/uiStore";
import { useAuthStore } from "../../store/authStore";
import { useCollabStore } from "../../store/collaborationStore";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import { useExport } from "../../hooks/useExport";
import { listDiagrams, deleteDiagram, createShareLink } from "../../api/diagrams";
import ImportModal from "./ImportModal";
import PresenceAvatars from "../collaboration/PresenceAvatars";
import LoadingSpinner from "../shared/LoadingSpinner";

const GLASS =
  "bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-gray-200/60 dark:border-zinc-700/60";

const ROW =
  "w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors rounded-lg";

const ICON = "shrink-0 text-gray-500 dark:text-zinc-400";

// ─── Flyout wrapper — opens to the right on hover ───────────────────────────
function FlyoutRow({ trigger, children, disabled = false, flyoutClass = "min-w-[200px]" }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  const enter = () => { clearTimeout(timer.current); if (!disabled) setOpen(true); };
  const leave = () => { timer.current = setTimeout(() => setOpen(false), 150); };

  return (
    <div className="relative" onMouseEnter={enter} onMouseLeave={leave}>
      {/* trigger row — highlight when flyout open */}
      <div className={open ? "rounded-lg bg-gray-100 dark:bg-zinc-800" : ""}>
        {trigger(open)}
      </div>
      {/* flyout */}
      {open && (
        <div
          className={`absolute left-full top-0 ml-1 z-50 rounded-xl shadow-2xl ${GLASS} ${flyoutClass}`}
          onMouseEnter={enter}
          onMouseLeave={leave}
        >
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Open Diagrams sub-panel ────────────────────────────────────────────────
function DiagramsPanel({ diagrams, setDiagrams, onClose }) {
  const [deletingId, setDeletingId] = useState(null);
  const { load } = useDiagram();
  const reset = useDiagramStore((s) => s.reset);
  const currentId = useDiagramStore((s) => s.diagramId);
  const closeMenu = useUIStore((s) => s.closeMenu);

  const handleNew = () => { reset(); onClose(); closeMenu(); };
  const handleLoad = (id) => {
    if (id !== currentId) load(id);
    onClose();
    closeMenu();
  };
  const handleDeleteConfirm = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteDiagram(id);
      if (id === currentId) reset();
      setDiagrams((p) => p.filter((d) => d.id !== id));
    } catch {}
    setDeletingId(null);
    onClose();
    closeMenu();
  };

  return (
    <div className="py-1">
      <button onClick={handleNew} className={ROW}>
        <Plus size={14} className="text-blue-500 shrink-0" />
        <span>New diagram</span>
      </button>

      {diagrams.length > 0 && (
        <div className="my-1 border-t border-gray-200 dark:border-zinc-700" />
      )}

      {diagrams.length === 0 ? (
        <p className="px-3 py-2 text-xs text-gray-400 dark:text-zinc-500">No saved diagrams</p>
      ) : (
        diagrams.map((d) => (
          <div
            key={d.id}
            className={`flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 group transition-colors ${
              d.id === currentId ? "bg-blue-50 dark:bg-blue-950/30" : ""
            }`}
          >
            {deletingId === d.id ? (
              <div className="flex items-center gap-2 w-full">
                <span className="text-xs text-red-500 flex-1">Delete "{d.title}"?</span>
                <button
                  onClick={(e) => handleDeleteConfirm(e, d.id)}
                  className="text-xs px-2 py-0.5 rounded bg-red-500 text-white hover:bg-red-600"
                >
                  Delete
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeletingId(null); }}
                  className="text-xs px-2 py-0.5 rounded border border-gray-300 dark:border-zinc-600 text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-600"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleLoad(d.id)}
                  className="flex-1 text-left text-sm truncate text-gray-700 dark:text-zinc-300"
                >
                  {d.title}
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeletingId(d.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-gray-400 hover:text-red-500 transition-all shrink-0"
                  title="Delete"
                >
                  <Trash2 size={12} />
                </button>
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ─── Export sub-panel ───────────────────────────────────────────────────────
function ExportPanel({ onClose }) {
  const { doExport } = useExport();
  const exportStatus = useUIStore((s) => s.exportStatus);
  const closeMenu = useUIStore((s) => s.closeMenu);
  const diagramId = useDiagramStore((s) => s.diagramId);

  const handle = (fmt) => { onClose(); closeMenu(); doExport(fmt); };

  const FORMATS = [
    { fmt: "json", label: "JSON", icon: FileJson },
    { fmt: "png",  label: "PNG",  icon: Image },
    { fmt: "svg",  label: "SVG",  icon: FileCode },
  ];

  return (
    <div className="py-1 flex flex-col">
      {FORMATS.map(({ fmt, label, icon: Icon }) => (
        <button
          key={fmt}
          onClick={() => handle(fmt)}
          disabled={!diagramId || exportStatus === "loading"}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors rounded-lg disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {exportStatus === "loading"
            ? <LoadingSpinner size={14} />
            : <Icon size={14} className={ICON} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function HamburgerMenu({ shareToken = null }) {
  const { save } = useDiagram(shareToken);
  const { requireAuth } = useRequireAuth();
  const { user, logout } = useAuthStore();
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const title = useDiagramStore((s) => s.title);
  const setTitle = useDiagramStore((s) => s.setTitle);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const diagramId = useDiagramStore((s) => s.diagramId);
  const diagramUserId = useDiagramStore((s) => s.userId);
  const isHistoryOpen = useUIStore((s) => s.isHistoryOpen);
  const toggleHistory = useUIStore((s) => s.toggleHistory);
  const isMenuOpen = useUIStore((s) => s.isMenuOpen);
  const toggleMenu = useUIStore((s) => s.toggleMenu);
  const isImportOpen = useUIStore((s) => s.isImportOpen);
  const openImport = useUIStore((s) => s.openImport);
  const closeImport = useUIStore((s) => s.closeImport);
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);

  const nodes = useDiagramStore((s) => s.nodes);
  const tidyLayout = useDiagramStore((s) => s.tidyLayout);
  const sendWs = useCollabStore((s) => s.sendWs);
  const { fitView } = useReactFlow();

  const handleTidy = useCallback(() => {
    const positioned = tidyLayout();
    if (positioned.length) sendWs?.("commit_positions", { nodes: positioned.map((n) => ({ id: n.id, position: n.position })) });
    setTimeout(() => fitView({ duration: 400, padding: 0.15 }), 50);
  }, [tidyLayout, sendWs, fitView]);

  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  // Share state
  const [shareLoading, setShareLoading] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const canShare = !!(diagramId && user && diagramUserId === user?.id);

  // Diagrams list — fetch once when menu opens, not on every hover
  const [diagrams, setDiagrams] = useState([]);
  useEffect(() => {
    if (isMenuOpen && user) {
      listDiagrams().then(setDiagrams).catch(() => {});
    }
  }, [isMenuOpen, user]);

  // Import modal state lives in uiStore so keyboard shortcut can open it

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

  const handleShare = async () => {
    if (!canShare) return;
    setShareLoading(true);
    try {
      const { token } = await createShareLink(diagramId);
      const url = `${window.location.origin}/join/${token}`;
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {}
    finally { setShareLoading(false); }
  };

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
        {isMenuOpen
          ? <X size={16} className="text-gray-700 dark:text-zinc-300" />
          : <Menu size={16} className="text-gray-700 dark:text-zinc-300" />}
      </button>

      {/* Dropdown */}
      <div
        ref={drawerRef}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        className={`fixed top-14 left-4 z-50 w-64 rounded-xl shadow-2xl transition-all duration-150 ${GLASS} ${
          isMenuOpen
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="p-2 space-y-0.5">

          {/* Title row */}
          <div className="flex items-center gap-2 px-3 py-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 min-w-0 border-b border-transparent hover:border-gray-200 dark:hover:border-gray-600 focus:border-blue-400 focus:outline-none text-sm text-gray-700 dark:text-zinc-300 bg-transparent px-0.5 py-0.5 transition-colors"
              placeholder="Untitled Diagram"
            />
            {isDirty ? (
              <button
                onClick={() => { requireAuth(save); }}
                title="Unsaved — click to save"
                className="w-2 h-2 rounded-full bg-orange-400 hover:bg-orange-500 transition-colors shrink-0"
              />
            ) : (
              <span className="w-2 h-2 rounded-full bg-gray-300 dark:bg-zinc-600 shrink-0" title="Saved" />
            )}
            <PresenceAvatars />
          </div>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70 mx-1" />

          {/* Open diagrams */}
          <FlyoutRow
            trigger={(open) => (
              <button
                className={ROW + " justify-between"}
                onClick={() => requireAuth(() => {})}
              >
                <span className="flex items-center gap-3">
                  <FolderOpen size={15} className={ICON} />
                  Open
                </span>
                <ChevronRight size={13} className={ICON} />
              </button>
            )}
          >
            <div className="p-2 max-h-72 overflow-y-auto min-w-[220px]">
              <DiagramsPanel diagrams={diagrams} setDiagrams={setDiagrams} onClose={() => {}} />
            </div>
          </FlyoutRow>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70 mx-1" />

          {/* Share */}
          {canShare && (
            <button
              onClick={handleShare}
              disabled={shareLoading}
              className={ROW + " disabled:opacity-50"}
            >
              {shareCopied
                ? <Check size={15} className="text-green-500 shrink-0" />
                : <Share2 size={15} className={ICON} />}
              <span>{shareCopied ? "Link copied!" : "Copy share link"}</span>
            </button>
          )}

          {/* Import */}
          <button className={ROW + " justify-between"} onClick={openImport}>
            <span className="flex items-center gap-3">
              <Upload size={15} className={ICON} />
              Import
            </span>
            <kbd className="text-sm text-gray-400 dark:text-zinc-500 font-mono">Ctrl+I</kbd>
          </button>

          {/* Export */}
          <FlyoutRow
            flyoutClass=""
            trigger={(open) => (
              <button className={ROW + " justify-between"} tabIndex={-1}>
                <span className="flex items-center gap-3">
                  <Download size={15} className={ICON} />
                  Export
                </span>
                <ChevronRight size={13} className={ICON} />
              </button>
            )}
          >
            <div className="p-2">
              <ExportPanel onClose={() => {}} />
            </div>
          </FlyoutRow>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70 mx-1" />

          {/* Tidy layout */}
          <button
            onClick={handleTidy}
            disabled={!nodes.length}
            className={ROW + " disabled:opacity-40 justify-between"}
          >
            <span className="flex items-center gap-3">
              <LayoutGrid size={15} className={ICON} />
              Tidy layout
            </span>
            <kbd className="text-sm text-gray-400 dark:text-zinc-500 font-mono">Ctrl+Shift+F</kbd>
          </button>

          {/* History */}
          <button
            onClick={toggleHistory}
            disabled={!diagramId}
            className={ROW + ` disabled:opacity-40 justify-between ${isHistoryOpen ? "bg-blue-50 dark:bg-blue-950/40 text-blue-500" : ""}`}
          >
            <span className="flex items-center gap-3">
              <History size={15} className={isHistoryOpen ? "text-blue-500 shrink-0" : ICON} />
              Version history
            </span>
            <kbd className="text-sm text-gray-400 dark:text-zinc-500 font-mono">Ctrl+H</kbd>
          </button>

          {/* Theme */}
          <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className={ROW}
          >
            {isDark
              ? <Sun size={15} className={ICON} />
              : <Moon size={15} className={ICON} />}
            <span>{isDark ? "Light mode" : "Dark mode"}</span>
          </button>

          <div className="h-px bg-gray-200/70 dark:bg-zinc-700/70 mx-1" />

          {/* User / auth */}
          {user ? (
            <div className="flex items-center gap-2 px-3 py-2">
              <span className="text-xs text-gray-500 dark:text-zinc-400 flex-1 truncate">{user.username}</span>
              <button
                onClick={logout}
                title="Sign out"
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-500 dark:text-zinc-400 transition-colors"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => openAuthModal(null)}
              className={ROW}
            >
              <LogIn size={15} className="text-blue-500 shrink-0" />
              <span className="text-blue-500">Sign in</span>
            </button>
          )}

        </div>
      </div>

      {isImportOpen && <ImportModal onClose={closeImport} />}
    </>
  );
}
