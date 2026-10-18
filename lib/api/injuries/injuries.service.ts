import { fetchApi } from "@/lib/api/core/api";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  createMockInjury,
  listMockInjuries,
  recommendMockInjury,
  updateMockInjuryStatus,
} from "./injuries.mock";
import {
  studentInjuryDetailResponseSchema,
  studentInjuryListResponseSchema,
  submitInjuryPayloadSchema,
  submitInjuryResponseSchema,
  type CreateInjuryPayload,
  type InjuryListResponse,
  type InjuryMutationResponse,
  type InjuryStatus,
  type RecommendInjuryPayload,
  type SubmitInjuryPayload,
  type StudentInjury,
  type StudentInjuryDetailResponse,
  type StudentInjuryListResponse,
} from "./injuries.schemas";
import { sortStudentInjuriesDesc } from "./injuries.catalog";

/**
 * Flag untuk mengaktifkan API backend secara default.
 * Jika endpoint gagal dijangkau atau offline, otomatis fallback ke mock localStorage.
 */
const INJURY_API_ENABLED = true;

function asList(data: InjuryListResponse["data"], message = "OK"): InjuryListResponse {
  return { success: true, message, data: sortStudentInjuriesDesc(data) };
}

function asMutation(data: InjuryMutationResponse["data"], message = "OK"): InjuryMutationResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

const studentCategoryLabels: Record<string, string> = {
  lutut: "Cedera lutut / ACL",
  engkel: "Cedera kaki",
  paha: "Cedera paha / hamstring",
  kepala: "Cedera kepala / benturan",
  bahu: "Cedera bahu / tangan",
  lainnya: "Cedera lainnya",
};

function normalizeStudentInjury(item: any): StudentInjury {
  const category = String(item?.category || item?.category_id || "lainnya").toLowerCase();
  const rawImage =
    item?.image_url ||
    item?.image_path ||
    item?.photo_url ||
    item?.photo_path ||
    item?.image ||
    null;
  const imageUrl = rawImage ? resolveAvatarUrl(String(rawImage)) || String(rawImage) : null;

  return {
    id: String(item?.id || ""),
    student_id: item?.student_id ? String(item.student_id) : null,
    category: studentCategoryLabels[category] || String(item?.category || "Cedera lainnya"),
    detail: String(item?.detail || item?.description || item?.notes || ""),
    status: item?.status ? String(item.status) : null,
    status_code: item?.status_code ? String(item.status_code) : null,
    reviewed_by: item?.reviewed_by ?? null,
    reviewed_at: item?.reviewed_at ? String(item.reviewed_at) : null,
    review_note: item?.review_note ? String(item.review_note) : null,
    image_url: imageUrl,
    image_path: item?.image_path ? String(item.image_path) : null,
    created_at: item?.created_at ? String(item.created_at) : null,
    updated_at: item?.updated_at ? String(item.updated_at) : null,
  };
}

function asStudentList(items: any[], message = "OK"): StudentInjuryListResponse {
  const mapped = items.map(normalizeStudentInjury);
  return {
    success: true,
    message,
    data: sortStudentInjuriesDesc(mapped),
  };
}

function asStudentDetail(item: any, message = "OK"): StudentInjuryDetailResponse {
  return {
    success: true,
    message,
    data: item ? normalizeStudentInjury(item) : null,
  };
}

function isUuidString(str?: string | null): boolean {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

function calculateAgeFromBirthDate(birthDateStr?: string | null): number | null {
  if (!birthDateStr || typeof birthDateStr !== "string") return null;
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 3 && age <= 60 ? age : null;
}

export function normalizeInjuryReport(item: any) {
  const student = item.student || item.user || {};
  const studentName =
    item.student_name ||
    student.name ||
    student.full_name ||
    student.nama ||
    "Siswa";

  // 1. Akumulasi / kalkulasi kelompok usia dari birth_date
  const rawBirthDate =
    item.birth_date ||
    item.date_of_birth ||
    item.tanggal_lahir ||
    item.dob ||
    student.birth_date ||
    student.date_of_birth ||
    student.tanggal_lahir ||
    student.dob ||
    student.profile?.birth_date ||
    student.profile?.date_of_birth ||
    student.profile?.tanggal_lahir ||
    student.student_profile?.birth_date ||
    student.student_profile?.date_of_birth ||
    student.student_profile?.tanggal_lahir ||
    item.user?.birth_date ||
    item.user?.date_of_birth ||
    item.user?.tanggal_lahir ||
    null;

  const calculatedAge = calculateAgeFromBirthDate(rawBirthDate);
  const calculatedKu = calculatedAge ? `U-${calculatedAge}` : "";

  // 2. Data kelompok usia dan skuad dari API
  const squad = item.squad || student.squad || {};
  const ageClass =
    item.age_class ||
    student.age_class ||
    squad.age_class ||
    item.ageClass ||
    student.ageClass ||
    squad.ageClass ||
    {};

  let rawAgeClassName =
    ageClass.name ||
    ageClass.title ||
    ageClass.code ||
    item.age_class_name ||
    student.age_class_name ||
    squad.age_class_name ||
    item.age_group ||
    student.age_group ||
    student.age_category ||
    student.ku ||
    item.ku ||
    "";

  if (isUuidString(rawAgeClassName)) {
    rawAgeClassName = "";
  }

  // Prioritaskan hasil kalkulasi dari birth_date jika tersedia
  let ageClassName = "";
  if (calculatedKu) {
    ageClassName = calculatedKu;
  } else if (rawAgeClassName) {
    if (/^\d+$/.test(rawAgeClassName.trim())) {
      ageClassName = `U-${rawAgeClassName.trim()}`;
    } else {
      ageClassName = rawAgeClassName;
    }
  }

  const squadName =
    (squad.name && !isUuidString(squad.name) ? squad.name : "") ||
    (squad.title && !isUuidString(squad.title) ? squad.title : "") ||
    (squad.nama && !isUuidString(squad.nama) ? squad.nama : "") ||
    (item.squad_name && !isUuidString(item.squad_name) ? item.squad_name : "") ||
    (student.squad_name && !isUuidString(student.squad_name) ? student.squad_name : "") ||
    "";

  let studentClass = "";
  if (ageClassName && squadName && !squadName.toLowerCase().includes(ageClassName.toLowerCase())) {
    studentClass = `${ageClassName} - ${squadName}`;
  } else if (ageClassName) {
    studentClass = ageClassName;
  } else if (squadName) {
    studentClass = squadName;
  } else if (item.student_class && !isUuidString(item.student_class)) {
    studentClass = item.student_class;
  } else {
    studentClass = "-";
  }

  const studentAvatar =
    item.student_avatar ||
    student.avatar ||
    student.photo_url ||
    student.photo ||
    student.photo_path ||
    null;

  let categoryId = String(item.category_id || item.category || item.body_part || item.title || "lainnya").toLowerCase();
  if (categoryId.includes("lutut") || categoryId.includes("knee")) categoryId = "lutut";
  else if (categoryId.includes("engkel") || categoryId.includes("ankle")) categoryId = "engkel";
  else if (categoryId.includes("paha") || categoryId.includes("hamstring") || categoryId.includes("thigh")) categoryId = "paha";
  else if (categoryId.includes("kepala") || categoryId.includes("head")) categoryId = "kepala";
  else if (categoryId.includes("bahu") || categoryId.includes("shoulder")) categoryId = "bahu";
  else categoryId = "lainnya";

  let severity = String(item.severity || "sedang").toLowerCase();
  if (severity.includes("ringan") || severity.includes("mild") || severity.includes("low")) severity = "ringan";
  else if (severity.includes("berat") || severity.includes("severe") || severity.includes("high")) severity = "berat";
  else severity = "sedang";

  let rawStatus = "";
  if (typeof item.status === "string") {
    rawStatus = item.status;
  } else if (typeof item.status === "object" && item.status !== null) {
    rawStatus = item.status.code || item.status.status || item.status.name || item.status.title || "";
  } else if (typeof item.status_code === "string") {
    rawStatus = item.status_code;
  } else if (typeof item.approval_status === "string") {
    rawStatus = item.approval_status;
  } else {
    rawStatus = String(item.status || item.status_code || "pending");
  }

  const s = rawStatus.toLowerCase().trim();
  let status = "pending";

  if (
    s === "pending" ||
    s === "menunggu" ||
    s === "menunggu_persetujuan" ||
    s === "menunggu persetujuan" ||
    s === "unreviewed" ||
    s === "antrian" ||
    s === "draft" ||
    s === "submitted" ||
    s.includes("menunggu") ||
    s.includes("unreviewed") ||
    s.includes("unapproved")
  ) {
    status = "pending";
  } else if (
    s === "rejected" ||
    s === "ditolak" ||
    s === "declined" ||
    s === "batal" ||
    s.includes("tolak") ||
    s.includes("reject") ||
    s.includes("decline")
  ) {
    status = "rejected";
  } else if (
    s === "recovered" ||
    s === "sembuh" ||
    s === "pulih"
  ) {
    status = "recovered";
  } else if (
    s === "recovering" ||
    s === "rawat" ||
    s === "pemulihan" ||
    s.includes("pemulihan")
  ) {
    status = "recovering";
  } else if (
    s === "reviewed" ||
    s === "approved" ||
    s === "disetujui" ||
    s === "accepted" ||
    s === "diterima" ||
    s === "verified" ||
    s === "verified_by_coach" ||
    item.is_approved === true ||
    item.is_approved === 1
  ) {
    status = "reviewed";
  } else {
    status = "pending";
  }

  const occurredOn =
    item.occurred_on ||
    item.injury_date ||
    item.date ||
    (item.created_at ? String(item.created_at).substring(0, 10) : new Date().toISOString().substring(0, 10));

  const description =
    item.description ||
    item.detail ||
    item.notes ||
    item.chronology ||
    item.kronologi ||
    item.keterangan ||
    "Laporan cedera dari siswa.";

  const canTrain = item.can_train !== undefined ? Boolean(item.can_train) : severity === "ringan";

  let recommendation = item.recommendation || null;
  if (!recommendation && (item.review_note || item.coach_note || item.recommendation_note)) {
    recommendation = {
      note: item.review_note || item.coach_note || item.recommendation_note || "",
      coach_name: item.coach_name || item.reviewed_by?.email || "Pelatih",
      created_at: item.reviewed_at || item.recommended_at || item.updated_at || new Date().toISOString(),
      referrals: Array.isArray(item.referrals) ? item.referrals : [],
    };
  }

  return {
    id: String(item.id),
    student_id: String(item.student_id || student.id || "0"),
    student_name: studentName,
    student_class: studentClass,
    student_avatar: studentAvatar ? resolveAvatarUrl(String(studentAvatar)) : null,
    category_id: categoryId as any,
    occurred_on: occurredOn,
    severity: severity as any,
    description,
    can_train: canTrain,
    status: status as any,
    recommendation,
    created_at: item.created_at || new Date().toISOString(),
    updated_at: item.updated_at || new Date().toISOString(),
  };
}

export const injuriesService = {
  listMine: async (studentId?: string): Promise<StudentInjuryListResponse> => {
    if (!INJURY_API_ENABLED) {
      return wait(asStudentList(listMockInjuries(studentId)));
    }

    try {
      let res: any;
      try {
        res = await fetchApi<any>("/api/v1/pwa/student/injuries", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>("/pwa/student/injuries", {
          method: "GET",
          requireAuth: true,
        });
      }

      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.injuries)
        ? res.injuries
        : null;

      const studentResponse = studentInjuryListResponseSchema.safeParse(res);
      if (studentResponse.success && !studentId) {
        return {
          ...studentResponse.data,
          data: sortStudentInjuriesDesc(studentResponse.data.data ?? []),
        };
      }

      if (list) {
        const filteredList = studentId
          ? list.filter((item: any) => String(item?.student_id || "") === String(studentId))
          : list;
        return asStudentList(filteredList);
      }

      return wait(asStudentList(listMockInjuries(studentId)));
    } catch {
      return wait(asStudentList(listMockInjuries(studentId)));
    }
  },

  getMineById: async (id: string): Promise<StudentInjuryDetailResponse> => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/student/injuries/${encodeURIComponent(id)}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/pwa/student/injuries/${encodeURIComponent(id)}`, {
          method: "GET",
          requireAuth: true,
        });
      }

      const studentResponse = studentInjuryDetailResponseSchema.safeParse(res);
      if (studentResponse.success) return studentResponse.data;

      const item = res?.data ?? res;
      return asStudentDetail(item);
    } catch (error) {
      const local = listMockInjuries().find((item) => String(item.id) === String(id));
      if (local) return wait(asStudentDetail(local));
      throw error;
    }
  },

  /**
   * Mengambil daftar laporan cedera untuk pelatih / employee
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/injuries
   */
  listCoach: async () => {
    if (!INJURY_API_ENABLED) {
      return wait(asList(listMockInjuries()));
    }

    const user = usePwaUserStore.getState().user;
    const isEmployee = user?.active_actor === "employee" || user?.role === "employee" || user?.role === "admin";

    try {
      let res: any;
      if (isEmployee) {
        try {
          res = await fetchApi<any>("/api/v1/pwa/employee/injuries", {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>("/api/v1/pwa/coach/injuries", {
            method: "GET",
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      } else {
        try {
          res = await fetchApi<any>("/api/v1/pwa/coach/injuries", {
            method: "GET",
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>("/api/v1/pwa/employee/injuries", {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        }
      }

      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.injuries)
        ? res.injuries
        : null;

      if (list && list.length > 0) {
        return asList(list.map(normalizeInjuryReport));
      }
      if (list && list.length === 0) {
        return asList([]);
      }
      return asList([]);
    } catch (error) {
      console.warn("Gagal memuat API cedera:", error);
      return asList([]);
    }
  },

  /**
   * Mengambil detail satu laporan cedera
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id atau /pwa/employee/injuries/:id
   */
  getDetail: async (id: string | number) => {
    const user = usePwaUserStore.getState().user;
    const isEmployee = user?.active_actor === "employee" || user?.role === "employee" || user?.role === "admin";

    try {
      let res: any;
      if (isEmployee) {
        try {
          res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "GET",
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      } else {
        try {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "GET",
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        }
      }

      const item = res?.data ?? res;
      if (item && (item.id || item.student_name || item.name)) {
        return asMutation(normalizeInjuryReport(item));
      }
      return asMutation(normalizeInjuryReport(item));
    } catch (error) {
      throw error;
    }
  },

  /**
   * Menyetujui laporan cedera siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/approve
   */
  approve: async (id: string | number, payload?: { note?: string; notes?: string }) => {
    const text = payload?.note || payload?.notes || "Disetujui oleh Pelatih";
    const body = JSON.stringify({ note: text, notes: text, reason: text });
    const user = usePwaUserStore.getState().user;
    const isEmployee = user?.active_actor === "employee" || user?.role === "employee" || user?.role === "admin";

    let res: any;
    if (isEmployee) {
      try {
        res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    } else {
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }

    return asMutation(
      res?.data ? normalizeInjuryReport(res.data) : (res as any),
      "Laporan cedera disetujui."
    );
  },

  /**
   * Menolak laporan cedera siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/reject
   */
  reject: async (id: string | number, payload?: { reason?: string; note?: string; notes?: string }) => {
    const text = payload?.reason || payload?.note || payload?.notes || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text, notes: text });
    const user = usePwaUserStore.getState().user;
    const isEmployee = user?.active_actor === "employee" || user?.role === "employee" || user?.role === "admin";

    let res: any;
    if (isEmployee) {
      try {
        res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    } else {
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }

    return asMutation(
      res?.data ? normalizeInjuryReport(res.data) : (res as any),
      "Laporan cedera ditolak."
    );
  },

  create: async (payload: CreateInjuryPayload | SubmitInjuryPayload) => {
    if ("category" in payload) {
      const parsed = submitInjuryPayloadSchema.parse(payload);
      const body = new FormData();
      body.append("category", parsed.category);
      body.append("detail", parsed.detail);
      if (parsed.image) body.append("image", parsed.image);

      let response: unknown;
      try {
        response = await fetchApi<unknown>("/api/v1/pwa/student/injuries", {
          method: "POST",
          body,
          requireAuth: true,
        });
      } catch {
        response = await fetchApi<unknown>("/pwa/student/injuries", {
          method: "POST",
          body,
          requireAuth: true,
        });
      }
      return submitInjuryResponseSchema.parse(response);
    }

    try {
      let res: any;
      try {
        res = await fetchApi<any>("/api/v1/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(payload),
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>("/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(payload),
          requireAuth: true,
        });
      }

      createMockInjury(payload);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : createMockInjury(payload),
        "Pengajuan cedera terkirim."
      );
    } catch {
      return wait(asMutation(createMockInjury(payload), "Pengajuan cedera terkirim."));
    }
  },

  recommend: async (id: string, payload: RecommendInjuryPayload) => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/recommend`, {
          method: "PATCH",
          body: JSON.stringify(payload),
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/recommend`, {
            method: "PATCH",
            body: JSON.stringify(payload),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      recommendMockInjury(id, payload);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Rekomendasi tersimpan."
      );
    } catch {
      return wait(asMutation(recommendMockInjury(id, payload), "Rekomendasi tersimpan."));
    }
  },

  updateStatus: async (id: string, status: InjuryStatus) => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      updateMockInjuryStatus(id, status);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Status cedera diperbarui."
      );
    } catch {
      return wait(asMutation(updateMockInjuryStatus(id, status), "Status cedera diperbarui."));
    }
  },
};
