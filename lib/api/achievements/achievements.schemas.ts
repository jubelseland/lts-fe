import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform((v) => String(v));

export const achievementTypeSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    is_active: z.boolean().optional(),
  })
  .passthrough();

export const achievementSquadSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    code: z.string().nullable().optional(),
    age_class_id: z.union([z.string(), z.number()]).nullable().optional(),
  })
  .passthrough();

export const studentAchievementSchema = z
  .object({
    id: idSchema,
    tenant_id: z.union([z.string(), z.number()]).nullable().optional(),
    student_id: z.union([z.string(), z.number()]).nullable().optional(),
    achievement_type_id: z.union([z.string(), z.number()]).nullable().optional(),
    title: z.string(),
    level: z.string().nullable().optional(),
    organizer: z.string().nullable().optional(),
    achievement_date: z.string().nullable().optional(),
    rank: z.string().nullable().optional(),
    certificate_path: z.string().nullable().optional(),
    certificate_url: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    type: z.string().nullable().optional(),
    type_code: z.string().nullable().optional(),
    squad_id: z.union([z.string(), z.number()]).nullable().optional(),
    location: z.string().nullable().optional(),
    achievement_type: achievementTypeSchema.nullable().optional(),
    squad: achievementSquadSchema.nullable().optional(),
  })
  .passthrough();

export const studentAchievementListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentAchievementSchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentAchievementDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentAchievementSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type AchievementTypeRef = z.infer<typeof achievementTypeSchema>;
export type AchievementSquad = z.infer<typeof achievementSquadSchema>;
export type StudentAchievement = z.infer<typeof studentAchievementSchema>;
export type StudentAchievementListResponse = z.infer<typeof studentAchievementListResponseSchema>;
export type StudentAchievementDetailResponse = z.infer<
  typeof studentAchievementDetailResponseSchema
>;
