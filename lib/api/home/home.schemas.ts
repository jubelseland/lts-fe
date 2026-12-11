import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);

export const localizedTextSchema = z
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

const nullableText = z.string().nullable().optional();

export const ssbProfileSchema = z
  .object({
    name: z.string().nullable().optional(),
    image: z.string().nullable().optional(),
    academy: z
      .object({
        id: nullableText,
        owner_name: nullableText,
        founded_at: nullableText,
        short_name: nullableText,
        official_nickname: nullableText,
        description: nullableText,
      })
      .passthrough()
      .nullable()
      .optional(),
    address: z
      .object({
        full: nullableText,
        email: nullableText,
        province: nullableText,
        city: nullableText,
        district: nullableText,
        postal_code: nullableText,
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

export const adminContactSchema = z
  .object({
    name: z.string().nullable().optional(),
    number: z.union([z.string(), z.number()]).transform(String),
  })
  .passthrough();

export const adminContactsResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(adminContactSchema).nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const ssbProfileResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: ssbProfileSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const homeBannerSchema = z
  .object({
    id: idSchema,
    tenant_id: z.union([z.string(), z.number()]).transform(String).optional(),
    image_path: z.string().nullable().optional(),
    description: localizedTextSchema,
    sort_order: z.coerce.number().optional().default(0),
    is_active: z.boolean().optional().default(true),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
  })
  .passthrough();

export const homeBannerResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(homeBannerSchema).default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const homeBannerDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: homeBannerSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

const announcementTargetDescriptorSchema = z
  .object({
    id: idSchema.optional(),
    type: z.string().nullable().optional(),
    target_type: z.string().nullable().optional(),
    target: z.string().nullable().optional(),
    target_id: z.union([z.string(), z.number()]).nullable().optional(),
    role: z.string().nullable().optional(),
    target_role: z.string().nullable().optional(),
    value: z.union([z.string(), z.number()]).nullable().optional(),
    target_value: z.union([z.string(), z.number()]).nullable().optional(),
    name: z.string().nullable().optional(),
  })
  .passthrough();

export const announcementTargetSchema = z.union([
  z.string(),
  announcementTargetDescriptorSchema,
]);

export const announcementTargetCollectionSchema = z
  .union([
    announcementTargetSchema,
    z.array(announcementTargetSchema),
  ])
  .nullable()
  .optional();

export const announcementSchema = z
  .object({
    id: idSchema,
    title: localizedTextSchema,
    content: localizedTextSchema,
    attachment_path: z.string().nullable().optional(),
    published_at: z.string().nullable().optional(),
    expires_at: z.string().nullable().optional(),
    target: announcementTargetCollectionSchema,
    targets: z.array(announcementTargetSchema).nullable().optional(),
  })
  .passthrough();

export const announcementListMetaSchema = z
  .object({
    current_page: z.number().optional(),
    per_page: z.number().optional(),
    total: z.number().optional(),
    last_page: z.number().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const announcementListLinksSchema = z
  .object({
    first: z.string().nullable().optional(),
    last: z.string().nullable().optional(),
    prev: z.string().nullable().optional(),
    next: z.string().nullable().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const announcementListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(announcementSchema).default([]),
    meta: announcementListMetaSchema,
    links: announcementListLinksSchema,
  })
  .passthrough();

export const announcementDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: announcementSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const announcementListParamsSchema = z.object({
  page: z.number().int().positive().optional(),
  per_page: z.number().int().positive().optional(),
});

export type SsbProfile = z.infer<typeof ssbProfileSchema>;
export type AdminContact = z.infer<typeof adminContactSchema>;
export type SsbProfileResponse = z.infer<typeof ssbProfileResponseSchema>;
export type HomeBanner = z.infer<typeof homeBannerSchema>;
export type HomeBannerResponse = z.infer<typeof homeBannerResponseSchema>;
export type HomeBannerDetailResponse = z.infer<typeof homeBannerDetailResponseSchema>;
export type Announcement = z.infer<typeof announcementSchema>;
export type AnnouncementTarget = z.infer<typeof announcementTargetSchema>;
export type AnnouncementListResponse = z.infer<typeof announcementListResponseSchema>;
export type AnnouncementDetailResponse = z.infer<typeof announcementDetailResponseSchema>;
export type AnnouncementListParams = z.infer<typeof announcementListParamsSchema>;
