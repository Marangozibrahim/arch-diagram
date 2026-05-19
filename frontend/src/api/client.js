import axios from "axios";
import { useUIStore } from "../store/uiStore";

const client = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes("/auth/me")
    ) {
      useUIStore.getState().openAuthModal(null);
    }
    return Promise.reject(error);
  }
);

export default client;
