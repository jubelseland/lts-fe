"use client";

import React from "react";
import { useTranslation } from "@/store/i18n-store";

interface CoachIzinStatsProps {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

export function CoachIzinStats({
  pendingCount,
  approvedCount,
  rejectedCount,
}: CoachIzinStatsProps) {
  const { t } = useTranslation();

  return (
    <div className="px-5 -mt-10 relative z-20 mb-4">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
        <div className="flex flex-col items-center flex-1 border-r border-slate-100">
          <span className="text-2xl font-black text-amber-500">{pendingCount}</span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
            {t("coach_leave_queue") || "Menunggu"}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1 border-r border-slate-100">
          <span className="text-2xl font-black text-emerald-500">{approvedCount}</span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
            {t("coach_leave_approved") || "Disetujui"}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1">
          <span className="text-2xl font-black text-rose-500">{rejectedCount}</span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
            {t("coach_leave_rejected") || "Ditolak"}
          </span>
        </div>
      </div>
    </div>
  );
}
