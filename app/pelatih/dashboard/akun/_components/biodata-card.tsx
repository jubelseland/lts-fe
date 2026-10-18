"use client";

import React from "react";
import { Pencil, User } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { CoachAccountData } from "../_utils/types";

interface BiodataCardProps {
  coachData: CoachAccountData;
  onEdit: () => void;
}

export function BiodataCard({ coachData, onEdit }: BiodataCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100/80 shadow-xs flex-shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 tracking-tight">
              {t("profile_personal_bio")}
            </h3>
            <span className="text-[10px] font-semibold text-slate-400">
              {t("profile_birth_info")}
            </span>
          </div>
        </div>
        <button
          onClick={onEdit}
          className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 mr-1" />
          <span>{t("profile_edit")}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_name") || "Nama"}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
            {coachData.fullName || "-"}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_gender")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
            {coachData.gender}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_birthplace")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
            {coachData.birthPlace}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_birthdate")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
            {coachData.birthDate}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_age")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
            {coachData.age}
          </span>
        </div>
        <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
            {t("profile_religion")}
          </span>
          <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
            {coachData.religion}
          </span>
        </div>
      </div>
    </div>
  );
}
