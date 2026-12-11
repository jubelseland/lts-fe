import { fetchApi } from "@/lib/api/core/api";
import { guardedFetch } from "@/lib/subscription/guard";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  startStudentBillPaymentResponseSchema,
  studentBillDetailResponseSchema,
  studentBillListResponseSchema,
  studentBillPaymentsResponseSchema,
  studentBillReceiptJsonSchema,
  studentBillQrisQuoteResponseSchema,
  studentBillsSummaryResponseSchema,
  studentPaymentProofListResponseSchema,
  studentPaymentProofResponseSchema,
  studentPaymentHistoryResponseSchema,
  studentPaymentMethodsResponseSchema,
  type StudentBillReceipt,
} from "./payments.schemas";

export interface StudentBillDownload {
  blob: Blob;
  fileName: string;
  mimeType: string;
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
    "text/html": ".html",
  };
  return extensions[normalized] || "";
}

function resolveDownloadFileName(
  disposition: string | null,
  billId: string,
  mimeType: string,
) {
  const candidate = fileNameFromDisposition(disposition) || `kwitansi-${billId}`;
  if (/\.[a-z0-9]{2,8}$/i.test(candidate)) return candidate;
  return `${candidate}${extensionForMimeType(mimeType)}`;
}

function authHeaders(accept: string) {
  const headers: Record<string, string> = { Accept: accept };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  const actor = usePwaUserStore.getState().user?.active_actor;
  if (actor) headers["X-Active-Actor"] = actor;
  return headers;
}

async function downloadErrorMessage(response: Response, fallback: string) {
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

export const paymentsService = {
  listBills: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/bills", {
      method: "GET",
      requireAuth: true,
    });
    return studentBillListResponseSchema.parse(raw);
  },

  getBill: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentBillDetailResponseSchema.parse(raw);
  },

  getSummary: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/bills/summary", {
      method: "GET",
      requireAuth: true,
    });
    return studentBillsSummaryResponseSchema.parse(raw);
  },

  listBillPayments: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payments`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentBillPaymentsResponseSchema.parse(raw);
  },

  listPaymentHistory: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/payment-history", {
      method: "GET",
      requireAuth: true,
    });
    return studentPaymentHistoryResponseSchema.parse(raw);
  },

  listPaymentMethods: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/payment-methods", {
      method: "GET",
      requireAuth: true,
    });
    return studentPaymentMethodsResponseSchema.parse(raw);
  },

  getBillQrisQuote: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payment-quote`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentBillQrisQuoteResponseSchema.parse(raw);
  },

  listPaymentProofs: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payment-proofs`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentPaymentProofListResponseSchema.parse(raw);
  },

  submitPaymentProof: async (billId: string, formData: FormData) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payment-proofs`,
      {
        method: "POST",
        body: formData,
        requireAuth: true,
      },
    );
    return studentPaymentProofResponseSchema.parse(raw);
  },

  startStudentBillPayment: async (billId: string, idempotencyKey: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payment`,
      {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ payment_method: "btn_va" }),
        requireAuth: true,
      },
    );
    return startStudentBillPaymentResponseSchema.parse(raw);
  },

  getReceipt: async (billId: string): Promise<StudentBillReceipt> => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/receipt`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    const parsed = studentBillReceiptJsonSchema.parse(raw);
    if (!parsed.data) {
      throw new Error(parsed.message?.trim() || "Kwitansi tidak dapat dimuat.");
    }
    return parsed.data;
  },

  downloadReceipt: async (
    billId: string,
    downloadUrl?: string | null,
  ): Promise<StudentBillDownload> => {
    const usableId = billId.trim();
    if (!usableId || usableId === "undefined" || usableId === "null") {
      throw new Error("Tagihan kwitansi tidak valid.");
    }

    const receipt = downloadUrl?.trim() ? null : await paymentsService.getReceipt(usableId);
    const resolvedId = receipt?.bill?.id?.trim() || usableId;
    const response = await guardedFetch(`/api/pwa-receipt/${encodeURIComponent(resolvedId)}`, {
      method: "GET",
      cache: "no-store",
      headers: authHeaders("application/pdf,application/octet-stream"),
    });

    if (!response.ok) {
      if (response.status === 401) {
        tokenStore.clear();
        usePwaUserStore.getState().clearSession();
      }
      throw new Error(await downloadErrorMessage(response, "Kwitansi gagal diunduh."));
    }

    const contentType = response.headers.get("content-type") || "application/pdf";
    if (contentType.includes("application/json") || contentType.includes("text/html")) {
      throw new Error(
        await downloadErrorMessage(response, "Server tidak mengirimkan berkas PDF kwitansi yang valid."),
      );
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error("Berkas kwitansi kosong dan tidak dapat diunduh.");
    }

    const invoice = receipt?.invoice_number || receipt?.receipt_number || resolvedId;
    return {
      blob,
      mimeType: "application/pdf",
      fileName: resolveDownloadFileName(
        response.headers.get("content-disposition"),
        invoice,
        "application/pdf",
      ),
    };
  },
};
