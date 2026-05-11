import { useCallback } from "react";
import { createDiagram, getDiagram, updateDiagram } from "../api/diagrams";
import { useDiagramStore } from "../store/diagramStore";

export function useDiagram() {
  const diagramId = useDiagramStore((s) => s.diagramId);
  const title = useDiagramStore((s) => s.title);
  const toDiagramData = useDiagramStore((s) => s.toDiagramData);
  const loadDiagram = useDiagramStore((s) => s.loadDiagram);
  const setDiagramId = useDiagramStore((s) => s.setDiagramId);
  const markSaved = useDiagramStore((s) => s.markSaved);

  const save = useCallback(async () => {
    const data = toDiagramData();
    if (diagramId) {
      await updateDiagram(diagramId, { title, data });
    } else {
      const created = await createDiagram({ title, data });
      setDiagramId(created.id);
    }
    markSaved();
  }, [diagramId, title, toDiagramData, setDiagramId, markSaved]);

  const load = useCallback(async (id) => {
    const diagram = await getDiagram(id);
    loadDiagram(diagram);
  }, [loadDiagram]);

  return { save, load };
}
