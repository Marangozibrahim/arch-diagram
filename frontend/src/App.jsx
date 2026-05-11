import { ReactFlowProvider } from "@xyflow/react";
import { Route, Routes } from "react-router-dom";
import DiagramEditor from "./pages/DiagramEditor";
import ExportRender from "./pages/ExportRender";
import { useTheme } from "./hooks/useTheme";

function ThemeProvider({ children }) {
  useTheme();
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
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
    </ThemeProvider>
  );
}
