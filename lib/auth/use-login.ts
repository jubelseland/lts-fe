"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { loginRequest, homePathForUser } from "@/lib/api/auth/auth.handlers";
import { loginInputSchema, type LoginInput } from "@/lib/api/auth/auth.schemas";
import { usePasskeyDeviceStore } from "@/store/passkey-device-store";
import { usePwaUserStore } from "@/store/pwa-user-store";

export function useLogin() {
  const router = useRouter();
  const params = useParams<{ domain?: string }>();
  const queryClient = useQueryClient();
  const setSession = usePwaUserStore((state) => state.setSession);

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const parsed = loginInputSchema.parse(input);
      return { ...await loginRequest(parsed), loginId: parsed.username };
    },
    onSuccess: ({ user, token, loginId }) => {
      queryClient.clear();
      setSession(user, token);
      queryClient.setQueryData(["auth", "me"], user);
      usePasskeyDeviceStore.getState().rememberLogin({
        userId: user.id,
        loginHint: loginId,
        lookup: user.email || user.username || loginId,
      });
      router.push(homePathForUser(user));
    },
  });
}
