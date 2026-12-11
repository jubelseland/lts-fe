"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import styles from "./dashboard-header.module.css";

interface DashboardHeaderProps {
  ssbName: string;
  ssbImage: string;
  userName: string;
  avatarSrc: string;
  onOpenPremium?: () => void;
  /** Kosong berarti profil akademi tidak bisa dibuka. */
  onOpenSsbProfile?: () => void;
  onOpenProfile: () => void;
  children: ReactNode;
}

/** Nama dan logo akademi untuk header, dengan cadangan merek Liga Top Skor. */
export function ssbBranding(profile: { name?: string | null; image?: string | null } | null | undefined) {
  const name = profile?.name?.trim() || "";
  const image = profile?.image || "";
  return {
    ssbName: !name || name.toLowerCase().includes("binna") ? "Liga Top Skor" : name,
    ssbImage:
      !image || image.toLowerCase().includes("binna") ? "/images/logo-lts-emblem.png" : image,
  };
}

export function DashboardHeader({
  ssbName,
  ssbImage,
  userName,
  avatarSrc,
  onOpenSsbProfile,
  onOpenProfile,
  children,
}: DashboardHeaderProps) {
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);

  const initial = (userName || "").trim().charAt(0).toUpperCase() || "S";
  const canShowAvatar = Boolean(avatarSrc && failedAvatarSrc !== avatarSrc);
  return (
    <div className={`relative ${styles.headerBg} px-5 pb-20 pt-[calc(var(--safe-top)+0.75rem)] text-white overflow-hidden rounded-b-[28px] shadow-sm`}>
      <div className={styles.backgroundMotion} aria-hidden="true">
        <span className={`${styles.ambientOrb} ${styles.ambientOrbOne}`} />
        <span className={`${styles.ambientOrb} ${styles.ambientOrbTwo}`} />
        <span className={styles.ambientSheen} />
      </div>
      <div className={styles.statusFrost} aria-hidden="true" />

      {/* Top Header Row */}
      <div className="flex items-center justify-between z-10 relative mb-6 gap-2">
        {/* Logo & SSB Name */}
        <button
          type="button"
          onClick={onOpenSsbProfile}
          disabled={!onOpenSsbProfile}
          className="flex min-w-0 cursor-pointer touch-manipulation items-center space-x-2 border-0 bg-transparent p-0 text-left sm:space-x-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B3990]"
          aria-label={`Buka profil ${ssbName}`}
        >
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-white to-brandred-500 p-0.5 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
            <Image
              fill
              unoptimized
              src={toPwaMediaUrl(ssbImage) || "/images/logo-lts-emblem.png"}
              alt={`Logo ${ssbName}`}
              sizes="48px"
              className="w-full h-full object-cover rounded-full bg-white"
              onError={(event) => {
                if (!event.currentTarget.src.endsWith("/images/logo-lts-emblem.png")) {
                  event.currentTarget.src = "/images/logo-lts-emblem.png";
                }
              }}
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
              {ssbName}
            </span>
            <span className="text-[9px] sm:text-[10px] text-brand-100 font-medium opacity-90 truncate">
              Portal pemain
            </span>
          </div>
        </button>

        {/* User Profile Right */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
          <div className="flex flex-col items-end">
            <span className="font-bold text-xs sm:text-sm leading-tight text-white drop-shadow">
              {userName}
            </span>
            <span className="mt-0.5 bg-brandred-500 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center shadow-sm select-none pointer-events-none">
              Utama
            </span>
          </div>
          {/* Avatar */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white shadow-md overflow-hidden bg-brand-100 flex items-center justify-center flex-shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B3990]"
            title="Buka Akun Profil"
            aria-label="Buka Akun Profil"
          >
            {canShowAvatar ? (
              <Image
                fill
                unoptimized
                src={toPwaMediaUrl(avatarSrc)}
                alt="Avatar Profil"
                sizes="44px"
                className="w-full h-full object-cover"
                onError={() => setFailedAvatarSrc(avatarSrc || null)}
              />
            ) : (
              <span className="text-[#2B3990] font-black text-xs sm:text-sm select-none">
                {initial}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* HOME BANNERS DARI API */}
      <div className="relative z-10 mt-2 w-full">
        {children}
      </div>
    </div>
  );
}
