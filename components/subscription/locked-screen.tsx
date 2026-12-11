"use client";

import { LogOut } from "lucide-react";
import { useSsbProfile } from "@/lib/api/home/use-home";
import { useLogout } from "@/lib/auth/use-me";
import { useTranslation } from "@/store/i18n-store";
import { LockedHelp } from "./locked-help";
import { LockedMascot } from "./locked-mascot";

/** Layar penuh untuk pelatih, official, dan admin saat SSB terkunci. */
export function LockedScreen() {
  const { t } = useTranslation();
  const logout = useLogout();
  const { data: ssbProfile } = useSsbProfile();

  return (
    <div className="flex min-h-dvh flex-col bg-white text-center text-slate-800">
      <header className="flex flex-col items-center rounded-b-[36px] bg-brand-600 bg-[url('/images/bg-home-header.webp')] bg-cover bg-bottom px-6 pb-8 pt-[calc(var(--safe-top)+2rem)] text-white">
        {ssbProfile?.name ? (
          <p className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            {ssbProfile.name}
          </p>
        ) : null}
        <LockedMascot size={176} className="mt-4" />
        <h1 className="mt-3 text-xl font-extrabold">{t("sub_locked_hero")}</h1>
        <p className="mt-1.5 max-w-xs text-sm text-brand-100">{t("sub_locked_message")}</p>
      </header>

      <div className="mx-auto w-full max-w-sm space-y-3 px-5 py-6">
        <LockedHelp />
        <button
          type="button"
          onClick={() => void logout()}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-brandred-600 active:scale-[0.98]"
        >
          <LogOut className="size-4" aria-hidden="true" />
          {t("sub_logout")}
        </button>
      </div>
    </div>
  );
}
