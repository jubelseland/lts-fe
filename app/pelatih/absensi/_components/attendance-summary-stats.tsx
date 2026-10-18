"use client";

import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface AttendanceSummaryStatsProps {
  presentCount: number;
  absentCount: number;
}

export function AttendanceSummaryStats({ presentCount, absentCount }: AttendanceSummaryStatsProps) {
  const { t } = useTranslation();

  return (
    <div className="px-5 -mt-6 relative z-20 mb-6">
      <div className="flex items-center space-x-3">
        <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {t("coach_attendance_present")}
            </span>
            <span className="text-2xl font-black text-emerald-500 leading-none mt-1">{presentCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
        </div>

        <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {t("coach_std_attendance_absent_label")}
            </span>
            <span className="text-2xl font-black text-rose-500 leading-none mt-1">{absentCount}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
            <XCircle className="w-5 h-5 text-rose-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
