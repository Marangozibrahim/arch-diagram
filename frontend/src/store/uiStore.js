import { create } from "zustand";

const savedTheme = localStorage.getItem("theme") || "system";

export const useUIStore = create((set) => ({
  selectedNodeId: null,
  chatHistory: [],
  isChatOpen: false,
  isSidebarOpen: true,
  isHistoryOpen: false,
  isGenerating: false,
  exportStatus: "idle",
  theme: savedTheme,

  setSelectedNode: (id) => set({ selectedNodeId: id }),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  toggleHistory: () => set((s) => ({ isHistoryOpen: !s.isHistoryOpen })),
  setGenerating: (v) => set({ isGenerating: v }),
  setExportStatus: (v) => set({ exportStatus: v }),
  setTheme: (v) => {
    localStorage.setItem("theme", v);
    set({ theme: v });
  },

  addChatMessage: (role, content) =>
    set((s) => ({ chatHistory: [...s.chatHistory, { role, content, id: crypto.randomUUID() }] })),

  clearChat: () => set({ chatHistory: [] }),
}));
