"use client";

import React from "react";
import { Briefcase, Lock } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { CoachAccountData } from "../_utils/types";

interface CareerCardProps {
  coachData: CoachAccountData;
}

export function CareerCard({ coachData }: CareerCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100/80 shadow-xs flex-shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 tracking-tight">
              {t("coach_profile_career")}
            </h3>
            <span className="text-[10px] font-semibold text-slate-400">
              {t("coach_profile_accredited")}
            </span>
          </div>
        </div>

        {/* Indicator Pembeda Data Karir Terverifikasi/Sistem (Tidak dapat diubah) */}
        <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100/90 text-slate-500 border border-slate-200/60 shadow-2xs">
          <Lock className="w-3 h-3 text-slate-400" />
          <span>Data Resmi</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("coach_profile_griis")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
            {coachData.griisId}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("coach_profile_specialization") || "Pelatih Tim"}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
            {coachData.kelas}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("coach_profile_license")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
            {coachData.license}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("coach_profile_join_date")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
            {coachData.joinDate}
          </span>
        </div>
      </div>
    </div>
  );
}
