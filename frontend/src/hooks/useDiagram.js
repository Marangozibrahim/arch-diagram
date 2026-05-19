import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { createDiagram, getDiagram, updateDiagram } from "../api/diagrams";
import { useDiagramStore } from "../store/diagramStore";

export function useDiagram(shareToken = null) {
  const diagramId = useDiagramStore((s) => s.diagramId);
  const title = useDiagramStore((s) => s.title);
  const toDiagramData = useDiagramStore((s) => s.toDiagramData);
  const loadDiagram = useDiagramStore((s) => s.loadDiagram);
  const setDiagramId = useDiagramStore((s) => s.setDiagramId);
  const setVersion = useDiagramStore((s) => s.setVersion);
  const isDirty = useDiagramStore((s) => s.isDirty);
  const markSaved = useDiagramStore((s) => s.markSaved);
  const { fitView, setViewport } = useReactFlow();

  const save = useCallback(async () => {
    if (!isDirty) return;
    const data = toDiagramData();
    if (diagramId) {
      const updated = await updateDiagram(diagramId, { title, data }, shareToken);
      setVersion(updated.version);
    } else {
      const created = await createDiagram({ title, data });
      setDiagramId(created.id);
      setVersion(created.version);
    }
    markSaved();
  }, [isDirty, diagramId, title, toDiagramData, setDiagramId, setVersion, markSaved, shareToken]);

  const load = useCallback(async (id, token = shareToken) => {
    const diagram = await getDiagram(id, token);
    loadDiagram(diagram);
    const vp = diagram.data?.viewport;
    if (vp) {
      setTimeout(() => setViewport({ x: vp.x, y: vp.y, zoom: vp.zoom }), 50);
    } else {
      setTimeout(() => fitView({ duration: 400, padding: 0.15, maxZoom: 0.9 }), 50);
    }
  }, [loadDiagram, fitView, setViewport, shareToken]);

  return { save, load };
}
