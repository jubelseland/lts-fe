"use client";

/* eslint-disable @next/next/no-img-element -- avatar URL from R2 must paint in iOS PWA */

import { useState, type ReactNode } from "react";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { resolveAvatarUrl } from "@/lib/auth/config";
import styles from "@/app/siswa/dashboard/_components/dashboard-header.module.css";

type DashboardHeaderProps = {
  isStaff: boolean;
  ssbName: string;
  ssbImage: string;
  displayName: string;
  avatarUrl?: string;
  unreadCount?: number;
  onOpenNotifications: () => void;
  onOpenProfile?: () => void;
  children?: ReactNode;
};

export function DashboardHeader({
  isStaff,
  ssbName,
  displayName,
  avatarUrl,
  unreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
  children,
}: DashboardHeaderProps) {
  const router = useRouter();
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  const resolvedAvatar = resolveAvatarUrl(avatarUrl);
  const canShowAvatar = Boolean(resolvedAvatar && brokenSrc !== resolvedAvatar);
  const openProfile =
    onOpenProfile || (() => router.push("/pelatih/dashboard/akun"));
  const cleanName =
    displayName
      ?.split("@")[0]
      .replace(/^(Coach|Staff|Pelatih|Admin)\s+/i, "")
      .trim() ||
    displayName ||
    "";
  const initial = cleanName.charAt(0).toUpperCase() || (isStaff ? "S" : "C");
  const roleLabel = isStaff ? "Official" : "Pelatih";

  return (
    <div className={`relative ${styles.headerBg} px-5 pb-20 pt-[calc(var(--safe-top)+0.75rem)] text-white overflow-hidden rounded-b-[28px] shadow-sm`}>
      <div className={styles.backgroundMotion} aria-hidden="true">
        <span className={`${styles.ambientOrb} ${styles.ambientOrbOne}`} />
        <span className={`${styles.ambientOrb} ${styles.ambientOrbTwo}`} />
        <span className={styles.ambientSheen} />
      </div>
      <div className={styles.statusFrost} aria-hidden="true" />

      <div className="relative z-10 mb-6 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center space-x-2 sm:space-x-3">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={openProfile}
              className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-white bg-brand-100 shadow-md touch-manipulation transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B3990] active:scale-95 sm:h-12 sm:w-12"
              title="Buka Akun Profil"
              aria-label="Buka Akun Profil"
            >
              {canShowAvatar ? (
                <img
                  src={resolvedAvatar}
                  alt={isStaff ? "Avatar Official" : "Avatar Pelatih"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setBrokenSrc(resolvedAvatar)}
                />
              ) : (
                <span className="select-none text-xs font-black text-[#2B3990] sm:text-sm">
                  {initial}
                </span>
              )}
            </button>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-bold leading-tight tracking-wide drop-shadow sm:text-sm">
              {ssbName}
            </span>
            <span className="truncate text-[9px] font-medium text-brand-100 opacity-90 sm:text-[10px]">
              {isStaff ? "Portal official" : "Portal pelatih"}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center space-x-2 sm:space-x-2.5">
          <div className="flex flex-col items-end">
            <span className="max-w-28 truncate text-xs font-bold leading-tight text-white drop-shadow sm:max-w-36 sm:text-sm">
              {cleanName}
            </span>
            <span className="mt-0.5 inline-flex items-center rounded-full bg-brandred-500 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm sm:text-[10px]">
              {roleLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-xs transition-all hover:bg-white/20 active:scale-95 sm:h-11 sm:w-11"
            aria-label="Notifikasi"
          >
            <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#2B3990] bg-red-500 px-1 text-[8px] font-black text-white shadow-xs">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {children ? (
        <div className="relative z-10 mt-2 w-full">{children}</div>
      ) : null}
    </div>
  );
}
