import { saveAs } from "file-saver";
import client from "./client";

export const exportDiagram = async (diagramId, format) => {
  const response = await client.post(
    "/export",
    { diagram_id: diagramId, format },
    { responseType: "blob" }
  );
  const contentDisposition = response.headers["content-disposition"] || "";
  const match = contentDisposition.match(/filename="(.+)"/);
  const filename = match ? match[1] : `diagram.${format}`;
  saveAs(response.data, filename);
};
