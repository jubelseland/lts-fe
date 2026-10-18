import React from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import type { FilterScope, MaterialGroup, TrainingMaterial } from "../_utils/types";

interface MateriListSectionProps {
  displayedCoachSquadTitle: string;
  currentScopeLabel: string;
  currentCoachName: string;
  totalCount: number;
  isSchedulesLoading: boolean;
  groupedSections: MaterialGroup[];
  filterScope: FilterScope;
  onRefreshSchedules: () => void;
  onSelectMaterial: (material: TrainingMaterial) => void;
}

export function MateriListSection({
  displayedCoachSquadTitle,
  currentScopeLabel,
  currentCoachName,
  totalCount,
  isSchedulesLoading,
  groupedSections,
  filterScope,
  onRefreshSchedules,
  onSelectMaterial,
}: MateriListSectionProps) {
  return (
    <div className="space-y-3 animate-in fade-in duration-200">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
            Silabus {displayedCoachSquadTitle || "Materi Sesi"}
          </h3>
          <p className="text-[10px] text-slate-500 font-medium">
            Filter: {currentScopeLabel} • Pelatih: {currentCoachName || "Belum ditentukan"}
          </p>
        </div>
        <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0">
          {totalCount} Materi
        </span>
      </div>

      {isSchedulesLoading ? (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto border border-sky-100 animate-pulse">
            <BookOpen className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">Memuat Materi Sesi...</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Sedang mengambil data materi sesi latihan dari server...
            </p>
          </div>
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">Tidak Ada Materi Latihan</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Belum ada agenda materi sesi latihan yang ditemukan dari server untuk filter ini.
            </p>
            <button
              type="button"
              onClick={onRefreshSchedules}
              className="mt-3.5 inline-flex items-center space-x-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 rounded-xl border border-sky-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
            >
              <span>Segarkan Data API</span>
            </button>
          </div>
        </div>
      ) : (
        groupedSections.map((group, groupIdx) => (
          <div key={group.id} className="space-y-2.5">
            {/* PENANDA KATEGORI (KIRI: JUDUL + TANGGAL/HARI, KANAN: GARIS PEMBATAS) */}
            {filterScope !== "weekly" && (
              <div
                className={`flex items-center gap-2.5 ${
                  groupIdx === 0 ? "pt-1 pb-1" : "pt-4 pb-1"
                } px-0.5`}
              >
                <div className="w-1.5 h-3.5 bg-sky-500 rounded-full flex-shrink-0" />
                <div className="flex items-center space-x-1.5 flex-shrink-0">
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    {group.title}
                  </span>
                  {group.dateLabel && (
                    <span className="text-[11px] font-medium text-slate-500">
                      ({group.dateLabel})
                    </span>
                  )}
                </div>
                <div className="h-px bg-slate-200/80 flex-1 min-w-[20px]" />
              </div>
            )}

            {/* DAFTAR CARD (HARI BERADA DI DALAM CARD) */}
            <div className="space-y-2.5">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectMaterial(item)}
                  className="bg-white border border-slate-100 hover:border-sky-300 active:border-sky-500 active:ring-2 active:ring-sky-100 active:bg-sky-50/25 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-xs active:scale-[0.99] transition-all cursor-pointer group flex items-start space-x-3.5 select-none"
                >
                  <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 group-hover:bg-sky-100/80 group-active:scale-105 transition-all mt-0.5">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.dayName && (
                      <div className="mb-1">
                        <span className="inline-flex items-center text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100 px-2 py-0.5 rounded-md">
                          {item.dayName.replace(/^Hari\s+/i, "")}{item.dateStr ? `, ${item.dateStr}` : ""}
                        </span>
                      </div>
                    )}
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-slate-900 group-active:text-sky-700 leading-snug transition-colors">
                      {item.title}
                    </h4>
                  </div>
                  <div className="flex-shrink-0 self-center">
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
