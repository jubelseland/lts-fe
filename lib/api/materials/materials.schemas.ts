import { z } from "zod";

export const trainingMaterialSchema = z
  .object({
    id: z.string(),
    session_id: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    objective: z.string().nullable().optional(),
    focus: z.string().nullable().optional(),
    duration_minutes: z.number().nullable().optional(),
    steps: z.array(z.string()).default([]),
    equipment: z.array(z.string()).optional().default([]),
    notes: z.string().nullable().optional(),
  })
  .passthrough();

export const trainingMaterialResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: trainingMaterialSchema.nullable(),
});

export type TrainingMaterial = z.infer<typeof trainingMaterialSchema>;
export type TrainingMaterialResponse = z.infer<typeof trainingMaterialResponseSchema>;

export type MaterialSessionHint = {
  title?: string | null;
};
