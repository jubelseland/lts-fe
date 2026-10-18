import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);

export const injuryCategoryValueSchema = z.enum([
  "Cedera lutut / ACL",
  "Cedera kaki",
  "Cedera paha / hamstring",
  "Cedera kepala / benturan",
  "Cedera bahu / tangan",
  "Cedera lainnya",
]);

export const injuryImageFileSchema = z
  .instanceof(File, { message: "Foto cedera tidak valid." })
  .refine((file) => file.size <= 2 * 1024 * 1024, "Ukuran foto maksimal 2 MB.")
  .refine(
    (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    "Format foto harus JPG, PNG, atau WEBP.",
  );

export const submitInjuryPayloadSchema = z.object({
  category: injuryCategoryValueSchema,
  detail: z.string().trim().min(1, "Kronologi atau keluhan wajib diisi."),
  image: injuryImageFileSchema.nullable().optional(),
});

export const studentInjurySchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.nullable().optional(),
    student_id: idSchema.nullable().optional(),
    category: z.string().trim().min(1),
    detail: z.string().nullable().optional().transform((value) => value?.trim() ?? ""),
    status: z.string().nullable().optional(),
    status_code: z.string().nullable().optional(),
    reviewed_by: z.unknown().nullable().optional(),
    reviewed_at: z.string().nullable().optional(),
    review_note: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
    image_path: z.string().nullable().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
  })
  .passthrough();

export const studentInjuryListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentInjurySchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentInjuryDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentInjurySchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const submitInjuryResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.union([studentInjurySchema, z.array(studentInjurySchema)]).nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const injuryCategoryIdSchema = z.enum([
  "lutut",
  "engkel",
  "paha",
  "kepala",
  "bahu",
  "lainnya",
]);

export const injurySeveritySchema = z.enum(["ringan", "sedang", "berat"]);

export const injuryFormSchema = submitInjuryPayloadSchema.extend({
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal kejadian wajib dipilih."),
  severity: injurySeveritySchema,
});

export const injuryStatusSchema = z.enum([
  "pending",
  "reviewed",
  "recovering",
  "recovered",
  "rejected",
]);

export const injuryReferralSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["RS Olahraga", "Fisioterapi", "Klinik Umum"]),
  distance: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  specialty: z.string().optional(),
});

export const injuryRecommendationSchema = z.object({
  note: z.string(),
  coach_name: z.string(),
  created_at: z.string(),
  referrals: z.array(injuryReferralSchema).optional().default([]),
});

export const injuryReportSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  student_name: z.string(),
  student_class: z.string(),
  student_avatar: z.string().nullable().optional(),
  category_id: injuryCategoryIdSchema,
  occurred_on: z.string(),
  severity: injurySeveritySchema,
  description: z.string(),
  can_train: z.boolean(),
  status: injuryStatusSchema,
  recommendation: injuryRecommendationSchema.nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
}).passthrough();

export const injuryListResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.array(injuryReportSchema),
});

export const injuryMutationResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: injuryReportSchema,
});

export const createInjuryPayloadSchema = z.object({
  student_id: z.string(),
  student_name: z.string(),
  student_class: z.string().optional(),
  student_avatar: z.string().nullable().optional(),
  category_id: injuryCategoryIdSchema,
  occurred_on: z.string().min(1),
  severity: injurySeveritySchema,
  description: z.string().trim().min(1),
  can_train: z.boolean(),
});

export const recommendInjuryPayloadSchema = z.object({
  note: z.string().trim().min(1),
  coach_name: z.string().optional(),
  referrals: z.array(injuryReferralSchema).optional(),
});

export type InjuryCategoryId = z.infer<typeof injuryCategoryIdSchema>;
export type InjuryCategoryValue = z.infer<typeof injuryCategoryValueSchema>;
export type InjuryImageFile = z.infer<typeof injuryImageFileSchema>;
export type SubmitInjuryPayload = z.infer<typeof submitInjuryPayloadSchema>;
export type StudentInjury = z.infer<typeof studentInjurySchema>;
export type StudentInjuryListResponse = z.infer<typeof studentInjuryListResponseSchema>;
export type StudentInjuryDetailResponse = z.infer<typeof studentInjuryDetailResponseSchema>;
export type SubmitInjuryResponse = z.infer<typeof submitInjuryResponseSchema>;
export type InjurySeverity = z.infer<typeof injurySeveritySchema>;
export type InjuryFormValues = z.infer<typeof injuryFormSchema>;
export type InjuryStatus = z.infer<typeof injuryStatusSchema>;
export type InjuryReferral = z.infer<typeof injuryReferralSchema>;
export type InjuryRecommendation = z.infer<typeof injuryRecommendationSchema>;
export type InjuryReport = z.infer<typeof injuryReportSchema>;
export type InjuryListResponse = z.infer<typeof injuryListResponseSchema>;
export type InjuryMutationResponse = z.infer<typeof injuryMutationResponseSchema>;
export type CreateInjuryPayload = z.infer<typeof createInjuryPayloadSchema>;
export type RecommendInjuryPayload = z.infer<typeof recommendInjuryPayloadSchema>;
