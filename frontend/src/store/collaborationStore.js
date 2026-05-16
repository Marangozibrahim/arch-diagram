import { create } from "zustand";

export const useCollabStore = create((set, get) => ({
  mySession: null,
  peers: {},
  sendWs: null,

  setMySession: (session) => set({ mySession: session }),

  applyPresenceUpdate: (sessions) => {
    const mySession = get().mySession;
    const peers = {};
    for (const s of sessions) {
      if (mySession && s.session_id === mySession.session_id) continue;
      peers[s.session_id] = {
        display_name: s.display_name,
        color: s.color,
        cursor: get().peers[s.session_id]?.cursor ?? null,
      };
    }
    set({ peers });
  },

  applyRemoteCursor: (session_id, x, y) =>
    set((s) => {
      const peer = s.peers[session_id];
      if (!peer) return s;
      return {
        peers: {
          ...s.peers,
          [session_id]: { ...peer, cursor: { x, y } },
        },
      };
    }),

  setSendWs: (fn) => set({ sendWs: fn }),
}));
