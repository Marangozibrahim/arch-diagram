import { useCallback, useRef } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDiagramStore } from "../store/diagramStore";

const VALID_TYPES = new Set([
  "service", "database", "cache", "queue", "gateway", "load_balancer",
  "cdn", "client", "storage", "function", "external", "auth", "monitoring",
]);
const VALID_EDGE_TYPES = new Set(["sync", "async", "data_flow", "dependency"]);

function validate(data) {
  if (!data || typeof data !== "object") throw new Error("Invalid JSON: expected object");
  if (!Array.isArray(data.nodes) || data.nodes.length === 0)
    throw new Error("JSON must have a non-empty 'nodes' array");
  if (!Array.isArray(data.edges)) throw new Error("JSON must have an 'edges' array");

  const ids = new Set();
  for (const n of data.nodes) {
    if (!n.id) throw new Error(`Node missing 'id'`);
    if (ids.has(n.id)) throw new Error(`Duplicate node id: ${n.id}`);
    ids.add(n.id);
    if (!VALID_TYPES.has(n.type)) throw new Error(`Unknown node type: '${n.type}'`);
    if (!n.label) throw new Error(`Node '${n.id}' missing 'label'`);
  }
  for (const e of data.edges) {
    if (!ids.has(e.source)) throw new Error(`Edge source '${e.source}' not found`);
    if (!ids.has(e.target)) throw new Error(`Edge target '${e.target}' not found`);
    if (e.edge_type && !VALID_EDGE_TYPES.has(e.edge_type))
      throw new Error(`Unknown edge_type: '${e.edge_type}'`);
  }
}

function isAppExport(data) {
  return data.viewport && data.nodes?.every((n) => n.position?.x !== undefined);
}

export function useImport() {
  const { fitView } = useReactFlow();
  const applyAIResult = useDiagramStore((s) => s.applyAIResult);
  const loadDiagram = useDiagramStore((s) => s.loadDiagram);
  const markDirty = useDiagramStore((s) => s.markDirty);
  const fileRef = useRef(null);

  const applyData = useCallback(
    (data) => {
      if (isAppExport(data)) {
        loadDiagram({ id: null, title: data.meta?.prompt || "Imported Diagram", data });
        markDirty();
      } else {
        applyAIResult({
          nodes: data.nodes,
          edges: data.edges,
          layout_hints: data.meta?.layout
            ? { direction: data.meta.layout.includes("TB") ? "TB" : "LR" }
            : data.layout_hints,
        });
      }
      setTimeout(() => fitView({ duration: 600, padding: 0.15 }), 50);
    },
    [applyAIResult, loadDiagram, markDirty, fitView]
  );

  // Returns { error } on failure, {} on success
  const handleJSON = useCallback(
    (text) => {
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return { error: "Invalid JSON — could not parse." };
      }
      try {
        validate(data);
      } catch (err) {
        return { error: err.message };
      }
      applyData(data);
      return {};
    },
    [applyData]
  );

  // Returns { error } on failure, {} on success
  const handleFile = useCallback(
    (file) => {
      if (!file) return {};
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          resolve(handleJSON(e.target.result));
        };
        reader.readAsText(file);
      });
    },
    [handleJSON]
  );

  const openPicker = useCallback(() => fileRef.current?.click(), []);

  return { fileRef, openPicker, handleFile, handleJSON };
}
