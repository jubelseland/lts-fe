import { fetchApi } from "@/lib/api/core/api";
import {
  studentLeaveDetailResponseSchema,
  studentLeaveListResponseSchema,
  submitLeavePayloadSchema,
  submitLeaveResponseSchema,
  type SubmitLeavePayload,
} from "./leaves.schemas";

/**
 * Generates a key for one logical submit attempt. The API uses this header to
 * safely de-duplicate retries, while the dashboard/backend remains the source
 * of truth for same-day leave rules and the key's retention window.
 */
export function createLeaveIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `leave-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export const leavesService = {
  listMine: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/leaves", {
      method: "GET",
      requireAuth: true,
    });
    return studentLeaveListResponseSchema.parse(raw);
  },

  getMineById: async (leaveId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/leaves/${encodeURIComponent(leaveId)}`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentLeaveDetailResponseSchema.parse(raw);
  },

  create: async (payload: SubmitLeavePayload, idempotencyKey = createLeaveIdempotencyKey()) => {
    const parsed = submitLeavePayloadSchema.parse(payload);
    const body = new FormData();
    body.append("start_date", parsed.start_date);
    body.append("end_date", parsed.end_date);
    body.append("reason", parsed.reason);
    if (parsed.attachment) body.append("attachment", parsed.attachment);

    const raw = await fetchApi<unknown>("/api/v1/pwa/student/leaves", {
      method: "POST",
      body,
      headers: {
        // Backend requires the standard idempotency header name.
        "Idempotency-Key": idempotencyKey,
      },
      requireAuth: true,
    });
    return submitLeaveResponseSchema.parse(raw);
  },
};
