import { useCallback } from "react";
import { exportDiagram } from "../api/export";
import { useDiagramStore } from "../store/diagramStore";
import { useUIStore } from "../store/uiStore";

export function useExport() {
  const diagramId = useDiagramStore((s) => s.diagramId);
  const setExportStatus = useUIStore((s) => s.setExportStatus);

  const doExport = useCallback(
    async (format) => {
      if (!diagramId) return;
      setExportStatus("loading");
      try {
        await exportDiagram(diagramId, format);
        setExportStatus("done");
      } catch {
        setExportStatus("error");
      } finally {
        setTimeout(() => setExportStatus("idle"), 2000);
      }
    },
    [diagramId, setExportStatus]
  );

  return { doExport };
}
