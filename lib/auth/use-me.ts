"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { logoutRequest, meRequest } from "@/lib/api/auth/auth.handlers";
import { removeFCMTokenOnLogout } from "@/lib/push-notifications";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";

export function useMe() {
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  const setSession = usePwaUserStore((state) => state.setSession);

  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const user = await meRequest();
      const token = tokenStore.get();
      if (token) setSession(user, token);
      return user;
    },
    enabled: isAuthenticated && Boolean(tokenStore.get()),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearSession = usePwaUserStore((state) => state.clearSession);

  return async () => {
    try {
      await removeFCMTokenOnLogout();
    } catch (err) {
      console.warn("Error removing push token on logout:", err);
    }
    await logoutRequest();
    clearSession();
    queryClient.clear();
    if (typeof window !== "undefined") {
      try {
        const keys = Object.keys(localStorage);
        for (const k of keys) {
          if (k.startsWith("coach_profile_custom_")) {
            localStorage.removeItem(k);
          }
        }
      } catch {}
    }
    router.replace("/auth");
  };
}
