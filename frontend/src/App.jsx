import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { Route, Routes } from "react-router-dom";
import DiagramEditor from "./pages/DiagramEditor";
import ExportRender from "./pages/ExportRender";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import JoinPage from "./pages/JoinPage";
import PrivateRoute from "./components/auth/PrivateRoute";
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
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/join/:token" element={<JoinPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <ReactFlowProvider>
                <DiagramEditor />
              </ReactFlowProvider>
            </PrivateRoute>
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
