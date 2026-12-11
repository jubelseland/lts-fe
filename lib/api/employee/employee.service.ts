/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";
import { guardedFetch } from "@/lib/subscription/guard";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { preparePhotoFile } from "@/lib/utils/image-compression";
import { coachService } from "@/lib/api/coach/coach.service";

function isUserAdmin(): boolean {
  if (typeof window === "undefined") return false;
  const user = usePwaUserStore.getState().user;
  const roleStr = String(user?.role || "").toLowerCase().trim();
  const rolesList = (user?.roles ?? []).map((r) => String(r).toLowerCase().trim());
  const activeActor = String(user?.active_actor || "").toLowerCase().trim();

  // Akun staff / admin_staff adalah staf operasional, bukan admin approver
  const isStaffOnly = rolesList.some((r) => r === "admin_staff" || r === "staff" || r === "pegawai");
  if (isStaffOnly && !rolesList.includes("superadmin") && !rolesList.includes("super_admin")) {
    return false;
  }

  return (
    (roleStr === "admin" && !rolesList.includes("admin_staff")) ||
    roleStr === "superadmin" ||
    roleStr === "super_admin" ||
    roleStr === "super admin" ||
    roleStr === "administrator" ||
    activeActor === "admin" ||
    rolesList.some((r) => ["superadmin", "super_admin", "super admin", "administrator", "owner"].includes(r) || r === "admin")
  );
}

function getEffectiveActor(): string {
  if (typeof window === "undefined") return "employee";
  const user = usePwaUserStore.getState().user;
  const rawActor = String(user?.active_actor || "").toLowerCase();
  if (rawActor === "coach" || rawActor === "pelatih") return "coach";
  if (rawActor === "student" || rawActor === "siswa") return "student";
  if (rawActor === "employee" || rawActor === "admin" || rawActor === "superadmin") return "employee";

  const role = String(user?.role || "").toLowerCase();
  return role === "pelatih" || role === "teacher" || role === "coach" ? "coach" : "employee";
}

export interface CreateSessionPayload {
  title?: string;
  batch_id?: string | number;
  squad_id?: string | number;
  coach_id?: string | number;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  location?: string;
  field?: string;
  topic?: string;
  notes?: string;
}

export interface RescheduleSessionPayload {
  session_date: string; // YYYY-MM-DD (field wajib backend)
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  date?: string; // fallback kompatibilitas
  reason?: string;
}

export interface EmployeeLeavePayload {
  leave_type?: string;
  type?: string;
  category?: string;
  start_date: string;
  end_date: string;
  reason: string;
  attachment?: File | string | null;
}

export interface UpdateEmployeeProfilePayload {
  full_name?: string;
  phone?: string;
  address?: string;
  birth_place?: string;
  gender?: string;
  religion?: string;
  [key: string]: any;
}

export const employeeService = {
  // ==================== 00 - PROFILE ====================
  /**
   * Mengambil profil lengkap employee/staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/me
   */
  getProfile: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/employee/me", {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/api/v1/employee/me", {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Memperbarui profil employee/staf
   * PATCH {{baseUrl}}{{apiBasePath}}/pwa/employee/me
   * Allowed methods on server: GET, HEAD, PATCH
   * Payload: { full_name, phone, address, birth_place, gender, religion }
   */
  updateProfile: async (data: UpdateEmployeeProfilePayload | Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : JSON.stringify(data);

    try {
      // 1. Primary method: PATCH /api/v1/pwa/employee/me
      return await fetchApi<any>("/api/v1/pwa/employee/me", {
        method: "PATCH",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      // Jika error adalah validasi (422), unauthorized (401), forbidden (403), atau bad request (400),
      // JANGAN fallback karena route sudah valid dan server memberikan pesan error validasi spesifik!
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }

      // 2. Jika 405 Method Not Allowed pada PATCH, coba PUT
      if (err?.status === 405) {
        try {
          return await fetchApi<any>("/api/v1/pwa/employee/me", {
            method: "PUT",
            body,
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch (putErr: any) {
          if (putErr?.status && putErr.status !== 404 && putErr.status !== 405) {
            throw putErr;
          }
        }
      }

      // 3. Fallback jika 404
      try {
        return await fetchApi<any>("/api/v1/employee/me", {
          method: "PATCH",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengunggah foto profil employee/staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/me/photo
   */
  uploadPhoto: async (file: File | FormData) => {
    let body: FormData;
    if (file instanceof FormData) {
      body = file;
    } else {
      let processedFile: File = file;
      try {
        processedFile = await preparePhotoFile(file);
      } catch (err) {
        console.warn("[employeeService.uploadPhoto] Kompresi gagal, memakai file asli:", err);
      }
      body = new FormData();
      body.append("photo", processedFile, processedFile.name || "photo.jpg");
    }

    return await fetchApi<any>("/api/v1/pwa/employee/me/photo", {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  /**
   * Mengambil daftar sesi / jadwal latihan untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
   */
  getSessions: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filters${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/pwa/employee/sessions${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>(`/api/v1/employee/sessions${query}`, {
              method: "GET",
              headers: { "X-Active-Actor": "employee" },
              requireAuth: true,
            });
          } catch {
            try {
              return await fetchApi<any>(`/api/v1/pwa/coach/sessions${query}`, {
                method: "GET",
                headers: { "X-Active-Actor": "coach" },
                requireAuth: true,
              });
            } catch {
              return [];
            }
          }
        }
      }
    }
  },

  getTodaySessions: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/today`, {
      method: "GET",
      requireAuth: true,
    });
  },

  /**
   * Mengambil filter sesi latihan pegawai / staf berdasarkan kelompok usia dan regu
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/filters?age_class_id={{ageClassId}}&squad_id={{squadId}}
   */
  getFilteredSessions: async (params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  }) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      if (params.age_class_id) search.append("age_class_id", String(params.age_class_id));
      if (params.squad_id) search.append("squad_id", String(params.squad_id));
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filters${query}`, {
      method: "GET",
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  /**
   * Mengambil daftar skuad / kelas untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads
   */
  getSquads: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      const coachSquads = await fetchApi<any>(`/api/v1/pwa/coach/squads${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
      if (coachSquads && (Array.isArray(coachSquads) ? coachSquads.length > 0 : Boolean(coachSquads.data))) {
        return coachSquads;
      }
    } catch {
      // Fallback ke filters
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filters${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch {
      return [];
    }
  },

  /**
   * Mengambil detail satu skuad untuk pegawai/pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/squads/:id
   */
  getSquadDetail: async (squadId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/squads/${squadId}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return null;
      }
    }
  },

  /**
   * Mengambil daftar siswa dalam skuad untuk pegawai/pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/squads/:id/students
   */
  getSquadStudents: async (squadId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/squads/${squadId}/students`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}/students`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return [];
      }
    }
  },

  /**
   * Mengambil ringkasan kehadiran skuad untuk pegawai/staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id/attendance/summary
   */
  getSquadAttendanceSummary: async (squadId: string | number, date?: string) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}/attendance/summary${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>(`/pwa/employee/squads/${squadId}/attendance/summary${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/coach/squads/${squadId}/attendance/summary${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          return null;
        }
      }
    }
  },

  getSessionDetail: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  createSession: async (payload: CreateSessionPayload) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  rescheduleSession: async (id: string | number, payload: RescheduleSessionPayload | Record<string, any>) => {
    const sessionDate = payload.session_date || payload.date || "";
    // Format waktu wajib HH:mm (misal 16:00) sesuai aturan validasi backend date_format:H:i,H:i:s
    const cleanTime = (t: string) => (t || "").replace(/[^0-9:]/g, "").trim().slice(0, 5);
    const cleanStartTime = cleanTime(payload.start_time);
    const cleanEndTime = cleanTime(payload.end_time);

    const bodyPayload = {
      session_date: sessionDate,
      start_time: cleanStartTime,
      end_time: cleanEndTime,
    };

    const body = JSON.stringify(bodyPayload);
    try {
      // 1. Primary: PATCH /api/v1/pwa/employee/sessions/:id/reschedule
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/reschedule`, {
        method: "PATCH",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }

      // 2. Jika 405 Method Not Allowed pada PATCH, coba POST
      if (err?.status === 405) {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/reschedule`, {
            method: "POST",
            headers: { "X-Active-Actor": "employee" },
            body,
            requireAuth: true,
          });
        } catch (postErr: any) {
          if (postErr?.status && postErr.status !== 404 && postErr.status !== 405) {
            throw postErr;
          }
        }
      }

      // 3. Fallback jika 404 pada /api/v1 prefix
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/reschedule`, {
          method: "PATCH",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      } catch (fbErr: any) {
        if (fbErr?.status === 405) {
          return await fetchApi<any>(`/pwa/employee/sessions/${id}/reschedule`, {
            method: "POST",
            headers: { "X-Active-Actor": "employee" },
            body,
            requireAuth: true,
          });
        }
        throw err;
      }
    }
  },

  cancelSession: async (id: string | number, reason?: string) => {
    const body = JSON.stringify({ reason: reason || "Sesi latihan dibatalkan" });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/cancel`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/cancel`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Membuka absensi sesi latihan
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/open
   */
  openAttendance: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/attendance/open`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/attendance/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  openSession: async (id: string | number) => {
    return await employeeService.openAttendance(id);
  },

  closeSession: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/close`, {
      method: "POST",
      requireAuth: true,
    });
  },

  /**
   * Mengambil gambar & payload QR presensi siswa serta kode sesi absensi
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr
   */
  getAttendanceQr: async (sessionId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    }
  },

  /**
   * Mengunduh gambar QR code presensi sesi latihan dari backend
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr/download
   */
  downloadAttendanceQr: async (
    sessionId: string | number
  ): Promise<Blob | { url?: string; download_url?: string; qr_image?: string } | null> => {
    const baseUrl = getApiBaseUrl();
    const token = tokenStore.get();
    const primaryUrl = `${baseUrl}/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr/download`;

    const headers: Record<string, string> = {
      "X-Active-Actor": "employee",
      Accept: "image/*, application/json, application/octet-stream, */*",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    let response = await guardedFetch(primaryUrl, {
      method: "GET",
      headers,
    });

    if (!response.ok && (response.status === 404 || response.status === 405)) {
      const fallbackUrl = `${baseUrl}/pwa/employee/sessions/${sessionId}/attendance/qr/download`;
      response = await guardedFetch(fallbackUrl, {
        method: "GET",
        headers,
      });
    }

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
   * Menyelesaikan sesi latihan pegawai
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/complete
   */
  completeSession: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/complete`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/complete`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/close`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  generateQr: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/generate-qr`, {
      method: "GET",
      requireAuth: true,
    });
  },

  // ==================== 02 - ATTENDANCE ====================
  /**
   * Check-in kehadiran pegawai / staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-in
   */
  checkInAttendance: async (payload: FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/check-in", {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/check-in", {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/api/v1/employee/attendance/check-in", {
            method: "POST",
            body,
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Check-out kehadiran pegawai / staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-out
   */
  checkOutAttendance: async (payload: FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/check-out", {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/check-out", {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil data presensi hari ini untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/today
   */
  getTodayAttendance: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/today", {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/today", {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/api/v1/employee/attendance/today", {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Mengambil riwayat / daftar presensi pegawai
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance
   */
  getAttendanceHistory: async (params?: Record<string, any>) => {
    let query = "";
    if (params) {
      const q = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) q.append(k, String(v));
      });
      const qs = q.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/attendance${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/attendance${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/attendance${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Mengambil ringkasan absensi pegawai
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/summary
   */
  getAttendanceSummary: async (params?: { from?: string; until?: string; period?: string } | Record<string, any>) => {
    let query = "";
    if (params) {
      const q = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") q.append(k, String(v));
      });
      const qs = q.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/attendance/summary${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/attendance/summary${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return null;
      }
    }
  },

  /**
   * Mengambil data absensi sesi latihan employee/staf
   * GET /api/v1/employee/sessions/{{sessionId}}/attendance
   */
  getAttendance: async (sessionId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await coachService.getSessionAttendance(String(sessionId));
      }
    }
  },

  /**
   * Menyimpan / memperbarui status presensi satu siswa pada sesi latihan employee
   * Menggunakan logic dan endpoint yang sama persis dengan coach.
   */
  updateStudentAttendance: async (
    sessionId: string | number,
    studentId: string | number,
    status: string | null | Record<string, any>
  ) => {
    const rawStatus =
      typeof status === "object" && status !== null
        ? status.status || status.attendance_status
        : status;

    const indonesianStatus: Record<string, string> = {
      present: "hadir",
      sick: "sakit",
      permit: "izin",
      absent: "alpa",
      hadir: "hadir",
      sakit: "sakit",
      izin: "izin",
      alpa: "alpa",
    };
    const indo = rawStatus ? indonesianStatus[String(rawStatus).toLowerCase()] || String(rawStatus) : null;
    const statuses = rawStatus ? [indo, String(rawStatus)].filter(Boolean) : [null];
    let lastError: any;

    for (const nextStatus of [...new Set(statuses)]) {
      const payload = {
        status: nextStatus,
        attendance_status: nextStatus,
        student_id: studentId,
      };
      const body = JSON.stringify(payload);

      try {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/${studentId}`, {
          method: "PATCH",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch (err: any) {
        lastError = err;
        if (err?.status === 404 || err?.status === 403) {
          try {
            return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/${studentId}`, {
              method: "PATCH",
              body,
              headers: { "X-Active-Actor": "employee" },
              requireAuth: true,
            });
          } catch (cErr: any) {
            lastError = cErr;
          }
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Gagal memperbarui status absensi siswa.");
  },

  /**
   * Menyimpan / memperbarui data absensi sesi latihan employee/staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/{{studentId}}
   */
  saveAttendance: async (sessionId: string | number, payload: any, studentId?: string | number) => {
    const targetStudentId = studentId || payload?.student_id || payload?.studentId || payload?.id;
    if (targetStudentId) {
      return await employeeService.updateStudentAttendance(sessionId, targetStudentId, payload);
    }

    const body = typeof payload === "string" ? payload : JSON.stringify(payload);
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/sessions/${sessionId}/attendance`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  syncAttendance: async (sessionId: string | number, payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/sync-attendance`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  // ==================== 03 - LEAVES (CUTI & IZIN) ====================
  /**
   * Mengambil riwayat pengajuan cuti pegawai / pelatih
   * GET {{baseUrl}}/api/v1/pwa/employee/leaves atau /api/v1/pwa/employee/leave-requests
   */
  getEmployeeLeaves: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    const actor = getEffectiveActor();
    const isCoach = actor === "coach";
    const isAdmin = isUserAdmin();

    const candidateUrls = isAdmin
      ? [
          { url: `/api/v1/pwa/employee/leave-requests${query}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leaves${query}`, actor: "employee" },
          { url: `/api/v1/pwa/coach/leaves${query}`, actor: "coach" },
        ]
      : isCoach
      ? [
          { url: `/api/v1/pwa/coach/leaves${query}`, actor: "coach" },
          { url: `/api/v1/pwa/coach/leave-requests${query}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves${query}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves${query}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests${query}`, actor: "employee" },
        ]
      : [
          { url: `/api/v1/pwa/employee/leaves${query}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests${query}`, actor: "employee" },
          { url: `/api/v1/pwa/coach/leaves${query}`, actor: "coach" },
        ];

    for (const candidate of candidateUrls) {
      try {
        const res = await fetchApi<any>(candidate.url, {
          method: "GET",
          headers: {
            "X-Active-Actor": candidate.actor,
          },
          requireAuth: true,
          silent: true,
        });
        if (res) return res;
      } catch {
        // Coba kandidat berikutnya
      }
    }

    return [];
  },

  /**
   * Mengambil detail pengajuan cuti pegawai / pelatih berdasarkan ID
   * GET {{baseUrl}}/api/v1/pwa/employee/leaves/{{id}}
   */
  getEmployeeLeaveDetail: async (id: string | number) => {
    const actor = getEffectiveActor();
    const isCoach = actor === "coach";
    const isAdmin = isUserAdmin();

    const candidateUrls = isAdmin
      ? [
          { url: `/api/v1/pwa/employee/leave-requests/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/coach/leaves/${id}`, actor: "coach" },
        ]
      : isCoach
      ? [
          { url: `/api/v1/pwa/coach/leaves/${id}`, actor: "coach" },
          { url: `/api/v1/pwa/coach/leave-requests/${id}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests/${id}`, actor: "employee" },
        ]
      : [
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/coach/leaves/${id}`, actor: "coach" },
        ];

    for (const candidate of candidateUrls) {
      try {
        const res = await fetchApi<any>(candidate.url, {
          method: "GET",
          headers: {
            "X-Active-Actor": candidate.actor,
          },
          requireAuth: true,
          silent: true,
        });
        if (res) return res;
      } catch {
        // Coba kandidat berikutnya
      }
    }
    return null;
  },

  /**
   * Membatalkan / menghapus pengajuan cuti pegawai (jika status masih pending)
   * DELETE {{baseUrl}}/api/v1/pwa/employee/leaves/{{id}}
   */
  cancelEmployeeLeave: async (id: string | number) => {
    const actor = getEffectiveActor();
    const isCoach = actor === "coach";

    const endpoints = isCoach
      ? [
          { url: `/api/v1/pwa/coach/leaves/${id}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests/${id}`, actor: "employee" },
        ]
      : [
          { url: `/api/v1/pwa/employee/leaves/${id}`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests/${id}`, actor: "employee" },
        ];

    let lastErr: any = null;
    for (const ep of endpoints) {
      try {
        return await fetchApi<any>(ep.url, {
          method: "DELETE",
          headers: {
            "X-Active-Actor": ep.actor,
          },
          requireAuth: true,
          silent: true,
        });
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  },

  /**
   * Mengambil kategori / tipe cuti & izin pegawai / coach
   * GET {{baseUrl}}/api/v1/pwa/employee/leaves/types atau /pwa/coach/leaves/types
   */
  getEmployeeLeaveTypes: async (actor?: string) => {
    const effectiveActor = actor || getEffectiveActor();
    const isCoach = effectiveActor === "coach";
    const primaryEndpoint = isCoach
      ? `/api/v1/pwa/coach/leaves/types`
      : `/api/v1/pwa/employee/leaves/types`;
    const secondaryEndpoint = `/api/v1/pwa/employee/leave-requests/types`;
    const fallbackEndpoint = isCoach
      ? `/api/v1/pwa/employee/leaves/types`
      : `/api/v1/pwa/coach/leaves/types`;

    try {
      return await fetchApi<any>(primaryEndpoint, {
        method: "GET",
        headers: isCoach ? { "X-Active-Actor": "coach" } : undefined,
        requireAuth: true,
        silent: true,
      });
    } catch {
      try {
        return await fetchApi<any>(secondaryEndpoint, {
          method: "GET",
          headers: isCoach ? { "X-Active-Actor": "coach" } : undefined,
          requireAuth: true,
          silent: true,
        });
      } catch {
        try {
          return await fetchApi<any>(fallbackEndpoint, {
            method: "GET",
            requireAuth: true,
            silent: true,
          });
        } catch {
          return null;
        }
      }
    }
  },

  /**
   * Menyetujui pengajuan cuti pegawai / staf / pelatih
   * POST {{baseUrl}}/api/v1/pwa/employee/leaves/:id/approve
   */
  approveEmployeeLeave: async (id: string | number, notes?: string) => {
    const text = typeof notes === "string" && notes.trim() ? notes.trim() : "Disetujui oleh Admin";
    const payload = {
      notes: text,
      review_notes: text,
      reason: text,
    };
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/leave-requests/${id}/approve`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "X-Active-Actor": "employee",
        },
        requireAuth: true,
        silent: true,
      });
    } catch {
      return await fetchApi<any>(`/api/v1/pwa/employee/leaves/${id}/approve`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "X-Active-Actor": "employee",
        },
        requireAuth: true,
        silent: true,
      });
    }
  },

  /**
   * Menolak pengajuan cuti pegawai / staf / pelatih
   * POST {{baseUrl}}/api/v1/pwa/employee/leaves/:id/reject
   */
  rejectEmployeeLeave: async (id: string | number, reason?: string) => {
    const text = typeof reason === "string" && reason.trim() ? reason.trim() : "Ditolak oleh Admin";
    const payload = {
      reason: text,
      rejection_reason: text,
      review_notes: text,
      notes: text,
    };
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/leave-requests/${id}/reject`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "X-Active-Actor": "employee",
        },
        requireAuth: true,
        silent: true,
      });
    } catch {
      return await fetchApi<any>(`/api/v1/pwa/employee/leaves/${id}/reject`, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "X-Active-Actor": "employee",
        },
        requireAuth: true,
        silent: true,
      });
    }
  },

  /**
   * Mengajukan cuti / izin pegawai / staf / pelatih
   * POST {{baseUrl}}/api/v1/pwa/employee/leaves (khusus employee) atau /leave-requests
   */
  createEmployeeLeave: async (payload: EmployeeLeavePayload | FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);
    const actor = getEffectiveActor();
    const isCoach = actor === "coach";

    const candidateUrls = isCoach
      ? [
          { url: `/api/v1/pwa/coach/leaves`, actor: "coach" },
          { url: `/api/v1/pwa/coach/leave-requests`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves`, actor: "coach" },
          { url: `/api/v1/pwa/employee/leaves`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests`, actor: "employee" },
        ]
      : [
          { url: `/api/v1/pwa/employee/leaves`, actor: "employee" },
          { url: `/api/v1/pwa/employee/leave-requests`, actor: "employee" },
        ];

    let lastError: any = null;
    for (const candidate of candidateUrls) {
      try {
        return await fetchApi<any>(candidate.url, {
          method: "POST",
          body,
          headers: {
            "X-Active-Actor": candidate.actor,
          },
          requireAuth: true,
          silent: true,
        });
      } catch (err: any) {
        lastError = err;
        if (err?.status === 409) {
          throw err;
        }
      }
    }
    throw lastError;
  },

  // ==================== 03 - STUDENT LEAVES (IZIN SISWA) ====================
  getStudentLeaves: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>(`/pwa/employee/student-leaves${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return [];
      }
    }
  },

  getStudentLeaveDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchApi<any>(`/pwa/employee/student-leaves/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    }
  },

  approveStudentLeave: async (id: string | number, notes?: string) => {
    const text = notes || "Disetujui oleh Pelatih";
    const body = JSON.stringify({
      review_notes: text,
      notes: text,
      reason: text,
    });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/approve`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchApi<any>(`/pwa/employee/student-leaves/${id}/approve`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    }
  },

  rejectStudentLeave: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const body = JSON.stringify({
      review_notes: text,
      reason: text,
      notes: text,
      rejection_reason: text,
    });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/reject`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchApi<any>(`/pwa/employee/student-leaves/${id}/reject`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    }
  },

  // ==================== 04 - INJURIES (CIDERA) ====================
  getInjuries: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }
    return fetchApi<any>(`/api/v1/pwa/employee/injuries${query}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  recordInjury: async (payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/injuries`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  approveInjury: async (id: string | number, note?: string) => {
    const body = note ? JSON.stringify({ note, reason: note }) : undefined;
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/approve`, {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  rejectInjury: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text });
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/reject`, {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  resolveInjury: async (id: string | number, notes?: string) => {
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ notes }),
      requireAuth: true,
    });
  },

  // ==================== 05 - MATERIALS ====================
  getMaterials: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/materials`, {
      method: "GET",
      requireAuth: true,
    });
  },

  createMaterial: async (payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/materials`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },
};
