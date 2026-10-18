"use client";

import { ArrowLeft, Calendar } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface AttendanceHeaderProps {
  periodLabel: string;
  onBack: () => void;
}

export function AttendanceHeader({ periodLabel, onBack }: AttendanceHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-100 bg-white px-5 pt-7 pb-4 shadow-xs">
      <div className="flex items-center space-x-4">
        <button
          onClick={onBack}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-xs transition-all hover:bg-slate-200 active:scale-95"
          aria-label={t("student_attendance_back")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t("student_attendance_title")}</h1>
        </div>
      </div>

      <div className="flex items-center space-x-1.5 rounded-xl border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-bold text-[#C91D2E] shadow-2xs">
        <Calendar className="h-3.5 w-3.5 text-[#C91D2E]" />
        <span className="whitespace-nowrap">{periodLabel}</span>
      </div>
    </div>
  );
}
