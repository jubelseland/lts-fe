import { z } from "zod";

const optionalId = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((value) => (value != null ? String(value) : undefined));

const idSchema = z.union([z.string(), z.number()]).transform(String);
const nullableStringSchema = z.string().nullable().optional();

export const teamCoachSchema = z
  .object({
    id: optionalId,
    name: z.string(),
    role: z.string().nullable().optional(),
    photo_url: z.string().nullable().optional(),
  })
  .passthrough();

export const teamPlayerSchema = z
  .object({
    id: idSchema,
    student_id: optionalId,
    name: z.string(),
    position: z.string().nullable().optional(),
    number: z.union([z.string(), z.number()]).nullable().optional(),
    is_captain: z.boolean().optional().default(false),
    is_me: z.boolean().optional().default(false),
    photo_url: z.string().nullable().optional(),
  })
  .passthrough();

export const teamStaffSchema = z
  .object({
    id: z.string(),
    profileId: z.string().optional(),
    employeeId: z.string().optional(),
    name: z.string(),
    role: z.string(),
    roleCode: z.string().nullable().optional(),
    photoUrl: z.string().nullable().optional(),
    licenseNumber: z.string().nullable().optional(),
    startsAt: z.string().nullable().optional(),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean(),
  })
  .passthrough();

export const studentTeamSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    age_class: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    is_active: z.boolean().optional(),
    coach: teamCoachSchema.nullable().optional(),
    coach_name: z.string().nullable().optional(),
    staff: z.array(teamStaffSchema).optional().default([]),
    players: z.array(teamPlayerSchema).optional().default([]),
  })
  .passthrough();

const coachEmployeeSchema = z
  .object({
    id: optionalId,
    full_name: nullableStringSchema,
    photo_path: nullableStringSchema,
    employee_number: nullableStringSchema,
    is_active: z.boolean().optional(),
  })
  .passthrough();

const coachAgeClassSchema = z
  .object({
    name: nullableStringSchema,
    code: nullableStringSchema,
  })
  .passthrough();

const coachTeamRefSchema = z
  .object({
    name: nullableStringSchema,
    age_class: coachAgeClassSchema.nullable().optional(),
  })
  .passthrough();

const coachProfileSchema = z
  .object({
    id: optionalId,
    photo_path: nullableStringSchema,
    license_number: nullableStringSchema,
    employee: coachEmployeeSchema.nullable().optional(),
    teams: z.array(coachTeamRefSchema).optional().default([]),
  })
  .passthrough();

export const coachAssignmentSchema = z
  .object({
    id: optionalId,
    coach_profile_id: optionalId,
    assignment_type: nullableStringSchema,
    assignment_type_code: nullableStringSchema,
    starts_at: nullableStringSchema,
    ends_at: nullableStringSchema,
    coach_profile: coachProfileSchema.nullable().optional(),
  })
  .passthrough();

const ageClassObjectSchema = z
  .object({
    name: nullableStringSchema,
    code: nullableStringSchema,
  })
  .passthrough();

export const studentTeamApiSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    is_active: z.boolean().optional(),
    age_class_id: optionalId,
    age_class: z.union([z.string(), ageClassObjectSchema]).nullable().optional(),
    description: nullableStringSchema,
    coach: teamCoachSchema.nullable().optional(),
    coach_name: nullableStringSchema,
    coach_assignments: z.array(coachAssignmentSchema).optional().default([]),
    players: z.array(teamPlayerSchema).optional(),
  })
  .passthrough();

export const studentTeamApiResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentTeamApiSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentTeamResponseSchema = z
  .object({
    success: z.boolean(),
    message: z.string().optional(),
    data: studentTeamSchema.nullable(),
  })
  .passthrough();

export type TeamCoach = z.infer<typeof teamCoachSchema>;
export type TeamPlayer = z.infer<typeof teamPlayerSchema>;
export type TeamStaff = z.infer<typeof teamStaffSchema>;
export type StudentTeam = z.infer<typeof studentTeamSchema>;
export type StudentTeamResponse = z.infer<typeof studentTeamResponseSchema>;
export type CoachAssignment = z.infer<typeof coachAssignmentSchema>;
export type StudentTeamApi = z.infer<typeof studentTeamApiSchema>;
