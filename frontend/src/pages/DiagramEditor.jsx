import { ReactFlowProvider } from "@xyflow/react";
import DiagramCanvas from "../components/canvas/DiagramCanvas";
import AIChatPanel from "../components/chat/AIChatPanel";
import ComponentSidebar from "../components/sidebar/ComponentSidebar";
import Toolbar from "../components/toolbar/Toolbar";
import { useWebSocket } from "../hooks/useWebSocket";
import { useDiagramStore } from "../store/diagramStore";

function CanvasWithWS() {
  const diagramId = useDiagramStore((s) => s.diagramId);
  useWebSocket(diagramId);
  return <DiagramCanvas />;
}

export default function DiagramEditor() {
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
