"use client";

import React from "react";
import { Check, Clock, Layers, Search, Users, X } from "lucide-react";
import { type SquadItem } from "@/lib/api/coach/coach-attendance.types";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import { getTeamBadgeDetails } from "../_utils";

interface SquadSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSquadId: string;
  onSelectSquad: (squad: SquadItem) => void;
  onSelectAll?: () => void;
  kuFilter: string;
  onKuFilterChange: (ku: string, ageClassId?: string | number) => void;
  dynamicKuOptions: { id?: string | number; label: string; value: string }[];
  modalSearch: string;
  onModalSearchChange: (search: string) => void;
  modalFilteredSquads: SquadItem[];
  availableSquads: SquadItem[];
}

export function SquadSelectionModal({
  isOpen,
  onClose,
  selectedSquadId,
  onSelectSquad,
  kuFilter,
  onKuFilterChange,
  dynamicKuOptions,
  modalSearch,
  onModalSearchChange,
  modalFilteredSquads,
  availableSquads,
  onSelectAll,
}: SquadSelectionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet Container */}
      <div className="relative w-full max-w-md mx-auto h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[85vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Sheet Header */}
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#C91D2E] border border-rose-100 flex items-center justify-center shrink-0 shadow-xs">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                    {kuFilter === "ALL" ? "Daftar Semua Tim Akademi" : `Daftar Tim di ${kuFilter}`}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[10px] font-bold text-[#C91D2E]">
                    Staff
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  {kuFilter === "ALL"
                    ? "Pilih tim untuk melihat jadwal seluruh kelompok usia"
                    : `Pilih skuad resmi di ${kuFilter} untuk melihat jadwal latihan`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Kelompok Usia Pills */}
          <div className="flex items-center border-b border-slate-100 px-5 py-2.5 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
            {dynamicKuOptions.map((opt) => {
              const isActive = kuFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onKuFilterChange(opt.value, opt.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1 shrink-0 ${
                    isActive
                      ? "bg-[#C91D2E] text-white shadow-xs ring-2 ring-[#C91D2E]/20"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800"
                  }`}
                >
                  {opt.value === "ALL" ? (
                    <>
                      <Layers className="w-3 h-3 mr-1 opacity-80" />
                      <span>Semua</span>
                    </>
                  ) : (
                    <span>{opt.label}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact Search Bar */}
          <div className="px-5 py-2.5 border-b border-slate-100 shrink-0 bg-white">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari tim, pelatih, atau kelompok usia..."
                value={modalSearch}
                onChange={(e) => onModalSearchChange(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C91D2E]/20 focus:border-[#C91D2E] transition-all"
              />
              {modalSearch && (
                <button
                  type="button"
                  onClick={() => onModalSearchChange("")}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Squads List */}
          <div className="overflow-y-auto px-5 py-3 space-y-2.5 flex-1">
            {onSelectAll && kuFilter === "ALL" && !modalSearch && (
              <button
                type="button"
                onClick={() => {
                  onSelectAll();
                  onClose();
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative overflow-hidden group ${
                  !selectedSquadId || selectedSquadId === "ALL"
                    ? "bg-rose-50/70 border-[#C91D2E] shadow-sm ring-2 ring-[#C91D2E]/25"
                    : "bg-white border-slate-200/80 hover:border-rose-300 hover:bg-slate-50/70 hover:shadow-xs"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-2xs transition-transform group-hover:scale-105 ${
                    !selectedSquadId || selectedSquadId === "ALL"
                      ? "bg-[#C91D2E] text-white"
                      : "bg-rose-100 text-[#C91D2E]"
                  }`}
                >
                  <Layers className="w-5 h-5" />
                  <span className="text-[9px] font-black tracking-tight mt-0.5 opacity-90">
                    ALL
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <h4
                      className={`text-sm font-bold truncate ${
                        !selectedSquadId || selectedSquadId === "ALL"
                          ? "text-red-950"
                          : "text-slate-800"
                      }`}
                    >
                      Semua Skuad / Tim Akademi
                    </h4>
                    {!selectedSquadId || selectedSquadId === "ALL" ? (
                      <div className="w-5 h-5 rounded-full bg-[#C91D2E] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-rose-400 flex items-center justify-center shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium truncate">
                    Tampilkan ringkasan seluruh skuad & jadwal
                  </p>
                </div>
              </button>
            )}

            {modalFilteredSquads.map((squad) => {
              const isSelected = squad.id === selectedSquadId;
              const displayTeamName = getLocalizedText(squad.teamName) || "Skuad Akademi";
              const displayKu = getLocalizedText(squad.ku);
              const displayName = getLocalizedText(squad.name);
              const displaySchedule = getLocalizedText(squad.schedule);
              const badgeInfo = getTeamBadgeDetails(displayTeamName);
              const TeamIcon = badgeInfo.icon;

              return (
                <button
                  key={squad.id}
                  type="button"
                  onClick={() => onSelectSquad(squad)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative overflow-hidden group ${
                    isSelected
                      ? "bg-rose-50/70 border-[#C91D2E] shadow-sm ring-2 ring-[#C91D2E]/25"
                      : "bg-white border-slate-200/80 hover:border-rose-300 hover:bg-slate-50/70 hover:shadow-xs"
                  }`}
                >
                  {/* Badge Themed Icon & Age */}
                  <div
                    className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-2xs transition-transform group-hover:scale-105 ${
                      isSelected ? "bg-[#C91D2E] text-white" : badgeInfo.iconBg
                    }`}
                  >
                    <TeamIcon className="w-5 h-5" />
                    <span className="text-[9px] font-black tracking-tight mt-0.5 opacity-90">
                      {displayKu}
                    </span>
                  </div>

                  {/* Detail Info Skuad */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center space-x-2 min-w-0">
                        <h4
                          className={`text-sm font-bold truncate ${
                            isSelected ? "text-red-950" : "text-slate-800"
                          }`}
                        >
                          {displayTeamName}
                        </h4>
                      </div>

                      {isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-[#C91D2E] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-rose-400 flex items-center justify-center shrink-0" />
                      )}
                    </div>

                    {displayName && displayName !== displayTeamName && (
                      <p className="text-[11px] text-slate-500 font-medium truncate mb-2">
                        {displayName}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                      {displaySchedule && (
                        <span className="font-semibold text-[#C91D2E] bg-rose-50/90 px-2 py-0.5 rounded-md border border-rose-100 flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-[#C91D2E]" />
                          <span>{displaySchedule.split("•")[0]?.trim()}</span>
                        </span>
                      )}

                      {Array.isArray(squad.students) && squad.students.length > 0 && (
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 flex items-center space-x-1">
                          <Users className="w-3 h-3 text-slate-500" />
                          <span>{squad.students.length} Siswa</span>
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {modalFilteredSquads.length === 0 && (
              <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
                <Search className="w-8 h-8 text-slate-300 mb-2" />
                <p className="font-medium text-slate-500">Tidak ada skuad yang cocok</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Coba ubah kata kunci atau pilih kelompok usia lain.
                </p>
              </div>
            )}
          </div>

          {/* Sheet Footer */}
          <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
            <span className="flex items-center space-x-1.5 font-semibold text-slate-600 text-xs">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Menampilkan {modalFilteredSquads.length} dari {availableSquads.length} Tim
              </span>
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
