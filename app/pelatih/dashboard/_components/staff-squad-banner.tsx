"use client";

import React from "react";
import { ChevronDown, Sparkles, Users } from "lucide-react";
import type { SquadItem } from "../_utils/types";

interface StaffSquadBannerProps {
  currentSquad: SquadItem | null;
  onOpenModal: () => void;
}

export function StaffSquadBanner({
  currentSquad,
  onOpenModal,
}: StaffSquadBannerProps) {
  return (
    <section className="animate-in fade-in duration-200">
      <button
        type="button"
        onClick={onOpenModal}
        className="w-full text-left bg-gradient-to-r from-brand-50/95 via-white to-brand-50/70 hover:from-brand-100/90 hover:to-white border border-brand-200 hover:border-brand-300 rounded-2xl p-3.5 transition-all shadow-xs hover:shadow-md cursor-pointer group flex items-center justify-between gap-3"
      >
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2B3990] to-brand-600 text-white flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <Users className="w-5 h-5" />
            <span className="text-[8px] font-black tracking-wider uppercase opacity-90 -mt-0.5">
              {currentSquad?.ku || "ALL"}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-brand-100/90 border border-brand-200 text-[10px] font-bold text-[#2B3990] whitespace-nowrap shrink-0">
                <Sparkles className="w-3 h-3 text-brand-600 shrink-0" />
                <span>Akses Official</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium truncate">
                • Ketuk untuk ganti skuad
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate">
              {currentSquad ? (
                <>
                  <span className="font-extrabold text-slate-900">{currentSquad.ku}</span>
                  {currentSquad.teamName && (
                    <span className="text-[#2B3990] font-semibold ml-1">
                      ({currentSquad.teamName})
                    </span>
                  )}
                </>
              ) : (
                <span>Semua Skuad / Tim Akademi</span>
              )}
            </h3>
            {currentSquad?.students && currentSquad.students.length > 0 ? (
              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                {currentSquad.students.length} Siswa Terdaftar
                {currentSquad.headCoach ? ` • Pelatih: ${currentSquad.headCoach}` : ""}
              </p>
            ) : currentSquad?.headCoach ? (
              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                Pelatih: {currentSquad.headCoach}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                Pilih tim untuk melihat presensi & jadwal spesifik
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white group-hover:bg-[#2B3990] text-[#2B3990] group-hover:text-white border border-brand-200 group-hover:border-[#2B3990] text-xs font-bold transition-all shrink-0 shadow-2xs">
          <span>Pilih Tim</span>
          <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
        </div>
      </button>
    </section>
  );
}
