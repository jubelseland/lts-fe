import axios from "axios";
import { getApiBaseUrl, getBrowserApiOrigin } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";

export const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
  config.baseURL = getBrowserApiOrigin();
  const token = tokenStore.get();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url ?? "");
    const isAuthEndpoint = url.includes("/auth/login") || url.includes("/auth/logout");

    if (status === 401 && !isAuthEndpoint && typeof window !== "undefined") {
      usePwaUserStore.getState().clearSession();
      if (!window.location.pathname.includes("/auth")) {
        window.location.replace("/auth");
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
