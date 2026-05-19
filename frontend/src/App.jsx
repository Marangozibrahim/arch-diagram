import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { Route, Routes } from "react-router-dom";
import DiagramEditor from "./pages/DiagramEditor";
import ExportRender from "./pages/ExportRender";
import JoinPage from "./pages/JoinPage";
import { useTheme } from "./hooks/useTheme";
import { useAuthStore } from "./store/authStore";

function ThemeProvider({ children }) {
  useTheme();
  return children;
}

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <ThemeProvider>
      <Routes>
        <Route path="/join/:token" element={<JoinPage />} />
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
