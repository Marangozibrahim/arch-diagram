import { applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import { create } from "zustand";
import { applyLayout, tidyLayout as runTidyLayout } from "../utils/layoutEngine";

const MAX_HISTORY = 50;

function toReactFlowGraph(nodes, edges, layoutHints) {
  const positioned = applyLayout(nodes, edges, layoutHints?.direction || "TB");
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
  return { rfNodes, rfEdges };
}

function snapshot(nodes, edges) {
  return { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) };
}

// history[historyIndex] = current state. Undo goes back, redo goes forward.
function pushHistory(s, nextNodes, nextEdges) {
  const base = s.history.slice(0, s.historyIndex + 1);
  base.push(snapshot(nextNodes, nextEdges));
  const trimmed = base.slice(-MAX_HISTORY);
  return { history: trimmed, historyIndex: trimmed.length - 1 };
}

export const useDiagramStore = create((set, get) => ({
  diagramId: null,
  title: "Untitled Diagram",
  version: null,
  userId: null,
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 0.8 },
  isDirty: false,
  history: [{ nodes: [], edges: [] }],
  historyIndex: 0,
  clipboard: null, // { nodes, edges }

  reset: () => set({
    diagramId: null, title: "Untitled Diagram", version: null, userId: null,
    nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 0.8 },
    isDirty: false, history: [{ nodes: [], edges: [] }], historyIndex: 0, clipboard: null,
  }),

  setDiagramId: (id) => set({ diagramId: id }),
  setVersion: (v) => set({ version: v }),
  setTitle: (title) => set({ title, isDirty: true }),
  setViewport: (viewport) => set({ viewport }),

  onNodesChange: (changes) =>
    set((s) => {
      const dirty = changes.some((c) => c.type !== "dimensions" && c.type !== "select");
      return { nodes: applyNodeChanges(changes, s.nodes), ...(dirty && { isDirty: true }) };
    }),

  onEdgesChange: (changes) =>
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges), isDirty: true })),

  onConnect: (connection, edgeId = crypto.randomUUID()) =>
    set((s) => {
      const newEdge = {
        ...connection,
        id: edgeId,
        type: "syncEdge",
        data: { edge_type: "sync", label: "", description: "", properties: {} },
      };
      const nextEdges = [...s.edges, newEdge];
      return { ...pushHistory(s, s.nodes, nextEdges), edges: nextEdges, isDirty: true };
    }),

  commitNodePositions: () =>
    set((s) => ({ ...pushHistory(s, s.nodes, s.edges) })),

  applyAIResult: (generateResponse) => {
    const { nodes, edges, layout_hints } = generateResponse;
    const { rfNodes, rfEdges } = toReactFlowGraph(nodes, edges, layout_hints);
    set((s) => ({
      ...pushHistory(s, rfNodes, rfEdges),
      nodes: rfNodes,
      edges: rfEdges,
      isDirty: true,
    }));
    return rfNodes;
  },

  updateNode: (id, patch) =>
    set((s) => {
      const nextNodes = s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n));
      return { ...pushHistory(s, nextNodes, s.edges), nodes: nextNodes, isDirty: true };
    }),

  addNode: (node) =>
    set((s) => {
      const nextNodes = [...s.nodes, node];
      return { ...pushHistory(s, nextNodes, s.edges), nodes: nextNodes, isDirty: true };
    }),

  deleteNode: (id) =>
    set((s) => {
      const nextNodes = s.nodes.filter((n) => n.id !== id);
      const nextEdges = s.edges.filter((e) => e.source !== id && e.target !== id);
      return { ...pushHistory(s, nextNodes, nextEdges), nodes: nextNodes, edges: nextEdges, isDirty: true };
    }),

  deleteNodes: (ids) =>
    set((s) => {
      const idSet = new Set(ids);
      const nextNodes = s.nodes.filter((n) => !idSet.has(n.id));
      const nextEdges = s.edges.filter((e) => !idSet.has(e.source) && !idSet.has(e.target));
      return { ...pushHistory(s, nextNodes, nextEdges), nodes: nextNodes, edges: nextEdges, isDirty: true };
    }),

  deleteEdge: (id) =>
    set((s) => {
      const nextEdges = s.edges.filter((e) => e.id !== id);
      return { ...pushHistory(s, s.nodes, nextEdges), edges: nextEdges, isDirty: true };
    }),

  deleteEdges: (ids) =>
    set((s) => {
      const idSet = new Set(ids);
      const nextEdges = s.edges.filter((e) => !idSet.has(e.id));
      return { ...pushHistory(s, s.nodes, nextEdges), edges: nextEdges, isDirty: true };
    }),

  loadDiagram: (diagram) => {
    const { id, title, data, version = null, user_id = null } = diagram;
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
    set({ diagramId: id, title, version, userId: user_id, nodes: rfNodes, edges: rfEdges, viewport: viewport || { x: 0, y: 0, zoom: 1 }, isDirty: false, history: [{ nodes: rfNodes, edges: rfEdges }], historyIndex: 0 });
  },

  toDiagramData: () => {
    const { nodes, edges, viewport } = get();
    return {
      nodes: nodes.map((n) => ({ ...n.data, position: n.position })),
      edges: edges.map((e) => ({
        ...e.data,
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
      })),
      viewport,
    };
  },

  updateEdge: (id, patch) =>
    set((s) => {
      const { data: dataPatch, ...rfPatch } = patch;
      // label lives at RF level AND inside data (backend reads data.label)
      const mergedData = { ...dataPatch };
      if ("label" in rfPatch) mergedData.label = rfPatch.label;
      const nextEdges = s.edges.map((e) =>
        e.id === id
          ? { ...e, ...rfPatch, data: { ...e.data, ...mergedData } }
          : e
      );
      return { ...pushHistory(s, s.nodes, nextEdges), edges: nextEdges, isDirty: true };
    }),

  selectAll: () =>
    set((s) => ({ nodes: s.nodes.map((n) => ({ ...n, selected: true })) })),

  copySelected: () =>
    set((s) => {
      const selectedNodes = s.nodes.filter((n) => n.selected);
      if (!selectedNodes.length) return s;
      const selectedIds = new Set(selectedNodes.map((n) => n.id));
      const internalEdges = s.edges.filter(
        (e) => selectedIds.has(e.source) && selectedIds.has(e.target)
      );
      return { clipboard: snapshot(selectedNodes, internalEdges) };
    }),

  cutSelected: () =>
    set((s) => {
      const selectedNodes = s.nodes.filter((n) => n.selected);
      if (!selectedNodes.length) return s;
      const selectedIds = new Set(selectedNodes.map((n) => n.id));
      const internalEdges = s.edges.filter(
        (e) => selectedIds.has(e.source) && selectedIds.has(e.target)
      );
      const nextNodes = s.nodes.filter((n) => !n.selected);
      const nextEdges = s.edges.filter(
        (e) => !selectedIds.has(e.source) && !selectedIds.has(e.target)
      );
      return {
        clipboard: snapshot(selectedNodes, internalEdges),
        ...pushHistory(s, nextNodes, nextEdges),
        nodes: nextNodes,
        edges: nextEdges,
        isDirty: true,
      };
    }),

  pasteClipboard: () =>
    set((s) => {
      if (!s.clipboard || !s.clipboard.nodes.length) return s;
      const OFFSET = 20;

      // Bounding box of clipboard nodes
      const xs = s.clipboard.nodes.map((n) => n.position.x);
      const ys = s.clipboard.nodes.map((n) => n.position.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const clipCx = (minX + maxX) / 2;
      const clipCy = (minY + maxY) / 2;

      // Visible flow-space center from stored viewport
      const { x: vpX, y: vpY, zoom } = s.viewport;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const viewCx = (-vpX + w / 2) / zoom;
      const viewCy = (-vpY + h / 2) / zoom;

      // Visible flow-space bounds
      const visW = w / zoom;
      const visH = h / zoom;
      const visLeft = (-vpX) / zoom;
      const visRight = visLeft + visW;
      const visTop = (-vpY) / zoom;
      const visBottom = visTop + visH;

      // Check if clipboard center is outside visible area
      const outOfView =
        clipCx < visLeft || clipCx > visRight || clipCy < visTop || clipCy > visBottom;

      // If out of view, shift so clipboard center lands at view center; else apply offset
      const dx = outOfView ? viewCx - clipCx : OFFSET;
      const dy = outOfView ? viewCy - clipCy : OFFSET;

      const idMap = new Map();
      const newNodes = s.clipboard.nodes.map((n) => {
        const newId = crypto.randomUUID();
        idMap.set(n.id, newId);
        return {
          ...n,
          id: newId,
          position: { x: n.position.x + dx, y: n.position.y + dy },
          selected: true,
          data: { ...n.data, id: newId },
        };
      });
      const newEdges = s.clipboard.edges.map((e) => ({
        ...e,
        id: crypto.randomUUID(),
        source: idMap.get(e.source),
        target: idMap.get(e.target),
        selected: false,
        data: { ...e.data },
      }));
      // deselect existing, add new
      const nextNodes = [
        ...s.nodes.map((n) => ({ ...n, selected: false })),
        ...newNodes,
      ];
      const nextEdges = [...s.edges, ...newEdges];
      return {
        ...pushHistory(s, nextNodes, nextEdges),
        nodes: nextNodes,
        edges: nextEdges,
        isDirty: true,
      };
    }),

  tidyLayout: () => {
    let result = [];
    set((s) => {
      if (!s.nodes.length) return s;
      const positioned = runTidyLayout(s.nodes, s.edges);
      result = positioned;
      return { ...pushHistory(s, positioned, s.edges), nodes: positioned, isDirty: true };
    });
    return result;
  },

  // Remote-apply actions: no history push, no isDirty — prevent WS loop
  applyRemoteUpdateNode: (id, patch) =>
    set((s) => ({
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
    })),

  applyRemoteAddNode: (node) =>
    set((s) => ({ nodes: [...s.nodes, node] })),

  applyRemoteDeleteNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
    })),

  applyRemoteAddEdge: (edge) =>
    set((s) => ({ edges: [...s.edges, edge] })),

  applyRemoteUpdateEdge: (id, patch) =>
    set((s) => {
      const { data: dataPatch, ...rfPatch } = patch;
      return {
        edges: s.edges.map((e) =>
          e.id === id
            ? { ...e, ...rfPatch, data: { ...e.data, ...(dataPatch || {}) } }
            : e
        ),
      };
    }),

  applyRemoteDeleteEdge: (id) =>
    set((s) => ({ edges: s.edges.filter((e) => e.id !== id) })),

  applyRemoteCommitPositions: (nodes) =>
    set((s) => ({
      nodes: s.nodes.map((n) => {
        const remote = nodes.find((rn) => rn.id === n.id);
        return remote ? { ...n, position: remote.position } : n;
      }),
    })),

  applyRemoteReplaceAll: (generateResponse) => {
    const { nodes, edges, layout_hints } = generateResponse;
    const { rfNodes, rfEdges } = toReactFlowGraph(nodes, edges, layout_hints);
    set({ nodes: rfNodes, edges: rfEdges });
  },

  markDirty: () => set({ isDirty: true }),
  markSaved: () => set({ isDirty: false }),

  undo: () =>
    set((s) => {
      if (s.historyIndex <= 0) return s;
      const idx = s.historyIndex - 1;
      const snap = s.history[idx];
      return { ...snap, historyIndex: idx, isDirty: true };
    }),

  redo: () =>
    set((s) => {
      if (s.historyIndex >= s.history.length - 1) return s;
      const idx = s.historyIndex + 1;
      const snap = s.history[idx];
      return { ...snap, historyIndex: idx, isDirty: true };
    }),
}));
