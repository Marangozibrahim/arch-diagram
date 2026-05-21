import { create } from "zustand";

const savedTheme = localStorage.getItem("theme") || "system";

export const useUIStore = create((set) => ({
  selectedNodeId: null,
  selectedEdgeId: null,
  chatHistory: [],
  isChatOpen: false,
  isSidebarOpen: true,
  isHistoryOpen: false,
  isGenerating: false,
  exportStatus: "idle",
  theme: savedTheme,
  authModal: { isOpen: false, pendingAction: null },
  isMenuOpen: false,
  isImportOpen: false,

  setSelectedNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
  setSelectedEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  toggleHistory: () => set((s) => ({ isHistoryOpen: !s.isHistoryOpen })),
  toggleMenu: () => set((s) => ({ isMenuOpen: !s.isMenuOpen })),
  closeMenu: () => set({ isMenuOpen: false }),
  openImport: () => set({ isImportOpen: true }),
  closeImport: () => set({ isImportOpen: false }),
  setGenerating: (v) => set({ isGenerating: v }),
  setExportStatus: (v) => set({ exportStatus: v }),
  setTheme: (v) => {
    localStorage.setItem("theme", v);
    set({ theme: v });
  },

  addChatMessage: (role, content) =>
    set((s) => ({ chatHistory: [...s.chatHistory, { role, content, id: crypto.randomUUID() }] })),

  clearChat: () => set({ chatHistory: [] }),

  openAuthModal: (pendingAction = null) => set({ authModal: { isOpen: true, pendingAction } }),
  closeAuthModal: () => set({ authModal: { isOpen: false, pendingAction: null } }),
}));
