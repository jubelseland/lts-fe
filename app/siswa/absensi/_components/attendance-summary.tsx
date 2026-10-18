"use client";

import { useTranslation } from "@/store/i18n-store";
import type { AttendanceSummary } from "../_utils";

interface AttendanceSummaryProps {
  monthName: string;
  year: number;
  isLoading: boolean;
  summary: AttendanceSummary;
}

export function AttendanceSummaryCards({
  monthName,
  year,
  isLoading,
  summary,
}: AttendanceSummaryProps) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">
          {t("student_attendance_summary")
            .replace("{month}", monthName)
            .replace("{year}", String(year))}
        </h2>
        {isLoading && (
          <span className="animate-pulse text-[10px] font-medium text-slate-400">
            {t("student_attendance_updating")}
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-100 bg-white p-3.5 text-center shadow-xs transition-all hover:border-emerald-300">
          <span className="mb-1.5 rounded-md border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
            {t("student_attendance_status_hadir")}
          </span>
          <span className="text-2xl font-black tracking-tight text-slate-800">
            {summary.hadir}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-100 bg-white p-3.5 text-center shadow-xs transition-all hover:border-sky-300">
          <span className="mb-1.5 rounded-md border border-sky-200/60 bg-sky-50 px-2 py-0.5 text-[11px] font-extrabold text-sky-700">
            {t("student_attendance_status_izin")}
          </span>
          <span className="text-2xl font-black tracking-tight text-slate-800">
            {summary.izin}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-orange-100 bg-white p-3.5 text-center shadow-xs transition-all hover:border-orange-300">
          <span className="mb-1.5 rounded-md border border-orange-200/60 bg-orange-50 px-2 py-0.5 text-[11px] font-extrabold text-orange-700">
            {t("student_attendance_status_sakit")}
          </span>
          <span className="text-2xl font-black tracking-tight text-slate-800">
            {summary.sakit}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-3.5 text-center shadow-xs transition-all hover:border-rose-300">
          <span className="mb-1.5 rounded-md border border-rose-200/60 bg-rose-50 px-2 py-0.5 text-[11px] font-extrabold text-rose-600">
            {t("student_attendance_status_alpa")}
          </span>
          <span className="text-2xl font-black tracking-tight text-slate-800">
            {summary.alpa}
          </span>
        </div>
      </div>
    </div>
  );
}
