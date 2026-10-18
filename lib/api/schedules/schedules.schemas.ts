import { z } from "zod";

export const batchSchema = z.object({
  id: z.string(),
  name: z.string(),
  age_category: z.string().nullable().optional(),
});

export const coachSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const scheduleSchema = z.object({
  id: z.string(),
  batch_id: z.string(),
  batch: batchSchema.optional(),
  coach_id: z.string(),
  coach: coachSchema.optional(),
  session_date: z.string(),
  start_time: z.string(),
  end_time: z.string(),
  location: z.string().nullable(),
  notes: z.string().nullable(),
});

export type Schedule = z.infer<typeof scheduleSchema>;

export const scheduleResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.array(scheduleSchema),
  meta: z.object({
    current_page: z.number(),
    per_page: z.number(),
    total: z.number(),
    last_page: z.number(),
  }).nullable().optional(),
});

export type ScheduleResponse = z.infer<typeof scheduleResponseSchema>;

export type GetSchedulesParams = {
  page?: number;
  per_page?: number;
  sort?: string;
  batch_id?: string;
  age_class_id?: string | number;
  squad_id?: string | number;
  date_from?: string;
  date_to?: string;
  [key: string]: any;
};
