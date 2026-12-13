import { clearSession, getToken } from "./authServices";
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && !config.headers.Authorization && !["/auth/login", "/auth/register"].includes(config.url || "")) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    const token = getToken();
    if (token && error.config?.headers.Authorization === `Bearer ${token}`) clearSession(token);
  }
  return Promise.reject(error);
});
