import { useEffect } from "react";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useSearchParams, useNavigate } from "react-router-dom";
import DiagramCanvas from "../components/canvas/DiagramCanvas";
import AIChatPanel from "../components/chat/AIChatPanel";
import ComponentSidebar from "../components/sidebar/ComponentSidebar";
import HamburgerMenu from "../components/toolbar/HamburgerMenu";
import FloatingControls from "../components/canvas/FloatingControls";
import VersionHistoryPanel from "../components/toolbar/VersionHistoryPanel";
import AuthModal from "../components/auth/AuthModal";
import { useWebSocket } from "../hooks/useWebSocket";
import { useDiagramStore } from "../store/diagramStore";
import { useUIStore } from "../store/uiStore";
import { useCollabStore } from "../store/collaborationStore";
import { useDiagram } from "../hooks/useDiagram";
import { useRequireAuth } from "../hooks/useRequireAuth";


function CanvasWithWS({ shareToken }) {
  const diagramId = useDiagramStore((s) => s.diagramId);
  const setSendWs = useCollabStore((s) => s.setSendWs);
  const { send } = useWebSocket(diagramId, shareToken);
  useEffect(() => { setSendWs(send); }, [send]);
  return <DiagramCanvas />;
}

function useKeyboardShortcuts(shareToken) {
  const { save } = useDiagram(shareToken);
  const { requireAuth } = useRequireAuth();
  const undo = useDiagramStore((s) => s.undo);
  const redo = useDiagramStore((s) => s.redo);
  const selectAll = useDiagramStore((s) => s.selectAll);
  const copySelected = useDiagramStore((s) => s.copySelected);
  const cutSelected = useDiagramStore((s) => s.cutSelected);
  const pasteClipboard = useDiagramStore((s) => s.pasteClipboard);
  const tidyLayout = useDiagramStore((s) => s.tidyLayout);
  const diagramId = useDiagramStore((s) => s.diagramId);
  const toggleHistory = useUIStore((s) => s.toggleHistory);
  const openImport = useUIStore((s) => s.openImport);
  const sendWs = useCollabStore((s) => s.sendWs);
  const { fitView } = useReactFlow();
  useEffect(() => {
    const handler = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const tag = document.activeElement?.tagName;
      const isEditing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable;
      if (e.key === "s") { e.preventDefault(); requireAuth(save); }
      else if (!isEditing && e.key === "i") { e.preventDefault(); openImport(); }
      else if (!isEditing && e.key === "z") { e.preventDefault(); undo(); }
      else if (!isEditing && e.key === "y") { e.preventDefault(); redo(); }
      else if (!isEditing && e.key === "h" && diagramId) { e.preventDefault(); toggleHistory(); }
      else if (!isEditing && e.key === "a") { e.preventDefault(); selectAll(); }
      else if (!isEditing && e.key === "c") { e.preventDefault(); copySelected(); }
      else if (!isEditing && e.key === "x") { e.preventDefault(); cutSelected(); }
      else if (!isEditing && e.key === "v") { e.preventDefault(); pasteClipboard(); }
      else if (!isEditing && e.shiftKey && e.key === "F") {
        e.preventDefault();
        const positioned = tidyLayout();
        if (positioned.length) sendWs?.("commit_positions", { nodes: positioned.map((n) => ({ id: n.id, position: n.position })) });
        setTimeout(() => fitView({ duration: 400, padding: 0.15 }), 50);
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [save, requireAuth, undo, redo, selectAll, copySelected, cutSelected, pasteClipboard, tidyLayout, fitView, diagramId, toggleHistory, openImport, sendWs]);
}

function DiagramEditorInner({ shareToken, initialDiagramId }) {
  const { load } = useDiagram(shareToken);
  const diagramId = useDiagramStore((s) => s.diagramId);
  const navigate = useNavigate();

  // Load diagram from URL param on mount
  useEffect(() => {
    if (initialDiagramId && !diagramId) {
      load(initialDiagramId, shareToken);
    }
  }, [initialDiagramId]);

  // Keep URL in sync with currently open diagram
  useEffect(() => {
    if (!diagramId) return;
    const params = new URLSearchParams();
    params.set("diagram", diagramId);
    if (shareToken) params.set("share_token", shareToken);
    navigate(`/?${params.toString()}`, { replace: true });
  }, [diagramId]);

  useKeyboardShortcuts(shareToken);
  const isHistoryOpen = useUIStore((s) => s.isHistoryOpen);

  return (
    <div className="relative w-full h-full">
      <CanvasWithWS shareToken={shareToken} />
      <HamburgerMenu shareToken={shareToken} />
      <ComponentSidebar />
      <AIChatPanel />
      <FloatingControls />
      {isHistoryOpen && <VersionHistoryPanel />}
      <AuthModal />
    </div>
  );
}

export default function DiagramEditor() {
  const [searchParams] = useSearchParams();
  const shareToken = searchParams.get("share_token");
  const initialDiagramId = searchParams.get("diagram");

  return <DiagramEditorInner shareToken={shareToken} initialDiagramId={initialDiagramId} />;
}
