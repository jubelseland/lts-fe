"use client";

import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { ArrowLeft, BadgeCheck, Loader2, Pencil, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useTranslation } from "@/store/i18n-store";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import type { StudentAccountView } from "../_utils/student-account-view";

interface AccountHeaderProps {
  account: StudentAccountView;
  activeTab: "pribadi" | "orangTua";
  isUploadingPhoto: boolean;
  onBack: () => void;
  onPhotoSelected: (file: File) => void | Promise<void>;
  onTabChange: (tab: "pribadi" | "orangTua") => void;
  showTabs?: boolean;
}

export function AccountHeader({
  account,
  activeTab,
  isUploadingPhoto,
  onBack,
  onPhotoSelected,
  onTabChange,
  showTabs = true,
}: AccountHeaderProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [account.avatarSrc]);

  const initial = (account.fullName || "").trim().charAt(0).toUpperCase() || "S";
  const canShowAvatar = Boolean(account.avatarSrc && !avatarError);

  return (
    <header className="relative overflow-hidden rounded-b-[32px] bg-[#C91D2E] px-5 pb-8 pt-[calc(var(--safe-top)+1rem)] text-white shadow-[0_8px_24px_rgba(201,29,46,0.22)]">
      <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-rose-950/20 blur-xl" />

      <div className="relative z-10 mb-5 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-white/20 text-white shadow-sm backdrop-blur-md transition-all hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100"
          aria-label={t("profile_back_dashboard")}
        >
          <ArrowLeft className="size-4.5" aria-hidden="true" />
        </button>
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-100/90">
          {t("profile_student_account")}
        </span>
        <span className="size-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative mb-3.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onPhotoSelected(file);
            }}
          />
          <div className="size-24 rounded-full bg-gradient-to-tr from-red-100 to-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.15)] sm:size-28">
            <div className="relative size-full overflow-hidden rounded-full bg-gradient-to-tr from-[#C91D2E] to-[#9B1422] flex items-center justify-center text-white font-black text-2xl select-none">
              {canShowAvatar ? (
                <Image
                  fill
                  unoptimized
                  src={toPwaMediaUrl(account.avatarSrc)}
                  alt={`Foto profil ${account.fullName}`}
                  sizes="112px"
                  className="size-full select-none object-cover"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="absolute bottom-1 right-1 flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#C91D2E] text-white shadow-lg transition-all hover:bg-[#b01826] active:scale-95 disabled:cursor-wait disabled:opacity-60"
            title="Ubah foto profil"
            aria-label="Ubah foto profil"
          >
            {isUploadingPhoto ? <Loader2 className="size-3.5 animate-spin" /> : <Pencil className="size-3.5" />}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <h1 className="text-xl font-bold tracking-tight drop-shadow-sm sm:text-2xl">{account.fullName}</h1>
          <BadgeCheck className="size-6 fill-white text-[#C91D2E] drop-shadow-sm" aria-hidden="true" />
        </div>
        <p className="mt-0.5 mb-5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-red-100">
          <ShieldCheck className="size-3.5 text-red-200" aria-hidden="true" />
          <span>{account.ssbName}</span>
          <span aria-hidden="true">•</span>
          <span className="rounded border border-sky-400/30 bg-sky-900/40 px-2 py-0.5 text-[10px] text-yellow-300">
            {account.groupClass}
          </span>
        </p>

        {showTabs && (
          <SegmentedTabs
            value={activeTab}
            onValueChange={onTabChange}
            aria-label={t("profile_student_account")}
            className="max-w-sm"
            trackClassName="border border-white/20 bg-sky-950/25 shadow-inner backdrop-blur-md"
            indicatorClassName="bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.06)]"
            activeItemClassName="text-sky-600"
            inactiveItemClassName="text-sky-100 hover:bg-white/10 hover:text-white"
            items={[
              { value: "pribadi", label: t("profile_tab_personal"), icon: UserRound },
              { value: "orangTua", label: t("profile_tab_parents"), icon: UsersRound },
            ]}
          />
        )}
      </div>
    </header>
  );
}
