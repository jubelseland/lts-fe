import { getApiBaseUrl } from "@/lib/auth/config";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import type { LeaveKind, StudentLeave } from "./leaves.schemas";

export type LeaveStatus = "pending" | "approved" | "rejected";

export function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function dateOnly(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 10);
}

function parseUtcDate(value: string | null | undefined) {
  const [year, month, day] = dateOnly(value).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatLeaveDate(value: string | null | undefined, language: "id" | "en") {
  const date = parseUtcDate(value);
  if (!date) return language === "id" ? "Tanggal belum tersedia" : "Date unavailable";

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatLeaveRange(leave: StudentLeave, language: "id" | "en") {
  return `${formatLeaveDate(leave.start_date, language)} — ${formatLeaveDate(leave.end_date, language)}`;
}

export function formatLeaveCreatedAt(value: string | null | undefined, language: "id" | "en") {
  if (!value) return language === "id" ? "Tanggal pengajuan belum tersedia" : "Submission date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return language === "id" ? "Tanggal pengajuan belum tersedia" : "Submission date unavailable";
  }

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getLeaveDuration(leave: StudentLeave) {
  const start = parseUtcDate(leave.start_date);
  const end = parseUtcDate(leave.end_date);
  if (!start || !end) return 1;
  return Math.max(1, Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1);
}

export function getLeaveKind(leave: StudentLeave): LeaveKind {
  const value = `${leave.type ?? ""} ${leave.category ?? ""} ${leave.leave_type ?? ""}`.toLocaleLowerCase("id-ID");
  if (value.includes("sakit") || value.includes("sick")) return "SAKIT";
  if (value.includes("izin") || value.includes("permit")) return "IZIN";

  // Some API responses omit the category. Since attachments are required for
  // sick requests, use the attachment as a safe fallback for those records.
  const attachment = attachmentObject(leave);
  const hasAttachment = Boolean(
    (typeof leave.attachment === "string" && leave.attachment.trim()) ||
      attachment?.url?.trim() ||
      attachment?.path?.trim() ||
      attachment?.name?.trim() ||
      attachment?.original_name?.trim() ||
      leave.attachment_url?.trim() ||
      leave.attachment_path?.trim(),
  );
  if (hasAttachment) return "SAKIT";

  // Keep older records understandable when the category and attachment are
  // both absent but the reason clearly describes sickness.
  const reason = (leave.reason ?? "").toLocaleLowerCase("id-ID");
  if (/\b(sakit|demam|dirawat|dokter|rumah sakit|\brs\b)\b/.test(reason)) return "SAKIT";
  return "IZIN";
}

export function getLeaveStatus(leave: StudentLeave): LeaveStatus {
  const value = `${leave.status_code ?? ""} ${leave.status ?? ""}`.toLocaleLowerCase("id-ID");
  if (["approved", "accepted", "disetujui", "diterima", "verified"].some((item) => value.includes(item))) {
    return "approved";
  }
  if (["rejected", "declined", "ditolak", "denied"].some((item) => value.includes(item))) {
    return "rejected";
  }
  return "pending";
}

export function getLeaveApprover(leave: StudentLeave) {
  if (leave.approver?.trim()) return leave.approver.trim();
  if (leave.coach_name?.trim()) return leave.coach_name.trim();
  if (typeof leave.reviewed_by === "string" && leave.reviewed_by.trim()) return leave.reviewed_by.trim();
  if (leave.reviewed_by && typeof leave.reviewed_by === "object") {
    const reviewedBy = leave.reviewed_by as Record<string, unknown>;
    for (const key of ["name", "full_name", "coach_name"]) {
      const value = reviewedBy[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }
  return null;
}

function attachmentObject(leave: StudentLeave) {
  return leave.attachment && typeof leave.attachment === "object" ? leave.attachment : null;
}

export function getLeaveAttachmentName(leave: StudentLeave) {
  const attachment = attachmentObject(leave);
  const rawPath =
    leave.attachment_name ||
    leave.original_name ||
    attachment?.original_name ||
    attachment?.name ||
    (typeof leave.attachment === "string" ? leave.attachment : null) ||
    leave.attachment_path;

  if (!rawPath) return "Bukti pengajuan";
  return rawPath.replace(/\\/g, "/").split("/").pop()?.split("?")[0] || "Bukti pengajuan";
}

export function getLeaveAttachmentMime(leave: StudentLeave) {
  return leave.mime_type || attachmentObject(leave)?.mime_type || "";
}

export function getLeaveAttachmentUrl(leave: StudentLeave) {
  const attachment = attachmentObject(leave);
  const raw =
    leave.attachment_url ||
    attachment?.url ||
    attachment?.path ||
    leave.attachment_path ||
    (typeof leave.attachment === "string" ? leave.attachment : null);

  if (!raw?.trim()) return null;
  const value = raw.trim();
  if (/^(https?:|blob:|data:)/i.test(value)) return value;

  const baseUrl = getApiBaseUrl();
  const normalizedPath = value.replace(/^\/+/, "");
  if (normalizedPath.startsWith("storage/") || normalizedPath.startsWith("api/")) {
    return `${baseUrl}/${normalizedPath}`;
  }
  return `${baseUrl}/storage/${normalizedPath}`;
}

/**
 * Signed object-storage URLs may return `Content-Disposition: attachment`.
 * Route the preview through our same-origin media handler so PDFs/images are
 * rendered inline instead of triggering a browser download.
 */
export function getLeaveAttachmentPreviewUrl(leave: StudentLeave) {
  const attachmentUrl = getLeaveAttachmentUrl(leave);
  if (!attachmentUrl || /^(blob:|data:)/i.test(attachmentUrl)) return attachmentUrl;
  return toPwaMediaUrl(attachmentUrl);
}

export function isLeaveAttachmentPdf(leave: StudentLeave) {
  const mime = getLeaveAttachmentMime(leave).toLocaleLowerCase();
  const name = getLeaveAttachmentName(leave).toLocaleLowerCase();
  return mime.includes("pdf") || name.endsWith(".pdf");
}
