"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatToIsoDate } from "../_utils";
import type { DayStatus, TrainingSession } from "../_utils/types";
import { StatusLegend } from "./status-legend";

interface MonthCalendarProps {
  currentMonthDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  selectedDay: string | null;
  onSelectDay: (iso: string | null, dayNum?: number) => void;
  allSessions: TrainingSession[];
  monthTitle: string;
  headerBanner?: React.ReactNode;
}

export function MonthCalendarView({
  onPrevMonth,
  onNextMonth,
  selectedDay,
  onSelectDay,
  allSessions,
  monthTitle,
  currentMonthDate,
  headerBanner,
}: MonthCalendarProps) {
  const gridCells = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Min, 1 = Sen
    const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells: { dateNum: number | null; dateIso: string | null; dayStatus: DayStatus }[] = [];

    for (let i = 0; i < mondayOffset; i++) {
      cells.push({ dateNum: null, dateIso: null, dayStatus: "none" });
    }

    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      const iso = formatToIsoDate(d);
      const matching = allSessions.filter((s) => s.sessionDate === iso);

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      cells.push({ dateNum: day, dateIso: iso, dayStatus });
    }

    return cells;
  }, [currentMonthDate, allSessions]);

  return (
    <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs space-y-3">
      {headerBanner}

      <div className="flex items-center justify-between px-1">
        <button
          onClick={onPrevMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
          {monthTitle}
        </h2>

        <button
          onClick={onNextMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="pt-1">
        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {gridCells.map((cell, idx) => {
            if (cell.dateNum === null) {
              return <div key={`empty-${idx}`} className="h-9 w-full" />;
            }

            const isSelected = selectedDay === cell.dateIso;

            return (
              <button
                key={cell.dateIso}
                onClick={() => onSelectDay(isSelected ? null : cell.dateIso, cell.dateNum!)}
                className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                  isSelected
                    ? "bg-slate-950 text-white shadow-xs font-bold scale-105"
                    : "text-slate-700 hover:bg-slate-200/60"
                }`}
              >
                <span>{cell.dateNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-all ${
                    cell.dayStatus === "opened"
                      ? "bg-amber-500"
                      : cell.dayStatus === "completed"
                      ? "bg-emerald-500"
                      : cell.dayStatus === "cancelled"
                      ? "bg-rose-500"
                      : cell.dayStatus === "material"
                      ? "bg-sky-500"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <StatusLegend />
    </div>
  );
}
