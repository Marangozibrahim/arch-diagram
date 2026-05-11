import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import DiagramCanvas from "../components/canvas/DiagramCanvas";
import AIChatPanel from "../components/chat/AIChatPanel";
import ComponentSidebar from "../components/sidebar/ComponentSidebar";
import Toolbar from "../components/toolbar/Toolbar";
import { useWebSocket } from "../hooks/useWebSocket";
import { useDiagramStore } from "../store/diagramStore";
import { useDiagram } from "../hooks/useDiagram";

function CanvasWithWS() {
  const diagramId = useDiagramStore((s) => s.diagramId);
  useWebSocket(diagramId);
  return <DiagramCanvas />;
}

function useCtrlS() {
  const { save } = useDiagram();
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save]);
}

export default function DiagramEditor() {
  useCtrlS();
  return (
    <div className="flex flex-col h-full w-full">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        <ComponentSidebar />
        <CanvasWithWS />
        <AIChatPanel />
      </div>
    </div>
  );
}
