import { fetchApi } from "@/lib/api/core/api";
import { z } from "zod";

export const PUSH_REGISTRATION_ID_KEY = "pushRegistrationId";
export const PUSH_FCM_TOKEN_KEY = "fcm_token_cached";

export const pushRegistrationResponseSchema = z.object({
  success: z.boolean().optional(),
  message: z.string().optional(),
  data: z
    .object({
      id: z.string(),
      tenant_id: z.string().nullable().optional(),
      user_id: z.string().nullable().optional(),
      token: z.string(),
      firebase_installation_id: z.string().nullable().optional(),
      platform: z.enum(["web", "android", "ios"]).optional(),
      client_type: z.string().nullable().optional(),
      is_active: z.boolean().optional(),
      last_used_at: z.string().nullable().optional(),
      last_sent_at: z.string().nullable().optional(),
      last_error_code: z.string().nullable().optional(),
      created_at: z.string().nullable().optional(),
      updated_at: z.string().nullable().optional(),
    })
    .nullable(),
  meta: z.unknown().nullable().optional(),
});

export type PushRegistrationResponse = z.infer<typeof pushRegistrationResponseSchema>;

export const pushTokenService = {
  getSavedRegistrationId: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(PUSH_REGISTRATION_ID_KEY);
  },

  getSavedFcmToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(PUSH_FCM_TOKEN_KEY);
  },

  register: async (fcmToken: string, platform: "web" | "android" | "ios" = "web") => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/push-tokens", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({
        token: fcmToken,
        platform,
      }),
    });

    const parsed = pushRegistrationResponseSchema.parse(raw);
    const registrationId = parsed.data?.id;

    if (registrationId && typeof window !== "undefined") {
      localStorage.setItem(PUSH_REGISTRATION_ID_KEY, registrationId);
      localStorage.setItem(PUSH_FCM_TOKEN_KEY, fcmToken);
    }

    return parsed;
  },

  unregister: async (registrationIdParam?: string): Promise<boolean> => {
    const registrationId =
      registrationIdParam || pushTokenService.getSavedRegistrationId();

    if (!registrationId) {
      if (typeof window !== "undefined") {
        localStorage.removeItem(PUSH_REGISTRATION_ID_KEY);
        localStorage.removeItem(PUSH_FCM_TOKEN_KEY);
      }
      return false;
    }

    try {
      await fetchApi<unknown>(
        `/api/v1/pwa/push-tokens/${encodeURIComponent(registrationId)}`,
        {
          method: "DELETE",
          requireAuth: true,
        },
      );
      return true;
    } catch (error) {
      console.warn("[PushTokenService] Failed to delete push registration:", error);
      return false;
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem(PUSH_REGISTRATION_ID_KEY);
        localStorage.removeItem(PUSH_FCM_TOKEN_KEY);
      }
    }
  },
};
