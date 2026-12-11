"use client";

import React from "react";
import { ArrowLeft, Clock, History } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface AbsenHeaderProps {
  onBack: () => void;
  onOpenHistory?: () => void;
  isEmployee: boolean;
  formattedTime: string;
  formattedDate: string;
}

export function AbsenHeader({
  onBack,
  onOpenHistory,
  isEmployee,
  formattedTime,
  formattedDate,
}: AbsenHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="relative bg-[#0D47A1] pt-[calc(var(--safe-top)+1rem)] px-5 pb-10 text-white rounded-b-[40px] shadow-lg overflow-hidden">
      {/* Dekorasi Background */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex items-center mb-6">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-white transition-all shadow-sm border border-white/10 cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="ml-4 text-lg font-bold tracking-tight">
          {isEmployee ? "Absensi Pegawai" : (t("coach_attendance_title") || "Absensi Guru")}
        </h1>
        {onOpenHistory ? (
          <button
            type="button"
            onClick={onOpenHistory}
            className="ml-auto w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-white transition-all shadow-sm border border-white/10 cursor-pointer"
            aria-label="Riwayat absensi"
            title="Riwayat absensi"
          >
            <History className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center mt-2">
        <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-2">
          {t("coach_attendance_current_time") || "Waktu Saat Ini"}
        </span>
        <div className="flex items-center space-x-3 mb-4">
          <Clock className="w-8 h-8 text-sky-200" />
          <span className="text-5xl font-black tracking-tighter drop-shadow-md">
            {formattedTime}
          </span>
        </div>
        <div className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/20 text-sm font-medium">
          {formattedDate}
        </div>
      </div>
    </div>
  );
}
