import client from "./client";

export const getCurrentUser = () =>
  client.get("/auth/me").then((r) => r.data);

export const loginUser = (identifier, password) =>
  client.post("/auth/login", { identifier, password }).then((r) => r.data);

export const registerUser = (username, email, password) =>
  client.post("/auth/register", { username, email, password }).then((r) => r.data);

export const logoutUser = () =>
  client.post("/auth/logout");
