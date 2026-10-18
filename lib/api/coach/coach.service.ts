/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { preparePhotoFile } from "@/lib/utils/image-compression";

async function fetchCoachApi<T>(path: string, options: any = {}): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const v1Path = normalizedPath.startsWith("/api/v1") ? normalizedPath : `/api/v1${normalizedPath}`;

  const mergedHeaders = {
    "X-Active-Actor": "coach",
    ...(options.headers || {}),
  };

  return await fetchApi<T>(v1Path, {
    ...options,
    headers: mergedHeaders,
    requireAuth: options.requireAuth ?? true,
  });
}

function checkIsStaff(): boolean {
  if (typeof window === "undefined") return false;
  const user = usePwaUserStore.getState().user;
  const rolesList = (user?.roles ?? []).map((r) => String(r).toLowerCase().trim());
  const roleStr = String(user?.role || "").toLowerCase().trim();
  const activeActor = String(user?.active_actor || "").toLowerCase().trim();

  return Boolean(
    activeActor === "employee" ||
    activeActor === "admin" ||
    roleStr === "employee" ||
    roleStr === "admin" ||
    rolesList.some((r) => ["employee", "staff", "admin_staff", "pegawai", "admin"].includes(r))
  );
}

export const coachService = {
  /**
   * Mengambil profil lengkap pelatih (/api/v1/pwa/coach/me atau /pwa/coach/me).
   */
  getProfile: async () => {
    const isStaff = checkIsStaff();
    if (isStaff) {
      try {
        return await fetchCoachApi<any>("/pwa/employee/me", {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
        });
      } catch {
        // Ignore fallback error
      }
    }

    try {
      return await fetchCoachApi<any>("/pwa/coach/me", {
        method: "GET",
      });
    } catch {
      return null;
    }
  },

  /**
   * Memperbarui profil pelatih.
   */
  updateProfile: async (data: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : JSON.stringify(data);

    try {
      return await fetchCoachApi<any>("/pwa/coach/me", {
        method: "PATCH",
        body,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchCoachApi<any>("/pwa/coach/me", {
        method: "PUT",
        body,
      });
    }
  },

  /**
   * Mengunggah foto profil pelatih (/api/v1/pwa/coach/me/photo).
   */
  uploadPhoto: async (file: File | FormData) => {
    let processedFile: File | FormData = file;
    if (file instanceof File) {
      try {
        processedFile = await preparePhotoFile(file);
      } catch (prepErr) {
        console.warn("[uploadPhoto] Kompresi gagal, menggunakan file asli:", prepErr);
        processedFile = file;
      }
    }

    if (processedFile instanceof FormData) {
      return await fetchCoachApi<any>("/pwa/coach/me/photo", {
        method: "POST",
        body: processedFile,
      });
    }

    const fileName = (processedFile as File).name || "photo.jpg";
    const candidateFields = ["photo", "image", "avatar", "file"];

    // 1. Coba kirim field 'photo' terlebih dahulu (standar utama API PWA)
    try {
      const fd = new FormData();
      fd.append("photo", processedFile, fileName);
      return await fetchCoachApi<any>("/pwa/coach/me/photo", {
        method: "POST",
        body: fd,
      });
    } catch (err: any) {
      console.warn("[uploadPhoto 'photo' error]:", err?.status, err?.message, err?.errors);

      // Jika error 422: cek apakah validator backend meminta nama field spesifik lain
      if (err?.status === 422) {
        const rawErrors = err?.errors || err?.data?.errors || {};
        const errorKeys = Object.keys(rawErrors);

        // Jika backend secara gamblang menyebut field yang required (misal: 'image', 'avatar', 'file')
        const detectedField = candidateFields.find((f) => f !== "photo" && errorKeys.includes(f));
        if (detectedField) {
          try {
            const fd = new FormData();
            fd.append(detectedField, processedFile, fileName);
            return await fetchCoachApi<any>("/pwa/coach/me/photo", {
              method: "POST",
              body: fd,
            });
          } catch (altErr) {
            console.warn(`[uploadPhoto retry with detected '${detectedField}' error]:`, altErr);
          }
        }

        // Coba kirim multi-field form data (mengisi photo, image, avatar, file sekaligus)
        try {
          const multiFd = new FormData();
          for (const key of candidateFields) {
            multiFd.append(key, processedFile, fileName);
          }
          return await fetchCoachApi<any>("/pwa/coach/me/photo", {
            method: "POST",
            body: multiFd,
          });
        } catch (multiErr: any) {
          console.warn("[uploadPhoto multi-field retry error]:", multiErr?.status, multiErr?.message);
        }

        // Coba satu-satu field lainnya secara berurutan
        for (const candidate of ["image", "avatar", "file"]) {
          try {
            const fd = new FormData();
            fd.append(candidate, processedFile, fileName);
            return await fetchCoachApi<any>("/pwa/coach/me/photo", {
              method: "POST",
              body: fd,
            });
          } catch {
            // lanjut ke candidate berikutnya
          }
        }
      }

      // Jika 404 atau 405 pada /pwa/coach/me/photo, coba fallback ke endpoint /coach/me/photo
      if (err?.status === 404 || err?.status === 405) {
        try {
          const fd = new FormData();
          fd.append("photo", processedFile, fileName);
          return await fetchCoachApi<any>("/coach/me/photo", {
            method: "POST",
            body: fd,
          });
        } catch {
          throw err;
        }
      }

      throw err;
    }
  },

  /**
   * Mengambil daftar skuad yang ditugaskan ke pelatih (/api/v1/pwa/coach/squads atau /pwa/coach/squads).
   */
  getSquads: async () => {
    return await fetchCoachApi<any>("/pwa/coach/squads", {
      method: "GET",
    });
  },

  /**
   * Mengambil detail skuad (/api/v1/pwa/coach/squads/:id atau /pwa/coach/squads/:id).
   */
  getSquadDetail: async (squadId: string) => {
    return await fetchCoachApi<any>(`/pwa/coach/squads/${squadId}`, {
      method: "GET",
    });
  },

  /**
   * Mengambil daftar siswa/pemain dalam skuad pelatih (/api/v1/pwa/coach/squads/:id/students atau /pwa/coach/squads/:id/students).
   */
  getSquadStudents: async (squadId: string) => {
    return await fetchCoachApi<any>(`/pwa/coach/squads/${squadId}/students`, {
      method: "GET",
    });
  },

  /**
   * Mengambil ringkasan kehadiran skuad pelatih (/api/v1/pwa/coach/squads/:id/attendance/summary).
   */
  getSquadAttendanceSummary: async (squadId: string, date?: string) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    return await fetchCoachApi<any>(`/pwa/coach/squads/${squadId}/attendance/summary${query}`, {
      method: "GET",
    });
  },

  /**
   * Mengambil daftar sesi jadwal latihan pelatih (/api/v1/pwa/coach/sessions).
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

    return await fetchCoachApi<any>(`/pwa/coach/sessions${query}`, {
      method: "GET",
    });
  },

  /**
   * Mengambil detail satu sesi latihan pelatih (/api/v1/pwa/coach/sessions/:sessionId).
   */
  getSessionDetail: async (sessionId: string) => {
    return await fetchCoachApi<any>(`/pwa/coach/sessions/${sessionId}`, {
      method: "GET",
    });
  },

  /**
   * Mengambil presensi sesi latihan pelatih (/api/v1/pwa/coach/sessions/:sessionId/attendance).
   */
  getSessionAttendance: async (sessionId: string) => {
    try {
      return await fetchCoachApi<any>(`/pwa/coach/sessions/${sessionId}/attendance`, {
        method: "GET",
      });
    } catch {
      return null;
    }
  },

  /**
   * Memperbarui status absensi satu siswa pada sesi latihan.
   */
  updateSessionStudentAttendance: async (
    sessionId: string,
    studentId: string,
    status: string | null,
  ) => {
    const isStaff = checkIsStaff();
    const actor = isStaff ? "employee" : "coach";
    const primaryPath = isStaff
      ? `/api/v1/pwa/employee/sessions/${sessionId}/attendance/${studentId}`
      : `/api/v1/pwa/coach/sessions/${sessionId}/attendance/${studentId}`;
    const fallbackPath = isStaff
      ? `/api/v1/pwa/coach/sessions/${sessionId}/attendance/${studentId}`
      : `/api/v1/pwa/employee/sessions/${sessionId}/attendance/${studentId}`;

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
    const indo = status ? indonesianStatus[status.toLowerCase()] || status : null;
    const statuses = status ? [indo, status].filter(Boolean) : [null];
    let lastError: unknown;

    for (const nextStatus of [...new Set(statuses)]) {
      const body = JSON.stringify({
        status: nextStatus,
        attendance_status: nextStatus,
        student_id: studentId,
      });

      try {
        return await fetchApi<any>(primaryPath, {
          method: "PATCH",
          body,
          headers: { "X-Active-Actor": actor },
          requireAuth: true,
        });
      } catch (error: any) {
        lastError = error;
        if (error?.status === 403 || error?.status === 404 || error?.status === 405) {
          try {
            return await fetchApi<any>(fallbackPath, {
              method: "PATCH",
              body,
              headers: { "X-Active-Actor": actor },
              requireAuth: true,
            });
          } catch (fErr) {
            lastError = fErr;
          }
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Gagal memperbarui absensi siswa.");
  },

  /**
   * Mengambil riwayat / daftar presensi pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/attendance
   */
  getAttendanceHistory: async (params?: Record<string, any>) => {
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
      return await fetchCoachApi<any>(`/pwa/coach/attendance${query}`, {
        method: "GET",
      });
    } catch {
      return [];
    }
  },

  /**
   * Mengambil ringkasan presensi pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/attendance/summary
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
      return await fetchCoachApi<any>(`/pwa/coach/attendance/summary${query}`, {
        method: "GET",
      });
    } catch {
      return null;
    }
  },

  /**
   * Absensi / Check-in Pelatih pada sesi latihan
   */
  checkInSession: async (sessionId: string, data?: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : (data ? JSON.stringify(data) : JSON.stringify({}));

    try {
      return await fetchCoachApi<any>(`/pwa/coach/sessions/${sessionId}/check-in`, {
        method: "POST",
        body,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404) {
        throw err;
      }
      try {
        return await fetchCoachApi<any>(`/coach/sessions/${sessionId}/check-in`, {
          method: "POST",
          body,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Absensi / Check-out Pelatih pada sesi latihan
   */
  checkOutSession: async (sessionId: string, data?: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : (data ? JSON.stringify(data) : JSON.stringify({}));

    try {
      return await fetchCoachApi<any>(`/pwa/coach/sessions/${sessionId}/check-out`, {
        method: "POST",
        body,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404) {
        throw err;
      }
      try {
        return await fetchCoachApi<any>(`/coach/sessions/${sessionId}/check-out`, {
          method: "POST",
          body,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil daftar pengajuan izin siswa untuk pelatih
   */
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

    const isStaff = checkIsStaff();
    if (isStaff) {
      try {
        return await fetchCoachApi<any>(`/pwa/employee/student-leaves${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
        });
      } catch {
        try {
          return await fetchCoachApi<any>(`/pwa/employee/leaves${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
          });
        } catch {
          return [];
        }
      }
    }

    try {
      return await fetchCoachApi<any>(`/pwa/coach/student-leaves${query}`, {
        method: "GET",
      });
    } catch {
      try {
        return await fetchCoachApi<any>(`/pwa/employee/student-leaves${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
        });
      } catch {
        return [];
      }
    }
  },

  /**
   * Mengambil detail satu pengajuan izin siswa
   */
  getStudentLeaveDetail: async (id: string | number) => {
    const isStaff = checkIsStaff();
    if (isStaff) {
      try {
        return await fetchCoachApi<any>(`/pwa/employee/student-leaves/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
        });
      } catch {
        try {
          return await fetchCoachApi<any>(`/pwa/employee/leaves/${id}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
          });
        } catch {
          return null;
        }
      }
    }

    try {
      return await fetchCoachApi<any>(`/pwa/coach/student-leaves/${id}`, {
        method: "GET",
      });
    } catch {
      try {
        return await fetchCoachApi<any>(`/pwa/employee/student-leaves/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
        });
      } catch {
        return null;
      }
    }
  },

  /**
   * Menyetujui pengajuan izin siswa
   */
  approveStudentLeave: async (id: string | number, notes?: string) => {
    const text = notes || "Disetujui";
    const body = JSON.stringify({
      review_notes: text,
      notes: text,
      reason: text,
    });
    const isStaff = checkIsStaff();
    const endpoint = isStaff ? `/pwa/employee/student-leaves/${id}/approve` : `/pwa/coach/student-leaves/${id}/approve`;
    const actor = isStaff ? "employee" : "coach";

    try {
      return await fetchCoachApi<any>(endpoint, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": actor },
      });
    } catch (err: any) {
      if (err?.status === 409) {
        return { success: true, message: "Pengajuan izin sudah disetujui / diproses." };
      }
      if (err?.status === 404 && isStaff) {
        try {
          return await fetchCoachApi<any>(`/pwa/coach/student-leaves/${id}/approve`, {
            method: "POST",
            body,
            headers: { "X-Active-Actor": "coach" },
          });
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },

  /**
   * Menolak pengajuan izin siswa
   */
  rejectStudentLeave: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak";
    const payload = JSON.stringify({
      review_notes: text,
      reason: text,
      notes: text,
      rejection_reason: text,
    });
    const isStaff = checkIsStaff();
    const endpoint = isStaff ? `/pwa/employee/student-leaves/${id}/reject` : `/pwa/coach/student-leaves/${id}/reject`;
    const actor = isStaff ? "employee" : "coach";

    try {
      return await fetchCoachApi<any>(endpoint, {
        method: "POST",
        body: payload,
        headers: { "X-Active-Actor": actor },
      });
    } catch (err: any) {
      if (err?.status === 409) {
        return { success: true, message: "Pengajuan izin sudah ditolak / diproses." };
      }
      if (err?.status === 404 && isStaff) {
        try {
          return await fetchCoachApi<any>(`/pwa/coach/student-leaves/${id}/reject`, {
            method: "POST",
            body: payload,
            headers: { "X-Active-Actor": "coach" },
          });
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },

  /**
   * Mengambil daftar laporan cedera siswa untuk pelatih
   */
  getInjuries: async (params?: Record<string, any>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : "";
    return await fetchCoachApi<any>(`/pwa/coach/injuries${query}`, {
      method: "GET",
    });
  },

  /**
   * Mengambil detail laporan cedera siswa untuk pelatih
   */
  getInjuryDetail: async (id: string | number) => {
    return await fetchCoachApi<any>(`/pwa/coach/injuries/${id}`, {
      method: "GET",
    });
  },

  /**
   * Menyetujui laporan cedera siswa untuk pelatih
   */
  approveInjury: async (id: string | number, note?: string) => {
    const text = note || "Disetujui oleh Pelatih";
    const body = JSON.stringify({ note: text, notes: text, reason: text });
    return await fetchCoachApi<any>(`/pwa/coach/injuries/${id}/approve`, {
      method: "POST",
      body,
    });
  },

  /**
   * Menolak laporan cedera siswa untuk pelatih
   */
  rejectInjury: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text, notes: text });
    return await fetchCoachApi<any>(`/pwa/coach/injuries/${id}/reject`, {
      method: "POST",
      body,
    });
  },
};
