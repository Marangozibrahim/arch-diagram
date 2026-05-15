import client from "./client";

export const listDiagrams = (limit = 20, offset = 0) =>
  client.get("/diagrams", { params: { limit, offset } }).then((r) => r.data);

export const getDiagram = (id) =>
  client.get(`/diagrams/${id}`).then((r) => r.data);

export const createDiagram = (payload) =>
  client.post("/diagrams", payload).then((r) => r.data);

export const updateDiagram = (id, payload) =>
  client.put(`/diagrams/${id}`, payload).then((r) => r.data);

export const deleteDiagram = (id) =>
  client.delete(`/diagrams/${id}`);

export const listVersions = (id) =>
  client.get(`/diagrams/${id}/versions`).then((r) => r.data);

export const getVersion = (id, versionNum) =>
  client.get(`/diagrams/${id}/versions/${versionNum}`).then((r) => r.data);
