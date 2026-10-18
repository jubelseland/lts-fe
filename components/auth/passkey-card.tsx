"use client";

import { useEffect, useState } from "react";
import { Fingerprint, LoaderCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useDeletePasskey, usePasskeys, useRegisterPasskey } from "@/lib/auth/use-passkeys";
import { hasPlatformPasskey, isWebAuthnCancel, sameCredentialId } from "@/lib/auth/webauthn";
import { usePasskeyDeviceStore } from "@/store/passkey-device-store";
import { useTranslation } from "@/store/i18n-store";
import { hasAuthSession, usePwaUserStore } from "@/store/pwa-user-store";

export function PasskeyCard() {
  const { t } = useTranslation();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const accounts = usePasskeyDeviceStore((state) => state.accounts);
  const userId = usePwaUserStore((state) => state.user?.id);
  const list = usePasskeys(hasAuthSession());
  const register = useRegisterPasskey();
  const remove = useDeletePasskey();
  const thisDeviceEnrolled = (list.data ?? []).some((item) =>
    accounts.some(
      (account) =>
        (!userId || account.userId === userId) &&
        (sameCredentialId(account.credentialId, item.credential_id) ||
          sameCredentialId(account.credentialId, item.id)),
    ),
  );

  useEffect(() => {
    void hasPlatformPasskey().then(setSupported);
  }, []);

  const enroll = async () => {
    try {
      await register.mutateAsync();
      toast.success(t("passkey_enroll_success"));
    } catch (error) {
      if (isWebAuthnCancel(error)) {
        toast.message(t("passkey_enroll_cancel"));
        return;
      }
      toast.error(t("passkey_enroll_error"));
    }
  };

  const revoke = async (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    try {
      await remove.mutateAsync(id);
      setConfirmId(null);
      toast.success(t("passkey_revoke_success"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("passkey_revoke_error"));
    }
  };

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)]">
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-blue-100/80 bg-blue-50 text-blue-600 shadow-xs">
          <Fingerprint className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-black tracking-tight text-slate-800">
            {t("passkey_title")}
          </h2>
          <p className="mt-0.5 text-[10px] font-medium text-slate-400">
            {t("passkey_desc")}
          </p>
        </div>
      </div>

      {supported === false ? (
        <p className="text-xs leading-relaxed text-slate-500">{t("passkey_unsupported")}</p>
      ) : (
        <div className="space-y-3">
          {(list.data ?? []).map((item) => {
            const isLocal = accounts.some(
              (account) =>
                sameCredentialId(account.credentialId, item.credential_id) ||
                sameCredentialId(account.credentialId, item.id),
            );
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3"
              >
                <ShieldCheck className="size-4 shrink-0 text-blue-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-800">
                    {item.name || item.device_name || t("passkey_device_fallback")}
                  </p>
                  <p className="text-[10px] font-medium text-slate-400">
                    {isLocal ? t("passkey_this_device") : t("passkey_other_device")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void revoke(item.id)}
                  disabled={remove.isPending}
                  className="rounded-lg px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                >
                  {confirmId === item.id ? t("passkey_revoke_confirm") : t("passkey_revoke")}
                </button>
              </div>
            );
          })}

          {thisDeviceEnrolled ? (
            <p className="text-xs leading-relaxed text-slate-500">
              {t("passkey_already_on_device")}
            </p>
          ) : (
          <button
            type="button"
            onClick={() => void enroll()}
            disabled={register.isPending || supported !== true}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C91D2E] hover:bg-[#b01826] px-4 py-3.5 text-sm font-extrabold text-white shadow-xs transition-all active:scale-[0.98] disabled:opacity-70"
          >
            {register.isPending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Fingerprint className="size-4" />
            )}
            {register.isPending ? t("passkey_enrolling") : t("passkey_enable")}
          </button>
          )}
        </div>
      )}
    </section>
  );
}
