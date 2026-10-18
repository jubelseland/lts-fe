import { fetchApi } from "@/lib/api/core/api";
import {
  notificationListParamsSchema,
  notificationListResponseSchema,
  notificationMutationResponseSchema,
  notificationUnreadCountResponseSchema,
  type NotificationListParams,
} from "./notifications.schemas";

function listPath(params: NotificationListParams = {}) {
  const parsed = notificationListParamsSchema.parse(params);
  const search = new URLSearchParams();
  search.set("page", String(parsed.page ?? 1));
  search.set("per_page", String(parsed.per_page ?? 15));
  if (parsed.status && parsed.status !== "all") {
    search.set("status", parsed.status);
  }
  return `/api/v1/pwa/notifications?${search.toString()}`;
}

export const notificationsService = {
  list: async (params: NotificationListParams = {}) => {
    const raw = await fetchApi<unknown>(listPath(params), {
      method: "GET",
      requireAuth: true,
    });
    return notificationListResponseSchema.parse(raw);
  },

  unreadCount: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/notifications/unread-count", {
      method: "GET",
      requireAuth: true,
    });
    return notificationUnreadCountResponseSchema.parse(raw);
  },

  markRead: async (notificationId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/notifications/${encodeURIComponent(notificationId)}/read`,
      {
        method: "POST",
        requireAuth: true,
      },
    );
    return notificationMutationResponseSchema.parse(raw);
  },

  markAllRead: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/notifications/read-all", {
      method: "POST",
      requireAuth: true,
    });
    return notificationMutationResponseSchema.parse(raw);
  },

  remove: async (notificationId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/notifications/${encodeURIComponent(notificationId)}`,
      {
        method: "DELETE",
        requireAuth: true,
      },
    );
    return notificationMutationResponseSchema.parse(raw);
  },

  removeAll: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/notifications", {
      method: "DELETE",
      requireAuth: true,
    });
    return notificationMutationResponseSchema.parse(raw);
  },
};
