"use client";

import { ChevronRight, ScanFace } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface ScanQrBannerProps {
  onScan: () => void;
}

export function ScanQrBanner({ onScan }: ScanQrBannerProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#C91D2E] to-[#9B1422] p-4 text-white shadow-lg shadow-[#C91D2E]/25">
      <div className="flex min-w-0 items-center space-x-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/20 text-white backdrop-blur-md">
          <ScanFace className="h-6 w-6 text-white" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm leading-snug font-bold tracking-tight text-white">
            {t("student_attendance_scan_title")}
          </h3>
          <p className="mt-0.5 truncate text-[11px] leading-snug text-rose-100">
            {t("student_attendance_scan_desc")}
          </p>
        </div>
      </div>
      <button
        onClick={onScan}
        className="ml-3 flex shrink-0 cursor-pointer items-center space-x-1 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#C91D2E] shadow-xs transition-all hover:bg-rose-50 active:scale-95"
      >
        <span>{t("student_attendance_scan_action")}</span>
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
