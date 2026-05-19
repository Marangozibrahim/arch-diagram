import { useCallback } from "react";
import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";

export function useRequireAuth() {
  const user = useAuthStore((s) => s.user);
  const isChecked = useAuthStore((s) => s.isChecked);
  const openAuthModal = useUIStore((s) => s.openAuthModal);

  const requireAuth = useCallback(
    (action) => {
      if (!isChecked) {
        setTimeout(() => requireAuth(action), 500);
        return Promise.resolve();
      }
      if (user) return action();
      openAuthModal(action);
      return Promise.resolve();
    },
    [user, isChecked, openAuthModal]
  );

  return { requireAuth };
}
