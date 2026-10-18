import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);
const nullableStringSchema = z.string().nullable().optional();

export const leaveKindSchema = z.enum(["SAKIT", "IZIN"]);

export const leaveAttachmentSchema = z
  .object({
    url: nullableStringSchema,
    path: nullableStringSchema,
    name: nullableStringSchema,
    original_name: nullableStringSchema,
    mime_type: nullableStringSchema,
  })
  .passthrough();

export const studentLeaveSchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.nullable().optional(),
    student_id: idSchema.nullable().optional(),
    type: nullableStringSchema,
    category: nullableStringSchema,
    leave_type: nullableStringSchema,
    start_date: z.string(),
    end_date: z.string(),
    reason: z.string().nullable().optional().transform((value) => value?.trim() ?? ""),
    attachment: z.union([z.string(), leaveAttachmentSchema]).nullable().optional(),
    attachment_url: nullableStringSchema,
    attachment_path: nullableStringSchema,
    attachment_name: nullableStringSchema,
    original_name: nullableStringSchema,
    mime_type: nullableStringSchema,
    status: nullableStringSchema,
    status_code: nullableStringSchema,
    approver: nullableStringSchema,
    coach_name: nullableStringSchema,
    reviewed_by: z.unknown().nullable().optional(),
    reviewed_at: nullableStringSchema,
    review_note: nullableStringSchema,
    created_at: nullableStringSchema,
    updated_at: nullableStringSchema,
  })
  .passthrough();

export const studentLeaveListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentLeaveSchema).nullable().optional().transform((value) => value ?? []),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentLeaveDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentLeaveSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const submitLeaveResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.union([studentLeaveSchema, z.array(studentLeaveSchema)]).nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const leaveAttachmentFileSchema = z
  .instanceof(File, { message: "Bukti izin wajib dilampirkan." })
  .refine((file) => file.size <= 2 * 1024 * 1024, "Ukuran lampiran maksimal 2 MB.")
  .refine(
    (file) => ["image/jpeg", "image/png", "application/pdf"].includes(file.type),
    "Format lampiran harus JPG, PNG, atau PDF.",
  );

export const leaveFormSchema = z
  .object({
    kind: leaveKindSchema,
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mulai wajib dipilih."),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal selesai wajib dipilih."),
    reason: z
      .string()
      .trim()
      .min(10, "Ceritakan alasan izin minimal 10 karakter.")
      .max(500, "Alasan izin maksimal 500 karakter."),
    attachment: leaveAttachmentFileSchema.nullable().optional(),
  })
  .refine((value) => value.end_date >= value.start_date, {
    path: ["end_date"],
    message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
  })
  .refine((value) => value.kind === "IZIN" || value.attachment instanceof File, {
    path: ["attachment"],
    message: "Bukti surat wajib dilampirkan untuk pengajuan sakit.",
  });

export const submitLeavePayloadSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().min(10).max(500),
  attachment: leaveAttachmentFileSchema.nullable().optional(),
});

export type LeaveKind = z.infer<typeof leaveKindSchema>;
export type StudentLeave = z.infer<typeof studentLeaveSchema>;
export type SubmitLeavePayload = z.infer<typeof submitLeavePayloadSchema>;
