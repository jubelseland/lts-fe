import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);
const nullableIdSchema = idSchema.nullable().optional();
const nullableStringSchema = z.string().nullable().optional();

export const trainingPeriodSchema = z
  .object({
    id: idSchema,
    tenant_id: nullableIdSchema,
    name: z.string().trim().min(1),
    start_date: nullableStringSchema,
    end_date: nullableStringSchema,
    is_active: z.boolean().optional(),
    created_at: nullableStringSchema,
    updated_at: nullableStringSchema,
  })
  .passthrough();

export const studentReportSchema = z
  .object({
    id: idSchema,
    tenant_id: nullableIdSchema,
    student_id: nullableIdSchema,
    training_period_id: nullableIdSchema,
    average_score: z.union([z.string(), z.number()]).nullable().optional(),
    file_path: nullableStringSchema,
    original_name: nullableStringSchema,
    mime_type: nullableStringSchema,
    file_size: z.union([z.string(), z.number()]).nullable().optional(),
    uploaded_by: nullableIdSchema,
    created_at: nullableStringSchema,
    updated_at: nullableStringSchema,
    training_period: trainingPeriodSchema.nullable().optional(),
  })
  .passthrough();

export const studentReportListResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string(),
    data: z.array(studentReportSchema).nullable().optional().transform((value) => value ?? []),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentReportDetailResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string(),
    data: studentReportSchema.nullable(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type StudentReport = z.infer<typeof studentReportSchema>;
export type StudentReportListResponse = z.infer<typeof studentReportListResponseSchema>;
export type StudentReportDetailResponse = z.infer<typeof studentReportDetailResponseSchema>;

