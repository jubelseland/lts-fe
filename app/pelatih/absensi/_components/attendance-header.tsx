"use client";

import React from "react";
import {
  ArrowLeft,
  CalendarDays,
  Users,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { id as dayPickerId } from "react-day-picker/locale";
import { useTranslation } from "@/store/i18n-store";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import { isoToDate, dateToIso } from "@/lib/api/coach/coach-attendance.utils";

interface AttendanceHeaderProps {
  onBack: () => void;
  isStaff: boolean;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  isCalendarOpen: boolean;
  setIsCalendarOpen: (open: boolean) => void;
  todayFormatted: string;
  currentSquad: SquadItem;
  sessionId: string | null;
  scheduledDates?: Date[];
  activeScheduledDates?: Date[];
  endedScheduledDates?: Date[];
  onOpenSquadModal: () => void;
}

export function AttendanceHeader({
  onBack,
  isStaff,
  selectedDate,
  onSelectDate,
  isCalendarOpen,
  setIsCalendarOpen,
  todayFormatted,
  currentSquad,
  sessionId,
  scheduledDates = [],
  activeScheduledDates,
  endedScheduledDates,
  onOpenSquadModal,
}: AttendanceHeaderProps) {
  const { t } = useTranslation();

  const today = React.useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const resolvedActiveDates = React.useMemo(() => {
    if (Array.isArray(activeScheduledDates)) return activeScheduledDates;
    return (scheduledDates || []).filter((d) => {
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      return copy.getTime() >= today.getTime();
    });
  }, [activeScheduledDates, scheduledDates, today]);

  const resolvedEndedDates = React.useMemo(() => {
    if (Array.isArray(endedScheduledDates)) return endedScheduledDates;
    return (scheduledDates || []).filter((d) => {
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      return copy.getTime() < today.getTime();
    });
  }, [endedScheduledDates, scheduledDates, today]);

  const totalSessionCount =
    (resolvedActiveDates.length + resolvedEndedDates.length) || (scheduledDates?.length ?? 0);

  return (
    <div className="relative bg-[#C91D2E] px-4 sm:px-5 pt-[calc(var(--safe-top)+1rem)] pb-16 overflow-hidden shadow-lg border-b border-[#C91D2E]/50 rounded-b-[32px]">
      <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-rose-950/20 rounded-full blur-2xl pointer-events-none" />

      {/* Title Bar */}
      <div className="flex items-center space-x-3.5 relative z-10 mb-6">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-white tracking-tight">{t("coach_std_attendance_title")}</h1>
            {isStaff && (
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-bold text-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-300" />
                <span>Akses Staff</span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-red-100 font-medium mt-0.5">
            {isStaff ? "Kontrol absensi seluruh kelompok usia & tim Akademi" : t("coach_std_attendance_desc")}
          </p>
        </div>
      </div>

      {/* Date & Squad Picker Row */}
      <div className="space-y-2.5 sm:space-y-3 relative z-10">
        <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full min-w-0">
          {/* Interactive Calendar Popover */}
          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="w-full min-w-0 bg-white/10 border border-white/20 hover:bg-white/20 active:scale-[0.98] rounded-2xl p-2 sm:p-2.5 flex items-center gap-1.5 sm:gap-2.5 transition-all cursor-pointer text-left group focus:outline-none overflow-hidden"
                aria-label="Pilih Tanggal Absensi"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors shrink-0">
                  <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-100 group-hover:scale-105 transition-transform" />
                </div>
                <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                  <span className="text-[9px] text-red-100 font-semibold uppercase tracking-wide truncate">
                    {t("coach_std_attendance_date_label")}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-white leading-tight truncate">{todayFormatted}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-200 group-hover:text-white transition-transform shrink-0 ml-auto" />
              </button>
            </PopoverTrigger>

            <PopoverContent
              className="w-auto p-0 border-0 shadow-2xl rounded-2xl overflow-hidden z-70 bg-white"
              align="start"
              side="bottom"
              sideOffset={8}
              onOpenAutoFocus={(e) => e.preventDefault()}
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <Calendar
                mode="single"
                locale={dayPickerId}
                captionLayout="dropdown"
                selected={isoToDate(selectedDate)}
                defaultMonth={isoToDate(selectedDate)}
                className="w-full p-3"
                classNames={{
                  root: "w-full",
                  months: "w-full",
                  month: "w-full",
                }}
                modifiers={{
                  activeScheduled: resolvedActiveDates,
                  endedScheduled: resolvedEndedDates,
                }}
                modifiersClassNames={{
                  activeScheduled:
                    "font-bold text-[#C91D2E] relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1.5 after:h-1.5 after:bg-[#C91D2E] after:rounded-full data-[selected-single=true]:after:bg-white",
                  endedScheduled:
                    "font-bold text-slate-500 relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1.5 after:h-1.5 after:bg-slate-400 after:rounded-full data-[selected-single=true]:after:bg-white",
                }}
                onSelect={(date) => {
                  if (!date) return;
                  onSelectDate(dateToIso(date));
                  setIsCalendarOpen(false);
                }}
              />
              <div className="px-3 pb-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 gap-2 flex-wrap">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#C91D2E] inline-block" />
                    <span className="font-semibold text-slate-700">Jadwal</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
                    <span className="font-semibold text-slate-700">Berakhir</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">
                  {totalSessionCount} Sesi Terjadwal
                </span>
              </div>
            </PopoverContent>
          </Popover>

          {/* Squad Selector */}
          <button
            type="button"
            onClick={onOpenSquadModal}
            className="w-full min-w-0 bg-white/10 border border-white/20 hover:bg-white/20 active:scale-[0.98] rounded-2xl p-2 sm:p-2.5 flex items-center gap-1.5 sm:gap-2.5 transition-all cursor-pointer text-left group focus:outline-none overflow-hidden"
            aria-label="Pilih Kelas / Tim"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-100 group-hover:scale-105 transition-transform" />
            </div>
            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
              <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide truncate">
                {t("coach_std_attendance_class_label")}
              </span>
              <span className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
                {currentSquad.name && currentSquad.name !== "-" ? currentSquad.name : (currentSquad.shortName || "-")}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-200 group-hover:text-white transition-transform shrink-0 ml-auto" />
          </button>
        </div>

        {/* Sub-info banner */}
        <div className="bg-white/5 border border-white/10 rounded-xl px-2.5 sm:px-3 py-1.5 flex items-center justify-between text-[10px] sm:text-[11px] text-blue-100 font-medium min-w-0 gap-2">
          <div className="flex items-center space-x-1.5 min-w-0 flex-1 overflow-hidden">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate">
              {currentSquad.id ? (
                currentSquad.ku && currentSquad.ku !== "-"
                  ? currentSquad.name && currentSquad.name !== "-" && !currentSquad.name.toLowerCase().includes(currentSquad.ku.toLowerCase())
                    ? `${currentSquad.ku} • ${currentSquad.name}`
                    : currentSquad.ku
                  : currentSquad.name || "-"
              ) : (
                "Silakan pilih kelas / tim terlebih dahulu"
              )}
            </span>
          </div>
          <span className="text-[9px] sm:text-[10px] text-blue-200/80 font-normal shrink-0 ml-1">
            {currentSquad.id ? `${currentSquad.students.length} Pemain` : "Belum Dipilih"}
          </span>
        </div>
      </div>
    </div>
  );
}
