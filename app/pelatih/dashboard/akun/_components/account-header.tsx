"use client";

import React, { useRef, useState, useEffect } from "react";
import { ArrowLeft, BadgeCheck, Camera, Loader2, ShieldCheck } from "lucide-react";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

interface AccountHeaderProps {
  isStaff: boolean;
  fullName: string;
  ssbName: string;
  userInitial: string;
  avatarSrc: string | null;
  isUploadingPhoto: boolean;
  onBack: () => void;
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function AccountHeader({
  isStaff,
  fullName,
  ssbName,
  userInitial,
  avatarSrc,
  isUploadingPhoto,
  onBack,
  onPhotoChange,
}: AccountHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [avatarSrc]);

  return (
    <div className="relative bg-[#C91D2E] pt-[calc(var(--safe-top)+1rem)] px-5 pb-8 text-white overflow-hidden rounded-b-[32px] shadow-[0_8px_24px_rgba(201,29,46,0.22)]">
      {/* Decorative Background Glowing Orbs */}
      <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/15 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-40 h-40 bg-rose-950/20 rounded-full blur-xl pointer-events-none" />

      <div className="relative z-10 mb-5 flex items-center justify-between">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/30"
          aria-label="Kembali ke dashboard pelatih"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="w-10" aria-hidden="true" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Hidden File Input untuk Ganti Foto */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPhotoChange}
        />

        {/* AVATAR PICTURE WITH HIGH-END GLOW & BADGE */}
        <div className="relative mb-3.5">
          <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-full bg-gradient-to-tr from-red-100 to-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.15)] flex items-center justify-center relative overflow-hidden">
            <div className="w-full h-full aspect-square rounded-full bg-slate-100 flex items-center justify-center overflow-hidden">
              {avatarSrc && !avatarError ? (
                <img
                  src={toPwaMediaUrl(avatarSrc)}
                  alt="Foto Profil Pelatih"
                  className="block w-full h-full aspect-square rounded-full object-cover select-none"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-[#C91D2E] to-[#9B1422] flex items-center justify-center text-white font-black text-3xl select-none shadow-inner">
                  {userInitial}
                </div>
              )}
            </div>
          </div>

          {/* Floating Edit Icon Badge */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#C91D2E] hover:bg-[#b01826] active:scale-95 text-white flex items-center justify-center shadow-lg border-2 border-white transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            title="Ubah Foto Profil"
          >
            {isUploadingPhoto ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="flex items-center space-x-1.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight drop-shadow-sm">
            {fullName}
          </h1>
          <BadgeCheck className="w-6 h-6 text-[#C91D2E] drop-shadow-sm fill-white" />
        </div>

        <span className="text-xs font-semibold text-red-100 tracking-wide mt-0.5 flex items-center space-x-1.5">
          <span className="inline-flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-red-200" />
            <span>{ssbName}</span>
          </span>
          <span>•</span>
          <span className="bg-sky-900/40 px-2 py-0.5 rounded text-[10px] text-yellow-300 border border-sky-400/30">
            {isStaff ? "Pegawai" : "Pelatih"}
          </span>
        </span>
      </div>
    </div>
  );
}
