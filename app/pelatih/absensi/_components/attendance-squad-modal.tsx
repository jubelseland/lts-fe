"use client";

import React from "react";
import { Users, X, Layers, Search, Check } from "lucide-react";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import { getTeamBadgeDetails } from "@/lib/api/coach/coach-attendance.utils";

interface AttendanceSquadModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSquadId: string;
  onSelectSquad: (squadId: string) => void;
  kuFilter: string;
  onSelectKuFilter: (ku: string) => void;
  kuOptions: string[];
  modalSearch: string;
  onChangeModalSearch: (search: string) => void;
  filteredSquads: SquadItem[];
  totalSquadsCount: number;
}

export function AttendanceSquadModal({
  isOpen,
  onClose,
  selectedSquadId,
  onSelectSquad,
  kuFilter,
  onSelectKuFilter,
  kuOptions,
  modalSearch,
  onChangeModalSearch,
  filteredSquads,
  totalSquadsCount,
}: AttendanceSquadModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-center pointer-events-auto">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-2xl border-t border-slate-100 max-h-[88vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-200 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 shrink-0" />
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#C91D2E] border border-rose-100 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  {kuFilter === "ALL" || !kuFilter || kuFilter === "-" ? "Daftar Semua Tim Akademi" : `Daftar Tim di ${kuFilter}`}
                </h2>
                <p className="text-xs text-slate-400 font-medium">Pilih tim untuk input absensi</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* KU filter pills */}
          <div className="flex items-center border-b border-slate-100 px-5 py-2.5 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
            {kuOptions.map((ku) => (
              <button
                key={ku}
                type="button"
                onClick={() => onSelectKuFilter(ku)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1 shrink-0 ${
                  kuFilter === ku
                    ? "bg-[#C91D2E] text-white shadow-xs ring-2 ring-[#C91D2E]/20"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {ku === "ALL" ? (
                  <>
                    <Layers className="w-3 h-3 mr-1 opacity-80" />
                    <span>Semua</span>
                  </>
                ) : (
                  <span>{ku}</span>
                )}
              </button>
            ))}
          </div>

          {/* Modal search */}
          <div className="px-5 py-2.5 border-b border-slate-100 shrink-0 bg-white">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari tim, pelatih, atau kelompok usia..."
                value={modalSearch}
                onChange={(e) => onChangeModalSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C91D2E]/20 focus:border-[#C91D2E]"
              />
              {modalSearch && (
                <button
                  type="button"
                  onClick={() => onChangeModalSearch("")}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Squads List */}
          <div className="overflow-y-auto px-5 py-3 space-y-2.5 flex-1">
            {filteredSquads.map((squad) => {
              const isSelected = squad.id === selectedSquadId;
              const badgeInfo = getTeamBadgeDetails(squad.teamName);
              const TeamIcon = badgeInfo.icon;

              return (
                <button
                  key={squad.id}
                  type="button"
                  onClick={() => {
                    onSelectSquad(squad.id);
                    onClose();
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative ${
                    isSelected
                      ? "bg-rose-50/70 border-[#C91D2E] shadow-sm ring-2 ring-[#C91D2E]/25"
                      : "bg-white border-slate-200/80 hover:border-rose-300 hover:bg-slate-50/70"
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 ${
                      isSelected ? "bg-[#C91D2E] text-white" : badgeInfo.iconBg
                    }`}
                  >
                    <TeamIcon className="w-5 h-5" />
                    <span className="text-[9px] font-black tracking-tight mt-0.5 opacity-90">{squad.ku}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center space-x-2 min-w-0">
                        <h4 className={`text-sm font-bold truncate ${isSelected ? "text-red-950" : "text-slate-800"}`}>
                          {squad.ku !== "-" && !squad.teamName.toLowerCase().includes(squad.ku.toLowerCase())
                            ? `${squad.ku} - ${squad.teamName || squad.name}`
                            : squad.teamName || squad.name}
                        </h4>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${badgeInfo.accentBg}`}>
                          {badgeInfo.tag}
                        </span>
                      </div>
                      {isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-[#C91D2E] text-white flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-slate-300 flex-shrink-0" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
            <span className="flex items-center space-x-1.5 font-semibold text-slate-600 text-xs">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Menampilkan {filteredSquads.length} dari {totalSquadsCount} Tim</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
