import client from "./client";

export const listDiagrams = (limit = 20, offset = 0) =>
  client.get("/diagrams", { params: { limit, offset } }).then((r) => r.data);

export const getDiagram = (id, shareToken = null, exportToken = null) => {
  const params = {};
  if (shareToken) params.share_token = shareToken;
  if (exportToken) params.export_token = exportToken;
  return client.get(`/diagrams/${id}`, { params }).then((r) => r.data);
};

export const createDiagram = (payload) =>
  client.post("/diagrams", payload).then((r) => r.data);

export const updateDiagram = (id, payload, shareToken = null) => {
  const params = shareToken ? { share_token: shareToken } : {};
  return client.put(`/diagrams/${id}`, payload, { params }).then((r) => r.data);
};

export const deleteDiagram = (id) =>
  client.delete(`/diagrams/${id}`);

export const listVersions = (id, shareToken = null) => {
  const params = shareToken ? { share_token: shareToken } : {};
  return client.get(`/diagrams/${id}/versions`, { params }).then((r) => r.data);
};

export const getVersion = (id, versionNum, shareToken = null) => {
  const params = shareToken ? { share_token: shareToken } : {};
  return client.get(`/diagrams/${id}/versions/${versionNum}`, { params }).then((r) => r.data);
};

export const createShareLink = (id) =>
  client.post(`/diagrams/${id}/share`).then((r) => r.data);

export const getShareLink = (id) =>
  client.get(`/diagrams/${id}/share`).then((r) => r.data);

export const revokeShareLink = (id) =>
  client.delete(`/diagrams/${id}/share`);

export const getDiagramByShareToken = (token) =>
  client.get(`/diagrams/share/${token}`).then((r) => r.data);
