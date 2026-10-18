import React from "react";
import {
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import { formatTeamCardName } from "../_utils";

interface CoachSquadBannerProps {
  isStaff: boolean;
  currentSquad: SquadItem | null;
  displayedCoachSquadTitle: string;
  currentCoachName: string;
  isSchedulesLoading: boolean;
  onOpenSquadModal: () => void;
}

export function CoachSquadBanner({
  isStaff,
  currentSquad,
  displayedCoachSquadTitle,
  currentCoachName,
  isSchedulesLoading,
  onOpenSquadModal,
}: CoachSquadBannerProps) {
  return (
    <div className="bg-white border-b border-slate-100 px-4 sm:px-5 py-2.5 shadow-2xs">
      <div className="max-w-lg mx-auto w-full">
        {isStaff ? (
          <button
            type="button"
            onClick={onOpenSquadModal}
            className="w-full text-left bg-gradient-to-r from-rose-50/90 via-white to-rose-50/60 hover:from-rose-100/80 hover:to-white border border-rose-200 hover:border-rose-300 rounded-2xl p-3 transition-all shadow-xs hover:shadow-md cursor-pointer group flex items-center justify-between gap-3"
          >
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C91D2E] to-[#9B1422] text-white flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                <Users className="w-4 h-4" />
                <span className="text-[8px] font-black tracking-wider uppercase opacity-90 -mt-0.5">
                  {currentSquad?.ku || "ALL"}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center space-x-1.5 mb-1 flex-nowrap">
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-100/80 border border-rose-200 text-[10px] font-bold text-[#C91D2E] whitespace-nowrap shrink-0">
                    <Sparkles className="w-3 h-3 text-[#C91D2E] shrink-0" />
                    <span className="whitespace-nowrap">Akses Staff</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium truncate">
                    • Ketuk untuk ganti skuad
                  </span>
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight truncate">
                  {currentSquad ? (
                    <>
                      <span className="font-extrabold text-slate-900">{currentSquad.ku}</span>
                      {currentSquad.teamName && (
                        <span className="text-[#C91D2E] font-semibold ml-1">
                          ({formatTeamCardName(currentSquad.teamName)})
                        </span>
                      )}
                    </>
                  ) : (
                    <span>Semua Skuad / Tim</span>
                  )}
                </h3>
                {currentSquad?.students && currentSquad.students.length > 0 && (
                  <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                    {currentSquad.students.length} Siswa Terdaftar
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white group-hover:bg-[#C91D2E] text-[#C91D2E] group-hover:text-white border border-rose-200 group-hover:border-[#C91D2E] text-[11px] font-bold transition-all shrink-0 shadow-2xs">
              <span>Ganti</span>
              <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
            </div>
          </button>
        ) : (
          <div className="w-full bg-slate-50/80 border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-2xs flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Trophy className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center space-x-1.5 mb-0.5">
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 border border-slate-300 text-[9px] font-extrabold text-slate-700 flex items-center space-x-1">
                    <ShieldCheck className="w-2.5 h-2.5 text-slate-600" />
                    <span>Skuad Binaan Anda</span>
                  </span>
                </div>
                {isSchedulesLoading ? (
                  <div className="h-4 w-32 bg-slate-200 animate-pulse rounded my-0.5" />
                ) : (
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                    {displayedCoachSquadTitle}
                  </h3>
                )}
                <p className="text-[10px] text-slate-500 font-medium truncate">
                  Pelatih: <span className="text-slate-700 font-semibold">{currentCoachName || "Belum ditentukan"}</span>
                </p>
              </div>

              <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0 shadow-2xs">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Pelatih Skuad</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
