import { z } from "zod";

const documentIdSchema = z.union([z.string(), z.number()]).nullable().optional();
const requiredDocumentIdSchema = z.union([z.string(), z.number()]);

const localizedDocumentLabelsSchema = z
  .object({
    id: z.string().optional(),
    en: z.string().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const studentDocumentTypeSchema = z
  .object({
    document_type_code: z.string().min(1),
    document_type: z.string().nullable().optional(),
    document_type_labels: localizedDocumentLabelsSchema,
    is_uploaded: z.boolean().nullable().optional().transform((value) => value ?? false),
    document_id: documentIdSchema,
  })
  .passthrough();

export const studentDocumentTypesResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentDocumentTypeSchema).nullable().transform((value) => value ?? []).default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentDocumentSchema = z
  .object({
    id: requiredDocumentIdSchema,
    document_type_code: z.string().nullable().optional(),
    document_type: z.string().nullable().optional(),
    document_type_labels: localizedDocumentLabelsSchema,
    file_path: z.string().nullable().optional(),
    original_name: z.string().nullable().optional(),
    mime_type: z.string().nullable().optional(),
    file_size: z.number().nullable().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
  })
  .passthrough();

export const studentDocumentsResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentDocumentSchema).nullable().transform((value) => value ?? []).default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentDocumentDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentDocumentSchema.nullable().transform((value) => value ?? null).default(null),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentDocumentUploadResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.unknown().nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type StudentDocumentType = z.infer<typeof studentDocumentTypeSchema>;
export type StudentDocumentTypesResponse = z.infer<typeof studentDocumentTypesResponseSchema>;
export type StudentDocument = z.infer<typeof studentDocumentSchema>;
export type StudentDocumentsResponse = z.infer<typeof studentDocumentsResponseSchema>;
export type StudentDocumentDetailResponse = z.infer<typeof studentDocumentDetailResponseSchema>;
export type StudentDocumentUploadResponse = z.infer<typeof studentDocumentUploadResponseSchema>;
