import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { generateDiagram } from "../api/ai";
import { useDiagramStore } from "../store/diagramStore";
import { useUIStore } from "../store/uiStore";
import { useCollabStore } from "../store/collaborationStore";

export function useAIGenerate() {
  const { fitView } = useReactFlow();
  const applyAIResult = useDiagramStore((s) => s.applyAIResult);
  const toDiagramData = useDiagramStore((s) => s.toDiagramData);
  const setGenerating = useUIStore((s) => s.setGenerating);
  const addChatMessage = useUIStore((s) => s.addChatMessage);
  const sendWs = useCollabStore((s) => s.sendWs);

  const generate = useCallback(
    async (prompt, refineMode = false) => {
      setGenerating(true);
      addChatMessage("user", prompt);
      try {
        const existing = refineMode ? toDiagramData() : null;
        const result = await generateDiagram(prompt, existing);
        applyAIResult(result);
        sendWs?.("replace_all", result);
        setTimeout(() => fitView({ duration: 600, padding: 0.15 }), 50);
        addChatMessage("assistant", result.architecture_summary || "Diagram generated.");
        return result;
      } catch (err) {
        const msg = err.response?.data?.detail || err.message || "Generation failed.";
        addChatMessage("assistant", `Error: ${msg}`);
        throw err;
      } finally {
        setGenerating(false);
      }
    },
    [applyAIResult, toDiagramData, fitView, setGenerating, addChatMessage, sendWs]
  );

  return { generate };
}
