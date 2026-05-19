import { Navigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export default function PrivateRoute({ children }) {
  const { user, isChecked } = useAuthStore();

  if (!isChecked) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
