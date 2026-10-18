import { getApiBaseUrl } from "@/lib/auth/config";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import { calculateEffectiveLeaveDays } from "@/lib/utils/leave-calculator";
import { usePwaUserStore } from "@/store/pwa-user-store";
import type { IzinRequest, IzinStatus } from "./types";

export * from "./types";

export function isUuidString(str?: string | null): boolean {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

export function getInlinePreviewUrl(rawUrl?: string | null): string {
  if (!rawUrl?.trim()) return "#";
  return toPwaMediaUrl(rawUrl) || "#";
}

export function calculateAgeFromBirthDate(birthDateStr?: string | null): number | null {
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

export function extractLeaveStatus(item: any): IzinStatus {
  if (!item) return "pending";

  const raw =
    (typeof item === "string" ? item : null) ??
    item.status?.value ??
    item.status?.name ??
    item.status?.status ??
    item.status?.code ??
    (typeof item.status === "string" ? item.status : null) ??
    item.status_code ??
    item.approval_status ??
    item.leave_status ??
    item.admin_approval_status ??
    item.coach_approval_status ??
    "";

  const s = String(raw).toLowerCase().trim();

  if (
    s.includes("approv") ||
    s.includes("setuju") ||
    s.includes("terima") ||
    s.includes("accept") ||
    s.includes("valid") ||
    s.includes("verified") ||
    s.includes("done") ||
    s.includes("completed") ||
    Boolean(item.is_approved) ||
    Boolean(item.approved_at) ||
    Boolean(item.admin_approved_at) ||
    Boolean(item.coach_approved_at)
  ) {
    return "disetujui";
  }

  if (
    s.includes("reject") ||
    s.includes("tolak") ||
    s.includes("declin") ||
    s.includes("cancel") ||
    s.includes("batal") ||
    Boolean(item.is_rejected) ||
    Boolean(item.rejected_at)
  ) {
    return "ditolak";
  }

  return "pending";
}

export function parseLeaveItem(item: any): IzinRequest {
  const student = item.student || item.user || {};
  const studentUser = student.user || {};
  const studentName =
    studentUser.name ||
    student.name ||
    student.full_name ||
    student.nama ||
    item.student_name ||
    item.student_full_name ||
    item.name ||
    item.title ||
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
    student.student_profile?.birth_date ||
    student.student_profile?.date_of_birth ||
    studentUser.birth_date ||
    studentUser.date_of_birth ||
    null;

  const calculatedAge = calculateAgeFromBirthDate(rawBirthDate);
  const calculatedKu = calculatedAge ? `U-${calculatedAge}` : "";

  // 2. Format kelompok usia & regu skuad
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

  let ageClassName = "";
  if (rawAgeClassName) {
    if (/^\d+$/.test(rawAgeClassName.trim())) {
      ageClassName = `U-${rawAgeClassName.trim()}`;
    } else {
      ageClassName = rawAgeClassName;
    }
  } else if (calculatedKu) {
    ageClassName = calculatedKu;
  }

  const rawSquadTitle =
    (squad.name && !isUuidString(squad.name) ? squad.name : "") ||
    (squad.nama && !isUuidString(squad.nama) ? squad.nama : "") ||
    (item.squad_name && !isUuidString(item.squad_name) ? item.squad_name : "") ||
    (student.squad_name && !isUuidString(student.squad_name) ? student.squad_name : "") ||
    "";

  let squadName = "";
  if (ageClassName && rawSquadTitle && !rawSquadTitle.toLowerCase().includes(ageClassName.toLowerCase())) {
    squadName = `${ageClassName} - ${rawSquadTitle}`;
  } else if (ageClassName) {
    squadName = ageClassName;
  } else if (rawSquadTitle) {
    squadName = rawSquadTitle;
  } else {
    squadName = "Siswa Akademi";
  }

  const rawType = String(item.type || item.leave_type || item.category || "").toLowerCase();
  const type = rawType.includes("sakit") || rawType.includes("sick") ? "Sakit" : "Izin";

  const status = extractLeaveStatus(item);

  let dateStr = "";
  let durationStr = "1 Hari";

  if (item.start_date && item.end_date) {
    try {
      const start = new Date(item.start_date);
      const end = new Date(item.end_date);
      const diffDays = calculateEffectiveLeaveDays(item.start_date, item.end_date);
      durationStr = `${diffDays} Hari`;
      dateStr = `${start.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    } catch {
      dateStr = `${item.start_date} - ${item.end_date}`;
    }
  } else if (item.date) {
    dateStr = String(item.date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.start_date) {
    dateStr = String(item.start_date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.created_at) {
    try {
      dateStr = new Date(item.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      dateStr = String(item.created_at);
    }
  }

  const rawDoc =
    item.document_url ||
    item.attachment_url ||
    item.file_url ||
    item.attachment ||
    item.attachment_path ||
    item.file_path ||
    item.photo_url ||
    item.letter_url ||
    null;

  let documentUrl: string | null = null;
  if (rawDoc && typeof rawDoc === "string" && rawDoc.trim()) {
    const trimmed = rawDoc.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("data:")
    ) {
      documentUrl = trimmed;
    } else {
      const baseUrl = getApiBaseUrl();
      if (trimmed.startsWith("/storage/")) {
        documentUrl = `${baseUrl}${trimmed}`;
      } else if (trimmed.startsWith("storage/")) {
        documentUrl = `${baseUrl}/${trimmed}`;
      } else if (trimmed.startsWith("/")) {
        documentUrl = `${baseUrl}/storage${trimmed}`;
      } else {
        documentUrl = `${baseUrl}/storage/${trimmed}`;
      }
    }
  }

  const rawCreatedAt = item.created_at || item.start_date || item.date || item.updated_at || null;
  let timestamp = 0;
  if (rawCreatedAt) {
    const parsed = new Date(rawCreatedAt).getTime();
    if (!isNaN(parsed)) timestamp = parsed;
  }

  const rawReviewNotes =
    item.review_notes ||
    item.notes_review ||
    item.rejection_reason ||
    item.approval_notes ||
    item.review_note ||
    null;

  return {
    id: String(item.id),
    name: studentName,
    ku: squadName,
    type,
    duration: item.start_date && item.end_date ? durationStr : (item.duration ? `${item.duration} Hari` : durationStr),
    reason: item.reason || item.notes || item.keterangan || item.description || "Tidak ada keterangan tertulis.",
    date: dateStr,
    status,
    documentUrl,
    reviewNotes: rawReviewNotes,
    timestamp,
  };
}

export function parseEmployeeLeaveItem(item: any): IzinRequest {
  const status = extractLeaveStatus(item);

  let dateStr = "";
  let durationStr = "1 Hari";

  if (item.start_date && item.end_date) {
    try {
      const start = new Date(item.start_date);
      const end = new Date(item.end_date);
      const diffDays = calculateEffectiveLeaveDays(item.start_date, item.end_date);
      durationStr = `${diffDays} Hari`;
      dateStr = `${start.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    } catch {
      dateStr = `${item.start_date} - ${item.end_date}`;
    }
  } else if (item.date) {
    dateStr = String(item.date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.start_date) {
    dateStr = String(item.start_date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.created_at) {
    try {
      dateStr = new Date(item.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      dateStr = String(item.created_at);
    }
  }

  const rawDoc =
    item.document_url ||
    item.attachment_url ||
    item.file_url ||
    item.attachment ||
    item.attachment_path ||
    item.file_path ||
    null;

  let documentUrl: string | null = null;
  if (rawDoc && typeof rawDoc === "string" && rawDoc.trim()) {
    const trimmed = rawDoc.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("data:")
    ) {
      documentUrl = trimmed;
    } else {
      const baseUrl = getApiBaseUrl();
      if (trimmed.startsWith("/storage/")) {
        documentUrl = `${baseUrl}${trimmed}`;
      } else if (trimmed.startsWith("storage/")) {
        documentUrl = `${baseUrl}/${trimmed}`;
      } else if (trimmed.startsWith("/")) {
        documentUrl = `${baseUrl}/storage${trimmed}`;
      } else {
        documentUrl = `${baseUrl}/storage/${trimmed}`;
      }
    }
  }

  // Ekstrak nama pegawai yang mengajukan cuti
  const rawEmpName =
    item.employee?.full_name ||
    item.employee?.name ||
    item.employee?.nama ||
    item.user?.name ||
    item.user?.full_name ||
    item.user?.nama ||
    item.coach?.name ||
    item.coach?.full_name ||
    item.coach?.nama ||
    item.staff?.name ||
    item.staff?.full_name ||
    item.staff?.nama ||
    item.employee_name ||
    item.employee_full_name ||
    item.nama_pegawai ||
    item.nama_lengkap ||
    item.nama_karyawan ||
    item.staff_name ||
    item.user_name ||
    item.applicant_name ||
    item.pemohon ||
    item.nama_pemohon ||
    item.creator?.name ||
    item.creator?.full_name ||
    (typeof item.name === "string" &&
    !item.name.toLowerCase().includes("pengajuan") &&
    !item.name.toLowerCase().includes("cuti") &&
    !item.name.toLowerCase().includes("izin")
      ? item.name
      : null) ||
    (typeof item.nama === "string" &&
    !item.nama.toLowerCase().includes("pengajuan") &&
    !item.nama.toLowerCase().includes("cuti") &&
    !item.nama.toLowerCase().includes("izin")
      ? item.nama
      : null);

  const currentUser = typeof window !== "undefined" ? usePwaUserStore.getState().user : null;
  const currentUserName =
    currentUser?.name ||
    (currentUser as any)?.full_name ||
    (currentUser as any)?.nama ||
    "Pegawai Akademi";

  const empName = rawEmpName || currentUserName;

  const rawEmpCreatedAt = item.created_at || item.start_date || item.date || item.updated_at || null;
  let timestamp = 0;
  if (rawEmpCreatedAt) {
    const parsed = new Date(rawEmpCreatedAt).getTime();
    if (!isNaN(parsed)) timestamp = parsed;
  }

  const rawEmpReviewNotes =
    item.review_notes ||
    item.notes_review ||
    item.rejection_reason ||
    item.approval_notes ||
    item.review_note ||
    null;

  const rawEmpLeaveType = String(item.leave_type || item.type || item.category || "").toLowerCase();
  let type = "Cuti";
  if (rawEmpLeaveType.includes("sakit") || rawEmpLeaveType.includes("sick")) {
    type = "Sakit";
  } else if (rawEmpLeaveType.includes("izin") || rawEmpLeaveType.includes("permit") || rawEmpLeaveType.includes("permission")) {
    type = "Izin";
  } else if (rawEmpLeaveType.includes("dinas") || rawEmpLeaveType.includes("tugas")) {
    type = "Tugas Luar";
  } else if (rawEmpLeaveType.includes("cuti") || rawEmpLeaveType.includes("leave") || rawEmpLeaveType.includes("annual")) {
    type = "Cuti";
  } else if (item.leave_type || item.type) {
    type = String(item.leave_type || item.type);
  }

  const empPosition =
    item.employee?.position ||
    item.employee?.job_title ||
    item.employee?.role ||
    item.employee?.jabatan ||
    item.user?.role ||
    item.position ||
    item.jabatan ||
    "Pegawai Akademi";

  return {
    id: String(item.id || Math.random()),
    name: empName,
    ku: empPosition,
    type,
    duration: item.start_date && item.end_date ? durationStr : (item.duration ? `${item.duration} Hari` : durationStr),
    reason: item.reason || item.notes || item.keterangan || item.description || "Tidak ada keterangan tertulis.",
    date: dateStr,
    status,
    documentUrl,
    reviewNotes: rawEmpReviewNotes,
    timestamp,
  };
}
