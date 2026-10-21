import { fetchApi } from "@/lib/api/core/api";
import { getApiBaseUrl, getBrowserApiOrigin } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  studentReportDetailResponseSchema,
  studentReportListResponseSchema,
} from "./reports.schemas";

export interface StudentReportDownload {
  blob: Blob;
  fileName: string;
}

function sanitizeFileName(value: string) {
  const lastSegment = value.replace(/\\/g, "/").split("/").pop() || "";
  return lastSegment
    .replace(/[<>:"|?*]/g, "-")
    .replace(/[\r\n]/g, "")
    .trim();
}

function fileNameFromDisposition(disposition: string | null) {
  if (!disposition) return null;

  const encodedMatch = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return sanitizeFileName(decodeURIComponent(encodedMatch[1].replace(/^"|"$/g, "")));
    } catch {
      // Fall through to the basic filename value.
    }
  }

  const basicMatch = disposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  const value = basicMatch?.[1] || basicMatch?.[2];
  return value ? sanitizeFileName(value) : null;
}

function extensionForMimeType(mimeType: string) {
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase();
  const extensions: Record<string, string> = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
  };
  return extensions[normalized] || "";
}

function resolveDownloadFileName(
  disposition: string | null,
  originalName: string | null | undefined,
  reportId: string,
  mimeType: string,
) {
  const candidate =
    fileNameFromDisposition(disposition) ||
    (originalName ? sanitizeFileName(originalName) : "") ||
    `raport-${reportId}`;

  if (/\.[a-z0-9]{2,8}$/i.test(candidate)) return candidate;
  return `${candidate}${extensionForMimeType(mimeType)}`;
}

async function downloadErrorMessage(response: Response) {
  const fallback = "Raport gagal diunduh.";
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      const payload = (await response.json()) as { message?: unknown };
      if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message;
      }
    } catch {
      return fallback;
    }
  }

  return fallback;
}

export const reportsService = {
  listMine: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/reports", {
      method: "GET",
      requireAuth: true,
    });
    return studentReportListResponseSchema.parse(raw);
  },

  getById: async (reportId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/reports/${encodeURIComponent(reportId)}`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentReportDetailResponseSchema.parse(raw);
  },

  download: async (
    reportId: string,
    originalName?: string | null,
  ): Promise<StudentReportDownload> => {
    const token = tokenStore.get();
    const origin = getBrowserApiOrigin();
    const primaryUrl = `${origin}/api/v1/pwa/student/reports/${encodeURIComponent(reportId)}/download`;
    const headers = {
      Accept: "application/pdf,image/*,application/octet-stream,*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    let response: Response;
    try {
      response = await fetch(primaryUrl, {
        method: "GET",
        headers,
      });
    } catch {
      if (!origin) {
        try {
          response = await fetch(
            `${getApiBaseUrl()}/api/v1/pwa/student/reports/${encodeURIComponent(reportId)}/download`,
            {
              method: "GET",
              headers,
            },
          );
        } catch {
          throw new Error("Tidak dapat terhubung ke server untuk mengunduh raport. Pastikan koneksi internet aktif.");
        }
      } else {
        throw new Error("Tidak dapat terhubung ke server untuk mengunduh raport. Pastikan koneksi internet aktif.");
      }
    }

    if (!response.ok) {
      if (response.status === 401) {
        usePwaUserStore.getState().clearSession();
      }
      throw new Error(await downloadErrorMessage(response));
    }

    const contentType = response.headers.get("content-type") || "application/octet-stream";
    if (contentType.includes("application/json") || contentType.includes("text/html")) {
      throw new Error("Server tidak mengirimkan berkas raport yang valid.");
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error("Berkas raport kosong dan tidak dapat diunduh.");
    }

    return {
      blob,
      fileName: resolveDownloadFileName(
        response.headers.get("content-disposition"),
        originalName,
        reportId,
        contentType || blob.type,
      ),
    };
  },
};
