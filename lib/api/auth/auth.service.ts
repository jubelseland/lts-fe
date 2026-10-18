/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "../core/api";
import { LoginInput } from "./auth.schemas";

export const authService = {
  /**
   * Melakukan proses login
   */
  login: async (credentials: LoginInput) => {
    // Sesuai dengan format request di bruno: "login", "password", dan "active_actor"
    const body: Record<string, any> = {
      login: credentials.username,
      password: credentials.password,
    };
    if (credentials.active_actor) {
      body.active_actor = credentials.active_actor;
    }

    return fetchApi<any>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
      requireAuth: false, // Login belum punya token
    });
  },

  /**
   * Mengambil data profil user yang sedang aktif
   */
  getCurrentUser: async () => {
    return fetchApi<any>("/api/v1/auth/me", {
      method: "GET",
      requireAuth: true,
    });
  },

  /**
   * Request forgot password token
   */
  forgotPassword: async (email: string) => {
    return fetchApi<any>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
      requireAuth: false,
    });
  },

  /**
   * Submit reset password
   */
  resetPassword: async (payload: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => {
    return fetchApi<any>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: false,
    });
  },

  /**
   * Melakukan logout ke server
   */
  logout: async () => {
    return fetchApi<any>("/api/v1/auth/logout", {
      method: "POST",
      requireAuth: true,
    });
  },
};
