import { z } from "zod";
import { formatNik } from "@/lib/utils/format-nik";

export const squadStudentSchema = z
  .object({
    id: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .transform((v) => (v != null ? String(v) : undefined)),
    tenant_id: z.union([z.string(), z.number()]).nullable().optional(),
    user_id: z.union([z.string(), z.number()]).nullable().optional(),
    nik: z
      .union([z.string(), z.number()])
      .nullable()
      .optional()
      .transform((v) => (v != null ? formatNik(v) : undefined)),
    nisn: z.string().nullable().optional(),
    name: z.string(),
    birth_date: z.string().nullable().optional(),
    birth_place: z.string().nullable().optional(),
    age: z.number().nullable().optional(),
    religion: z.string().nullable().optional(),
    religion_code: z.string().nullable().optional(),
    gender: z.string().nullable().optional(),
    gender_code: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    photo_path: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
    join_date: z.string().nullable().optional(),
    registration_status: z.string().nullable().optional(),
    registration_status_code: z.string().nullable().optional(),
    player_status: z.string().nullable().optional(),
    player_status_code: z.string().nullable().optional(),
  })
  .passthrough();

export const squadStudentListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(squadStudentSchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type SquadStudent = z.infer<typeof squadStudentSchema>;
export type SquadStudentListResponse = z.infer<typeof squadStudentListResponseSchema>;
