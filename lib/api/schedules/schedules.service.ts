/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";
import { guardedFetch } from "@/lib/subscription/guard";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";
import { type GetSchedulesParams } from "./schedules.schemas";

function getApiPrefix() {
  const user = usePwaUserStore.getState().user;
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "admin" || user?.role === "employee"));

  return isEmployee ? "/api/v1/pwa/employee" : "/api/v1/pwa/coach";
}

function getSessionActor() {
  return getApiPrefix().includes("/employee") ? "employee" : "coach";
}

function sessionEndpoint(sessionId: string | number, suffix = "") {
  const prefix = getApiPrefix();
  return `${prefix}/sessions/${sessionId}${suffix}`;
}

export const schedulesService = {
  /**
   * Mengambil daftar sesi / jadwal dari server (/api/v1/pwa/coach/sessions).
   * Contract resmi: GET /api/v1/pwa/coach/sessions
   * Header: X-Active-Actor: coach
   */
  getCoachSessions: async (params?: GetSchedulesParams | Record<string, any>) => {
    const search = new URLSearchParams();
    if (params?.age_class_id) search.append("age_class_id", String(params.age_class_id));
    if (params?.squad_id) search.append("squad_id", String(params.squad_id));

    // Sertakan parameter tambahan jika ada
    Object.entries(params || {}).forEach(([k, v]) => {
      if (k !== "age_class_id" && k !== "squad_id" && v !== undefined && v !== null && v !== "") {
        search.append(k, String(v));
      }
    });

    const query = search.toString() ? `?${search.toString()}` : "";
    const apiPrefix = getApiPrefix();
    const actor = getSessionActor();

    try {
      return await fetchApi<any>(`${apiPrefix}/sessions${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      if (actor === "employee" && (err?.status === 403 || err?.status === 404)) {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filters${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          return [];
        }
      }
      if (actor === "coach" && (err?.status === 403 || err?.status === 404)) {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          return [];
        }
      }
      return [];
    }
  },

  /**
   * Mengambil detail sesi latihan (/api/v1/pwa/coach/sessions/:sessionId).
   */
  getSessionDetail: async (sessionId: string) => {
    try {
      return await fetchApi<any>(sessionEndpoint(sessionId), {
        method: "GET",
        headers: { "X-Active-Actor": getSessionActor() },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status === 404 || err?.status === 403) {
        const altEndpoint = getSessionActor() === "employee" 
          ? `/api/v1/pwa/coach/sessions/${sessionId}`
          : `/api/v1/pwa/employee/sessions/${sessionId}`;
        const altActor = getSessionActor() === "employee" ? "coach" : "employee";
        try {
          return await fetchApi<any>(altEndpoint, {
            method: "GET",
            headers: { "X-Active-Actor": altActor },
            requireAuth: true,
          });
        } catch {
          return null;
        }
      }
      return null;
    }
  },

  /**
   * Membuka absensi sesi latihan dan mengaktifkan presensi siswa
   * POST {{baseUrl}}/api/v1/pwa/employee/sessions/{{sessionId}}/attendance/open
   */
  openAttendance: async (sessionId: string) => {
    return await schedulesService.openSession(sessionId);
  },

  openSession: async (sessionId: string) => {
    return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/open"), {
      method: "POST",
      headers: { "X-Active-Actor": getSessionActor() },
      requireAuth: true,
    });
  },

  /**
   * Menutup sesi presensi siswa (/api/v1/pwa/coach/sessions/:sessionId/attendance/close).
   */
  closeAttendance: async (sessionId: string) => {
    return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/close"), {
      method: "POST",
      headers: { "X-Active-Actor": getSessionActor() },
      requireAuth: true,
    });
  },

  /**
   * Menyelesaikan sesi latihan secara penuh
   * POST {{baseUrl}}/api/v1/pwa/employee/sessions/{{sessionId}}/complete
   */
  completeSession: async (sessionId: string) => {
    return await fetchApi<any>(sessionEndpoint(sessionId, "/complete"), {
      method: "POST",
      headers: { "X-Active-Actor": getSessionActor() },
      requireAuth: true,
    });
  },

  /**
   * Membatalkan sesi latihan
   * POST {{baseUrl}}/api/v1/pwa/employee/sessions/{{sessionId}}/cancel
   */
  cancelSession: async (sessionId: string | number, reason?: string) => {
    const text = typeof reason === "string" && reason.trim() ? reason.trim() : "Sesi latihan dibatalkan";
    const body = JSON.stringify({ reason: text });
    return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/cancel`, {
      method: "POST",
      headers: { "X-Active-Actor": "employee" },
      body,
      requireAuth: true,
    });
  },

  /**
   * Mengatur ulang (reschedule) waktu sesi latihan
   * PATCH/POST {{baseUrl}}/api/v1/pwa/employee/sessions/{{sessionId}}/reschedule
   */
  rescheduleSession: async (
    sessionId: string | number,
    payload: { session_date?: string; date?: string; start_time: string; end_time: string; reason?: string }
  ) => {
    const sessionDate = payload.session_date || payload.date || "";
    const cleanTime = (t: string) => (t || "").replace(/[^0-9:]/g, "").trim().slice(0, 5);
    const body = JSON.stringify({
      session_date: sessionDate,
      start_time: cleanTime(payload.start_time),
      end_time: cleanTime(payload.end_time),
    });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/reschedule`, {
        method: "PATCH",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status === 405) {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/reschedule`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      }
      throw err;
    }
  },

  /**
   * Menyelesaikan dan menutup sesi latihan (alias kompatibilitas mundur)
   */
  closeSession: async (sessionId: string) => {
    try {
      return await schedulesService.completeSession(sessionId);
    } catch {
      return await schedulesService.closeAttendance(sessionId);
    }
  },

  /**
   * Mengambil gambar & payload QR presensi siswa serta kode sesi absensi dari backend.
   * GET {{baseUrl}}/api/v1/pwa/employee/sessions/:sessionId/attendance/qr
   */
  getAttendanceQr: async (sessionId: string | number) => {
    return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/qr"), {
      method: "GET",
      headers: { "X-Active-Actor": getSessionActor() },
      requireAuth: true,
    });
  },

  /**
   * Mengunduh gambar QR code presensi sesi latihan dari backend.
   * GET {{baseUrl}}/api/v1/pwa/employee/sessions/:sessionId/attendance/qr/download
   */
  downloadAttendanceQr: async (
    sessionId: string | number
  ): Promise<Blob | { url?: string; download_url?: string; qr_image?: string } | null> => {
    const baseUrl = getApiBaseUrl();
    const token = tokenStore.get();
    const actor = getSessionActor();
    const prefix = getApiPrefix();
    const primaryUrl = `${baseUrl}${prefix}/sessions/${sessionId}/attendance/qr/download`;

    const headers: Record<string, string> = {
      "X-Active-Actor": actor,
      Accept: "image/*, application/json, application/octet-stream, */*",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await guardedFetch(primaryUrl, {
      method: "GET",
      headers,
    });

    if (!response.ok) {
      let errMsg = `Gagal mengunduh QR Code (HTTP ${response.status})`;
      try {
        const errJson = await response.json();
        errMsg = errJson.message || errMsg;
      } catch {
        // ignore
      }
      throw new Error(errMsg);
    }

    const contentType = response.headers.get("Content-Type") || "";
    if (contentType.includes("application/json")) {
      return await response.json();
    }

    return await response.blob();
  },

  /**
   * Generate QR token untuk sesi latihan (alias kompatibilitas mundur)
   */
  generateQr: async (sessionId: string) => {
    return schedulesService.getAttendanceQr(sessionId);
  },

  /**
   * Alias kompatibilitas mundur untuk getCoachSessions.
   */
  getSchedules: async (params?: GetSchedulesParams | Record<string, any>) => {
    return schedulesService.getCoachSessions(params);
  },
};
