import { applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import { create } from "zustand";
import { applyLayout } from "../utils/layoutEngine";

const MAX_HISTORY = 50;

function snapshot(nodes, edges) {
  return { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) };
}

function pushHistory(s) {
  const h = s.history.slice(0, s.historyIndex + 1);
  h.push(snapshot(s.nodes, s.edges));
  return { history: h.slice(-MAX_HISTORY), historyIndex: Math.min(h.length - 1, MAX_HISTORY - 1) };
}

export const useDiagramStore = create((set, get) => ({
  diagramId: null,
  title: "Untitled Diagram",
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  isDirty: false,
  history: [],
  historyIndex: -1,

  setDiagramId: (id) => set({ diagramId: id }),
  setTitle: (title) => set({ title, isDirty: true }),
  setViewport: (viewport) => set({ viewport }),

  onNodesChange: (changes) =>
    set((s) => ({ nodes: applyNodeChanges(changes, s.nodes), isDirty: true })),

  onEdgesChange: (changes) =>
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges), isDirty: true })),

  onConnect: (connection) =>
    set((s) => {
      const newEdge = {
        ...connection,
        id: crypto.randomUUID(),
        type: "syncEdge",
        data: { edge_type: "sync", label: "", description: "", properties: {} },
      };
      return { ...pushHistory(s), edges: [...s.edges, newEdge], isDirty: true };
    }),

  applyAIResult: (generateResponse) => {
    const { nodes, edges, layout_hints } = generateResponse;
    const positioned = applyLayout(nodes, edges, layout_hints?.direction || "LR");
    const rfNodes = positioned.map((n) => ({
      id: n.id,
      type: `${n.type}Node`,
      position: n.position,
      data: { ...n },
    }));
    const rfEdges = edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.edge_type === "async" ? "asyncEdge" : "syncEdge",
      animated: e.edge_type === "async",
      label: e.label,
      data: { ...e },
    }));
    set((s) => ({
      ...pushHistory(s),
      nodes: rfNodes,
      edges: rfEdges,
      isDirty: true,
    }));
    return rfNodes;
  },

  updateNode: (id, patch) =>
    set((s) => ({
      ...pushHistory(s),
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
      isDirty: true,
    })),

  addNode: (node) =>
    set((s) => ({ ...pushHistory(s), nodes: [...s.nodes, node], isDirty: true })),

  deleteNode: (id) =>
    set((s) => ({
      ...pushHistory(s),
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      isDirty: true,
    })),

  loadDiagram: (diagram) => {
    const { id, title, data } = diagram;
    const { nodes: rawNodes = [], edges: rawEdges = [], viewport } = data;
    const rfNodes = rawNodes.map((n) => ({
      id: n.id,
      type: `${n.type}Node`,
      position: n.position,
      data: { ...n },
    }));
    const rfEdges = rawEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.edge_type === "async" ? "asyncEdge" : "syncEdge",
      animated: e.edge_type === "async",
      label: e.label,
      data: { ...e },
    }));
    set({ diagramId: id, title, nodes: rfNodes, edges: rfEdges, viewport: viewport || { x: 0, y: 0, zoom: 1 }, isDirty: false, history: [], historyIndex: -1 });
  },

  toDiagramData: () => {
    const { nodes, edges, viewport } = get();
    return {
      nodes: nodes.map((n) => n.data),
      edges: edges.map((e) => e.data),
      viewport,
    };
  },

  markSaved: () => set({ isDirty: false }),

  undo: () =>
    set((s) => {
      if (s.historyIndex < 0) return s;
      const snap = s.history[s.historyIndex];
      return { ...snap, historyIndex: s.historyIndex - 1, isDirty: true };
    }),

  redo: () =>
    set((s) => {
      if (s.historyIndex >= s.history.length - 1) return s;
      const snap = s.history[s.historyIndex + 1];
      return { ...snap, historyIndex: s.historyIndex + 1, isDirty: true };
    }),
}));
