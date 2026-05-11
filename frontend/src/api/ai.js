import client from "./client";

export const generateDiagram = (prompt, existingDiagram = null) =>
  client.post("/ai/generate", { prompt, existing_diagram: existingDiagram }).then((r) => r.data);
