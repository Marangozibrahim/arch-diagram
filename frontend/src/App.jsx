import { ReactFlowProvider } from "@xyflow/react";
import { Route, Routes } from "react-router-dom";
import DiagramEditor from "./pages/DiagramEditor";
import ExportRender from "./pages/ExportRender";

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ReactFlowProvider>
            <DiagramEditor />
          </ReactFlowProvider>
        }
      />
      <Route
        path="/export-render/:diagramId"
        element={
          <ReactFlowProvider>
            <ExportRender />
          </ReactFlowProvider>
        }
      />
    </Routes>
  );
}
