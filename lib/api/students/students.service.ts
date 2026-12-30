/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";
import { type StudentGuardianRelation, type StudentProfileResponse } from "./students.schemas";
import { preparePhotoFile } from "@/lib/utils/image-compression";

export const studentsService = {
  /**
   * Mengambil profil lengkap siswa yang sedang login (/api/v1/pwa/student/me).
   */
  getStudentProfile: async () => {
    try {
      return await fetchApi<StudentProfileResponse>("/api/v1/pwa/student/me", {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<StudentProfileResponse>("/pwa/student/me", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<StudentProfileResponse>("/api/v1/student/me", {
            method: "GET",
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Memperbarui biodata profil siswa yang sedang login (/api/v1/pwa/student/me).
   */
  updateStudentProfile: async (data: Record<string, any>) => {
    try {
      return await fetchApi<StudentProfileResponse>("/api/v1/pwa/student/me", {
        method: "PATCH",
        body: JSON.stringify(data),
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<StudentProfileResponse>(
          "/api/v1/pwa/student/me",
          {
            method: "PUT",
            body: JSON.stringify(data),
            requireAuth: true,
          },
        );
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil sesi latihan siswa (/pwa/student/sessions).
   */
  getStudentSessions: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) search.append(k, String(v));
      });
      query = `?${search.toString()}`;
    }

    // Endpoint resmi backend: /api/v1/pwa/student/sessions
    try {
      return await fetchApi<any>(`/api/v1/pwa/student/sessions${query}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/sessions${query}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/pwa/student/sessions${query}`, {
            method: "GET",
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Mengambil detail sesi latihan siswa spesifik (/api/v1/pwa/student/sessions/:id).
   */
  getStudentSessionDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/student/sessions/${id}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/sessions/${id}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil daftar data wali/orang tua siswa (/api/v1/pwa/student/guardians).
   */
  getStudentGuardians: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/student/guardians", {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/pwa/student/guardians", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Memperbarui data wali/orang tua siswa (/api/v1/pwa/student/guardians/:id).
   */
  updateStudentGuardian: async (
    guardianId: string | number,
    data: {
      occupation?: string;
      address?: string;
      name?: string;
      phone?: string;
      email?: string;
      relation?: string;
    },
  ) => {
    try {
      return await fetchApi<any>(
        `/api/v1/pwa/student/guardians/${guardianId}`,
        {
          method: "PATCH",
          body: JSON.stringify(data),
          requireAuth: true,
        },
      );
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/guardians/${guardianId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Menambah ayah, ibu, atau wali yang belum tercatat (/api/v1/pwa/student/guardians).
   * Ayah dan ibu masing-masing satu; mengirim ulang relasi yang sama memperbarui datanya.
   */
  createStudentGuardian: async (data: {
    name: string;
    relation: StudentGuardianRelation;
    occupation?: string;
    address?: string;
    phone?: string;
  }) => {
    return await fetchApi<any>("/api/v1/pwa/student/guardians", {
      method: "POST",
      body: JSON.stringify(data),
      requireAuth: true,
    });
  },

  /**
   * Mengunggah foto profil siswa (/api/v1/pwa/student/me/photo).
   */
  updateStudentPhoto: async (file: File) => {
    let processedFile: File = file;
    try {
      processedFile = await preparePhotoFile(file);
    } catch (err) {
      console.warn("[updateStudentPhoto] Kompresi gagal, memakai file asli:", err);
    }
    const formData = new FormData();
    formData.append("photo", processedFile, processedFile.name || "photo.jpg");

    try {
      return await fetchApi<any>("/api/v1/pwa/student/me/photo", {
        method: "POST",
        body: formData,
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/pwa/student/me/photo", {
          method: "POST",
          body: formData,
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Check-in absensi siswa dengan selfie + GPS
   * POST /pwa/student/sessions/{sessionId}/attendance/check-in
   * multipart: selfie, latitude, longitude
   */
  checkInSessionAttendance: async (
    sessionId: string,
    payload: FormData | Record<string, any>,
  ) => {
    const isFormData =
      typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>(
        `/api/v1/pwa/student/sessions/${sessionId}/attendance/check-in`,
        {
          method: "POST",
          body,
          requireAuth: true,
        },
      );
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(
          `/pwa/student/sessions/${sessionId}/attendance/check-in`,
          {
            method: "POST",
            body,
            requireAuth: true,
          },
        );
      } catch {
        throw err;
      }
    }
  },

  /**
   * Scan QR code absensi siswa (/api/v1/pwa/student/attendance/scan).
   */
  scanAttendanceQr: async (qrTokenOrPayload: string | Record<string, any>) => {
    let token = "";
    if (typeof qrTokenOrPayload === "string") {
      token = qrTokenOrPayload.trim();
    } else if (
      typeof qrTokenOrPayload === "object" &&
      qrTokenOrPayload !== null
    ) {
      token = String(
        qrTokenOrPayload.qr_token ||
          qrTokenOrPayload.session_id ||
          qrTokenOrPayload.code ||
          qrTokenOrPayload.token ||
          qrTokenOrPayload.qr_code ||
          "",
      ).trim();
    }

    return await fetchApi<any>("/api/v1/pwa/student/attendance/scan", {
      method: "POST",
      body: JSON.stringify({
        qr_code: token,
        qr_token: token,
        code: token,
      }),
      requireAuth: true,
    });
  },

  /**
   * Mengambil riwayat absensi siswa (/api/v1/pwa/student/attendance).
   */
  getStudentAttendance: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const queryString = search.toString();
      if (queryString) query = `?${queryString}`;
    }

    return await fetchApi<any>(`/api/v1/pwa/student/attendance${query}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  /**
   * Mengambil ringkasan absensi siswa (/api/v1/pwa/student/attendance/summary).
   */
  getStudentAttendanceSummary: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const queryString = search.toString();
      if (queryString) query = `?${queryString}`;
    }

    return await fetchApi<any>(
      `/api/v1/pwa/student/attendance/summary${query}`,
      {
        method: "GET",
        requireAuth: true,
      },
    );
  },
};
