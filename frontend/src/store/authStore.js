import { create } from "zustand";
import { getCurrentUser, loginUser, logoutUser, registerUser } from "../api/auth";
import { useDiagramStore } from "./diagramStore";

function extractError(err, fallback) {
  const detail = err.response?.data?.detail;
  if (!detail) return fallback;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(", ");
  return String(detail);
}

export const useAuthStore = create((set) => ({
  user: null,
  isLoading: false,
  isChecked: false,

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const user = await getCurrentUser();
      set({ user, isChecked: true, isLoading: false });
    } catch {
      set({ user: null, isChecked: true, isLoading: false });
    }
  },

  login: async (identifier, password) => {
    set({ isLoading: true });
    try {
      const { user } = await loginUser(identifier, password);
      set({ user, isLoading: false });
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      return { success: false, message: extractError(err, "Invalid username or password") };
    }
  },

  register: async (username, email, password) => {
    set({ isLoading: true });
    try {
      await registerUser(username, email, password);
      const { user } = await loginUser(username, password);
      set({ user, isLoading: false });
      return { success: true };
    } catch (err) {
      set({ isLoading: false });
      return { success: false, message: extractError(err, "Registration failed") };
    }
  },

  logout: async () => {
    try {
      await logoutUser();
    } catch {
      // ignore errors — clear local state regardless
    }
    useDiagramStore.getState().reset();
    set({ user: null });
  },
}));
