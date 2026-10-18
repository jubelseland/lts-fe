"use client";

import React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CheckCircle2, Clock, MapPin, Sparkles } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { CoachSessionItem } from "@/lib/api/coach/coach-checkin.types";
import { formatSessionTitle } from "@/lib/api/coach/coach-checkin.utils";
import { getLocalizedText } from "@/lib/api/home/home.catalog";

interface AbsenCalendarSummaryProps {
  monthTitle: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  mondayOffset: number;
  daysInMonth: number[];
  presentDays: number[];
  scheduledDays: number[];
  todayDate: number | null;
  selectedDay: number | null;
  onSelectDay: (day: number) => void;
  isCurrentMonthNow: boolean;
  sessionsThisMonth: CoachSessionItem[];
  activeSession: CoachSessionItem | null;
  onSelectSessionId: (id: string) => void;
  isEmployee?: boolean;
}

export function AbsenCalendarSummary({
  monthTitle,
  onPrevMonth,
  onNextMonth,
  mondayOffset,
  daysInMonth,
  presentDays,
  scheduledDays,
  todayDate,
  selectedDay,
  onSelectDay,
  isCurrentMonthNow,
  sessionsThisMonth,
  activeSession,
  onSelectSessionId,
  isEmployee = false,
}: AbsenCalendarSummaryProps) {
  const { t } = useTranslation();

  // Find sessions for selected day
  const selectedDaySessions = React.useMemo(() => {
    if (!selectedDay) return [];
    return sessionsThisMonth.filter((s: any) => {
      const dateStr = s.session_date || s.date || s.start_time;
      if (!dateStr) return false;
      const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        return parseInt(match[3], 10) === selectedDay;
      }
      const d = new Date(dateStr);
      return !isNaN(d.getTime()) && d.getDate() === selectedDay;
    });
  }, [sessionsThisMonth, selectedDay]);

  const isSelectedPresent = selectedDay ? presentDays.includes(selectedDay) : false;
  const isSelectedScheduled = selectedDay ? scheduledDays.includes(selectedDay) : false;

  return (
    <div className="bg-white rounded-[28px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100 transition-all">
      {/* Header Kalender dengan Navigasi Bulan */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <CalendarDays className="w-4 h-4 text-sky-500" />
          <h3 className="text-sm font-bold text-slate-800 tracking-tight">
            {t("coach_attendance_summary") || "Ringkasan Bulan Ini"}
          </h3>
        </div>

        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={onPrevMonth}
            className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
            aria-label="Bulan Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-700 tracking-tight capitalize min-w-[110px] text-center select-none">
            {monthTitle}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
            aria-label="Bulan Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hari dalam Seminggu (Sen - Min) */}
      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
        <span>Sen</span>
        <span>Sel</span>
        <span>Rab</span>
        <span>Kam</span>
        <span>Jum</span>
        <span>Sab</span>
        <span className="text-rose-400">Min</span>
      </div>

      {/* Grid Angka Tanggal (7 Kolom dengan Offset Hari) */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {/* Slot Kosong Offset Hari Senin */}
        {Array.from({ length: mondayOffset }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-9 w-full pointer-events-none" />
        ))}

        {daysInMonth.map((day) => {
          const isPresent = presentDays.includes(day);
          const isScheduled = scheduledDays.includes(day);
          const isToday = isCurrentMonthNow && day === todayDate;
          const isSelected = day === selectedDay;

          const daySessions = sessionsThisMonth.filter((s: any) => {
            const dateStr = s.session_date || s.date || s.start_time;
            if (!dateStr) return false;
            const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (match) return parseInt(match[3], 10) === day;
            const d = new Date(dateStr);
            return !isNaN(d.getTime()) && d.getDate() === day;
          });
          const hasSession = daySessions.length > 0;

          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                onSelectDay(day);
                if (hasSession) {
                  onSelectSessionId(String(daySessions[0].id));
                }
              }}
              className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all active:scale-95 cursor-pointer ${
                isSelected
                  ? "bg-slate-900 text-white font-bold shadow-md ring-2 ring-slate-900/20 scale-105 z-10"
                  : isToday
                  ? "bg-sky-500 text-white font-bold shadow-xs ring-2 ring-sky-200 scale-105 z-10"
                  : isPresent
                  ? "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 hover:bg-emerald-100"
                  : hasSession || isScheduled
                  ? "bg-sky-50 text-sky-700 font-bold border border-sky-200 hover:bg-sky-100"
                  : "text-slate-600 hover:bg-slate-100/80"
              }`}
            >
              <span>{day}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-colors ${
                  isSelected
                    ? "bg-sky-400"
                    : isToday
                    ? "bg-white"
                    : isPresent
                    ? "bg-emerald-500"
                    : hasSession || isScheduled
                    ? "bg-sky-500"
                    : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Legend Status di Bagian Tengah */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
        <div className="flex items-center space-x-1.5 text-emerald-600 font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>
            {t("coach_attendance_present") || "Hadir"} ({presentDays.length})
          </span>
        </div>
        <div className="flex items-center space-x-1.5 text-sky-600 font-semibold">
          <span className="w-2 h-2 rounded-full bg-sky-500" />
          <span>Sesi ({scheduledDays.length})</span>
        </div>
        <div className="flex items-center space-x-1.5 text-slate-400">
          <span className="w-2 h-2 rounded-full bg-slate-300" />
          <span>{t("coach_attendance_holiday") || "Libur"}</span>
        </div>
      </div>

      {/* Selected Day Info Card */}
      {selectedDay !== null && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 text-left bg-slate-50/80 rounded-2xl p-3 border border-slate-100 transition-all animate-fadeIn">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-800 flex items-center">
              <Sparkles className="w-3.5 h-3.5 text-sky-500 mr-1.5" />
              Tanggal {selectedDay} {monthTitle}
            </span>
            {isSelectedPresent ? (
              <span className="bg-emerald-100/80 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center">
                <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                Hadir
              </span>
            ) : isSelectedScheduled || selectedDaySessions.length > 0 ? (
              <span className="bg-sky-100/80 text-sky-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                Ada Jadwal Sesi
              </span>
            ) : (
              <span className="bg-slate-200/80 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded-md">
                Tidak Ada Jadwal / Libur
              </span>
            )}
          </div>

          {selectedDaySessions.length > 0 ? (
            <div className="space-y-1.5 mt-2">
              {selectedDaySessions.map((s: any) => {
                const isActive = activeSession && String(activeSession.id) === String(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSessionId(String(s.id))}
                    className={`w-full text-left p-2 rounded-xl text-xs transition-all flex items-center justify-between cursor-pointer ${
                      isActive
                        ? "bg-sky-500 text-white font-semibold shadow-xs"
                        : "bg-white text-slate-700 border border-slate-200 hover:border-sky-300"
                    }`}
                  >
                    <div>
                      <div className="font-bold line-clamp-1">{formatSessionTitle(s)}</div>
                      <div className={`text-[11px] flex items-center mt-0.5 ${isActive ? "text-sky-100" : "text-slate-400"}`}>
                        <Clock className="w-3 h-3 mr-1" />
                        {s.start_time ? s.start_time.slice(0, 5) : "08:00"} - {s.end_time ? s.end_time.slice(0, 5) : "10:00"}
                        {getLocalizedText(s.location) || getLocalizedText(s.field) ? ` • ${getLocalizedText(s.location) || getLocalizedText(s.field)}` : ""}
                      </div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${isActive ? "bg-white/20 text-white" : "bg-sky-50 text-sky-600"}`}>
                      {isActive ? "Dipilih" : "Pilih"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1">
              {isEmployee
                ? isSelectedPresent
                  ? "Presensi pegawai telah tercatat pada tanggal ini."
                  : "Tidak ada jadwal shift khusus / belum absen pada tanggal ini."
                : isSelectedPresent
                ? "Presensi pelatih telah tercatat pada tanggal ini."
                : "Tidak ada sesi latihan Akademi yang dijadwalkan pada tanggal ini."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
