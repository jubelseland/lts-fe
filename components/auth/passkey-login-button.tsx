"use client";

import { Fingerprint, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { usePasskeyLogin } from "@/lib/auth/use-passkeys";
import { isWebAuthnCancel } from "@/lib/auth/webauthn";
import { useTranslation } from "@/store/i18n-store";
import type { PasskeyAccount } from "@/store/passkey-device-store";

export function PasskeyLoginButton({
  className,
  account,
}: {
  className?: string;
  account?: Pick<PasskeyAccount, "loginHint" | "credentialId" | "lookup">;
}) {
  const { t } = useTranslation();
  const login = usePasskeyLogin();

  const run = async () => {
    if (login.isPending) return;
    try {
      await login.mutateAsync(account);
      toast.success(t("passkey_login_success"));
    } catch (error) {
      if (isWebAuthnCancel(error)) return;
      toast.error(
        error instanceof Error ? error.message : t("passkey_login_error"),
      );
    }
  };

  const label = account?.loginHint
    ? t("passkey_continue_as").replace("{name}", account.loginHint)
    : t("passkey_login");

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={login.isPending}
      className={className}
    >
      {login.isPending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : (
        <Fingerprint className="size-4" />
      )}
      <span className="truncate">
        {login.isPending ? t("passkey_login_pending") : label}
      </span>
    </button>
  );
}
