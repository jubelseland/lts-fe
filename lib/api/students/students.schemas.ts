import { z } from "zod";
import { formatNik } from "@/lib/utils/format-nik";

export const guardianSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string().nullable().optional(),
    occupation: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    relation: z.string().nullable().optional(),
  })
  .passthrough();

/** Relations a student may add from the PWA (backend `StudentGuardian::RELATIONS`). */
export type StudentGuardianRelation = "father" | "mother" | "guardian";

export const studentProfileSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    tenant_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    user_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    player_number: z.string().nullable().optional(),
    batch_id: z.union([z.string(), z.number()]).nullable().optional().transform((v) => (v != null ? String(v) : undefined)),
    name: z.string().nullable().optional(),
    nickname: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    nationality: z.string().nullable().optional(),
    nationality_code: z.string().nullable().optional(),
    birth_place: z.string().nullable().optional(),
    birth_year: z.union([z.string(), z.number()]).nullable().optional(),
    birthdate: z.string().nullable().optional(),
    gender: z.string().nullable().optional(), // 'Laki-laki'/'Perempuan' atau 'L'/'P'
    gender_code: z.string().nullable().optional(), // 'male' atau 'female'
    religion: z.string().nullable().optional(),
    nik: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .transform((v) => (v != null ? formatNik(v) : undefined)),
    nisn: z.string().nullable().optional(),
    position: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
    photo_path: z.string().nullable().optional(),
    join_date: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    guardians: z.array(guardianSchema).optional().default([]),
  })
  .passthrough();

export type StudentProfile = z.infer<typeof studentProfileSchema>;

export const studentProfileResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentProfileSchema.optional(),
    meta: z.any().nullable().optional(),
  })
  .passthrough();

export type StudentProfileResponse = z.infer<typeof studentProfileResponseSchema>;

export const studentAttendanceItemSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    session_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    training_session_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    student_id: z.union([z.string(), z.number()]).optional().transform((v) => (v != null ? String(v) : undefined)),
    date: z.union([z.string(), z.number()]).optional(),
    attendance_date: z.string().optional(),
    checked_at: z.string().nullable().optional(),
    status: z.string().optional(),
    status_code: z.string().optional(),
    notes: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
    session_title: z.string().nullable().optional(),
    session_name: z.string().nullable().optional(),
    coach_name: z.string().nullable().optional(),
    time: z.string().nullable().optional(),
    training_session: z.any().optional(),
    session: z.any().optional(),
  })
  .passthrough();

export type StudentAttendanceItem = z.infer<typeof studentAttendanceItemSchema>;


export const studentAttendanceSummarySchema = z
  .object({
    hadir: z.number().optional().default(0),
    izin: z.number().optional().default(0),
    sakit: z.number().optional().default(0),
    alpa: z.number().optional().default(0),
  })
  .passthrough();

export type StudentAttendanceSummary = z.infer<typeof studentAttendanceSummarySchema>;
