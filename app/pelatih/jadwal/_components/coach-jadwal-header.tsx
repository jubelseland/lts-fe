"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { type SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type { FilterScope, TrainingSession } from "../_utils/types";
import { WeeklyCalendarStrip, type WeekDayItem } from "./weekly-calendar-strip";
import { MonthCalendarView } from "./month-calendar-view";

interface CoachJadwalHeaderProps {
  isStaff: boolean;
  selectedMateriSession: TrainingSession | null;
  onBack: () => void;
  filterScope: FilterScope;
  onFilterScopeChange: (scope: FilterScope) => void;
  currentScopeLabel: string;
  currentSquad: SquadItem | null;
  onOpenSquadModal: () => void;
  coachSquadTitle: string;
  isSchedulesLoading: boolean;
  weekRangeTitle: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  weekDays: WeekDayItem[];
  selectedDay: string | null;
  onSelectDay: (iso: string | null, dateObj?: Date, dayFull?: string, dateNum?: string) => void;
  currentMonthDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  monthTitle: string;
  allSessions: TrainingSession[];
}

export function CoachJadwalHeader({
  isStaff,
  selectedMateriSession,
  onBack,
  filterScope,
  onFilterScopeChange,
  currentScopeLabel,
  currentSquad,
  onOpenSquadModal,
  coachSquadTitle,
  isSchedulesLoading,
  weekRangeTitle,
  onPrevWeek,
  onNextWeek,
  weekDays,
  selectedDay,
  onSelectDay,
  currentMonthDate,
  onPrevMonth,
  onNextMonth,
  monthTitle,
  allSessions,
}: CoachJadwalHeaderProps) {
  const { t } = useTranslation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="bg-white px-4 sm:px-5 pt-5 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
      <div className="flex items-center justify-between gap-2 max-w-lg mx-auto w-full">
        <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
          <button
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
              {selectedMateriSession ? t("student_schedule_detail_title") : "Jadwal Melatih"}
            </h1>
          </div>
        </div>

        {/* AKSI HEADER: DROPDOWN FILTER */}
        {!selectedMateriSession && (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className="relative flex-shrink-0" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl bg-sky-50 hover:bg-sky-100/80 active:scale-95 text-sky-600 border border-sky-100 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                aria-label="Pilih Mode Filter Kalender"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
                <span className="whitespace-nowrap font-bold">{currentScopeLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                    isDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                    Filter Kalender
                  </div>

                  <button
                    onClick={() => {
                      onFilterScopeChange("weekly");
                      setIsDropdownOpen(false);
                      toast.info("Mode kalender: Mingguan", { duration: 800 });
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                      filterScope === "weekly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Calendar className="w-4 h-4 text-sky-500" />
                      <div>
                        <span>Mingguan</span>
                        <span className="block text-[10px] text-slate-400 font-normal">Per rentang 7 hari</span>
                      </div>
                    </div>
                    {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
                  </button>

                  <button
                    onClick={() => {
                      onFilterScopeChange("monthly");
                      setIsDropdownOpen(false);
                      toast.info("Mode kalender: Bulanan", { duration: 800 });
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                      filterScope === "monthly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <CalendarDays className="w-4 h-4 text-sky-500" />
                      <div>
                        <span>Bulanan</span>
                        <span className="block text-[10px] text-slate-400 font-normal">Sesi dalam satu bulan</span>
                      </div>
                    </div>
                    {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
                  </button>

                  <button
                    onClick={() => {
                      onFilterScopeChange("period");
                      setIsDropdownOpen(false);
                      toast.info("Mode kalender: Periode Aktif", { duration: 800 });
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                      filterScope === "period" ? "text-emerald-600 font-bold bg-emerald-50/50" : "text-slate-700 font-medium"
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Trophy className="w-4 h-4 text-emerald-500" />
                      <div>
                        <span>Per Periode</span>
                        <span className="block text-[10px] text-slate-400 font-normal">Semester & musim aktif</span>
                      </div>
                    </div>
                    {filterScope === "period" && <Check className="w-4 h-4 text-emerald-600" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* SQUAD SELECTOR & KALENDER */}
      {!selectedMateriSession && (
        <div className="mt-3.5 space-y-3 max-w-lg mx-auto w-full animate-in fade-in duration-200">
          {/* SQUAD SELECTOR CARD (COACH & STAFF) */}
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
                  <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-rose-100/80 border border-rose-200 text-[10px] font-bold text-[#C91D2E] whitespace-nowrap shrink-0">
                      <Sparkles className="w-3 h-3 text-[#C91D2E] shrink-0" />
                      <span>Akses Staff</span>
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
                            ({currentSquad.teamName})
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
                  {isSchedulesLoading && !coachSquadTitle ? (
                    <div className="h-4 w-32 bg-slate-200 animate-pulse rounded my-0.5" />
                  ) : (
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                      {coachSquadTitle}
                    </h3>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0 shadow-2xs">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Pelatih Skuad</span>
              </div>
            </div>
          )}

          {/* KALENDER STRIP MINGGUAN / BULANAN */}
          {filterScope === "weekly" && (
            <WeeklyCalendarStrip
              weekRangeTitle={weekRangeTitle}
              onPrevWeek={onPrevWeek}
              onNextWeek={onNextWeek}
              weekDays={weekDays}
              selectedDay={selectedDay}
              onSelectDay={onSelectDay}
            />
          )}

          {filterScope === "monthly" && (
            <MonthCalendarView
              currentMonthDate={currentMonthDate}
              onPrevMonth={onPrevMonth}
              onNextMonth={onNextMonth}
              selectedDay={selectedDay}
              onSelectDay={(iso) => onSelectDay(iso)}
              allSessions={allSessions}
              monthTitle={monthTitle}
            />
          )}

          {filterScope === "period" && (
            <MonthCalendarView
              currentMonthDate={currentMonthDate}
              onPrevMonth={onPrevMonth}
              onNextMonth={onNextMonth}
              selectedDay={selectedDay}
              onSelectDay={(iso) => onSelectDay(iso)}
              allSessions={allSessions}
              monthTitle={monthTitle}
              headerBanner={
                <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 flex items-center justify-between mb-2 shadow-xs">
                  <div className="space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-emerald-200 tracking-wider">
                      Periode Pelatihan Aktif
                    </span>
                    <h2 className="text-sm font-extrabold tracking-tight">
                      {allSessions[0]?.periodName || "Periode Pelatihan Aktif"}
                    </h2>
                  </div>
                  <div className="bg-emerald-500/30 text-white border border-emerald-400/40 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Aktif
                  </div>
                </div>
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
