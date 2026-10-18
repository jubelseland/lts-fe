import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);
const nullableStringSchema = z.string().nullable().optional();
const nullableBooleanSchema = z.boolean().nullable().optional();

export const notificationStatusFilterSchema = z.enum(["all", "unread", "read"]);

const localizedTextSchema = z
  .union([
    z.string(),
    z
      .object({
        id: z.string().nullable().optional(),
        en: z.string().nullable().optional(),
      })
      .passthrough(),
  ])
  .nullable()
  .optional();

export const pwaNotificationSchema = z
  .object({
    id: idSchema,
    title: localizedTextSchema,
    body: localizedTextSchema,
    message: localizedTextSchema,
    content: localizedTextSchema,
    description: localizedTextSchema,
    type: nullableStringSchema,
    category: nullableStringSchema,
    notification_type: nullableStringSchema,
    kind: nullableStringSchema,
    link: nullableStringSchema,
    url: nullableStringSchema,
    action_url: nullableStringSchema,
    action_label: localizedTextSchema,
    cta_label: localizedTextSchema,
    status: nullableStringSchema,
    is_read: nullableBooleanSchema,
    read_at: nullableStringSchema,
    created_at: nullableStringSchema,
    updated_at: nullableStringSchema,
    data: z.unknown().nullable().optional(),
  })
  .passthrough();

function asNotificationArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];

  const record = value as Record<string, unknown>;
  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.notifications)) return record.notifications;
  if (Array.isArray(record.items)) return record.items;
  return [];
}

export const notificationListMetaSchema = z
  .object({
    current_page: z.number().optional(),
    per_page: z.number().optional(),
    total: z.number().optional(),
    last_page: z.number().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const notificationListLinksSchema = z
  .object({
    first: z.string().nullable().optional(),
    last: z.string().nullable().optional(),
    prev: z.string().nullable().optional(),
    next: z.string().nullable().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const notificationListParamsSchema = z.object({
  status: notificationStatusFilterSchema.optional(),
  page: z.number().int().positive().optional(),
  per_page: z.number().int().positive().optional(),
});

export const notificationListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.unknown().nullable().optional(),
    meta: notificationListMetaSchema,
    links: notificationListLinksSchema,
  })
  .passthrough()
  .transform((payload) => ({
    ...payload,
    data: asNotificationArray(payload.data ?? payload).flatMap((item) => {
      const parsed = pwaNotificationSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
    meta: payload.meta ?? null,
    links: payload.links ?? null,
  }));

export const notificationUnreadCountResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z
      .object({
        unread_count: z.number().optional().default(0),
      })
      .passthrough()
      .nullable()
      .optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const notificationMutationResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z
      .object({
        updated_count: z.number().optional(),
        deleted_count: z.number().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type NotificationStatusFilter = z.infer<typeof notificationStatusFilterSchema>;
export type NotificationListParams = z.infer<typeof notificationListParamsSchema>;
export type NotificationListMeta = z.infer<typeof notificationListMetaSchema>;
export type NotificationListLinks = z.infer<typeof notificationListLinksSchema>;
export type PwaNotification = z.infer<typeof pwaNotificationSchema>;
export type NotificationListResponse = z.infer<typeof notificationListResponseSchema>;
export type NotificationUnreadCountResponse = z.infer<typeof notificationUnreadCountResponseSchema>;
export type NotificationMutationResponse = z.infer<typeof notificationMutationResponseSchema>;
