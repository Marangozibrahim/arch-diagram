import { create } from "zustand";

export const useUIStore = create((set) => ({
  selectedNodeId: null,
  chatHistory: [],
  isChatOpen: true,
  isSidebarOpen: true,
  isGenerating: false,
  exportStatus: "idle",
  theme: "system",

  setSelectedNode: (id) => set({ selectedNodeId: id }),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setGenerating: (v) => set({ isGenerating: v }),
  setExportStatus: (v) => set({ exportStatus: v }),
  setTheme: (v) => set({ theme: v }),

  addChatMessage: (role, content) =>
    set((s) => ({ chatHistory: [...s.chatHistory, { role, content, id: crypto.randomUUID() }] })),

  clearChat: () => set({ chatHistory: [] }),
}));
