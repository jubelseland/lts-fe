import { z } from "zod";
import type { Subscription } from "@/lib/subscription/rules";

export const userRoleSchema = z.enum(["student", "teacher", "parent", "pelatih", "siswa", "admin", "employee"]);

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  username: z.string().optional(),
  role: userRoleSchema.optional(), // Keep for backwards compatibility
  roles: z.array(z.string()).optional(),
  active_actor: z.string().optional(),
  avatar_url: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  subscription: z.custom<Subscription | null>().optional(),
  profiles: z.object({
    student: z.any().nullable().optional(),
    employee: z.any().nullable().optional(),
    coach: z.object({
      id: z.string().optional(),
      name: z.string().nullable().optional(),
      full_name: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      join_date: z.string().nullable().optional(),
      specialization: z.string().nullable().optional(),
    }).passthrough().nullable().optional(),
  }).optional(),
});

export const loginInputSchema = z.object({
  username: z.string().trim().min(1, "Email, NIK, atau username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  active_actor: z.string().optional(),
});

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: authUserSchema,
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export function unwrapApiData(payload: unknown): unknown {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: unknown }).data;
  }
  return payload;
}
