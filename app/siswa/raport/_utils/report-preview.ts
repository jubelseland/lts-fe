import type { StudentReport } from "@/lib/api/reports/reports.schemas";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

export type ReportPreviewKind = "image" | "pdf" | "unsupported";

export function getReportPreviewKind(report: StudentReport): ReportPreviewKind {
  const mimeType = (report.mime_type || "").toLowerCase();
  let fileName = (report.original_name || "").toLowerCase();

  if (!fileName && report.file_path) {
    try {
      fileName = new URL(report.file_path).pathname.toLowerCase();
    } catch {
      fileName = report.file_path.toLowerCase().split("?")[0] || "";
    }
  }

  if (mimeType.startsWith("image/") || /\.(jpe?g|png|webp|gif|svg)$/i.test(fileName)) {
    return "image";
  }
  if (mimeType.includes("pdf") || fileName.endsWith(".pdf")) return "pdf";
  return "unsupported";
}

export function getReportPreviewUrl(report: StudentReport | null | undefined) {
  const rawUrl = report?.file_path?.trim();
  if (!rawUrl) return null;

  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return toPwaMediaUrl(rawUrl);
  } catch {
    return toPwaMediaUrl(rawUrl) || null;
  }
}

export function mergeReportDetail(
  summary: StudentReport | undefined,
  detail: StudentReport | null | undefined,
) {
  if (!summary) return detail ?? null;
  if (!detail) return summary;

  return {
    ...summary,
    ...detail,
    training_period: detail.training_period ?? summary.training_period,
  } satisfies StudentReport;
}
