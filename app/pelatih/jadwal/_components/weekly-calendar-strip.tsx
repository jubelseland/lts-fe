"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StatusLegend } from "./status-legend";
import { MONTH_SHORT_NAMES } from "../_utils";
import type { DayStatus } from "../_utils/types";

export interface WeekDayItem {
  dateObj: Date;
  dateIso: string;
  dateNum: string;
  dayShort: string;
  dayFull: string;
  dayStatus: DayStatus;
  isToday: boolean;
}

interface WeeklyCalendarStripProps {
  weekRangeTitle: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  weekDays: WeekDayItem[];
  selectedDay: string | null;
  onSelectDay: (iso: string | null, dateObj?: Date, dayFull?: string, dateNum?: string) => void;
}

export function WeeklyCalendarStrip({
  weekRangeTitle,
  onPrevWeek,
  onNextWeek,
  weekDays,
  selectedDay,
  onSelectDay,
}: WeeklyCalendarStripProps) {
  return (
    <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3 px-1">
        <button
          type="button"
          onClick={onPrevWeek}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
          aria-label="Minggu Sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight text-center select-none">
          {weekRangeTitle}
        </h2>

        <button
          type="button"
          onClick={onNextWeek}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
          aria-label="Minggu Berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {weekDays.map((item) => {
          const isSelected = selectedDay === item.dateIso;
          return (
            <button
              key={item.dateIso}
              type="button"
              onClick={() => onSelectDay(isSelected ? null : item.dateIso, item.dateObj, item.dayFull, item.dateNum)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition-all cursor-pointer select-none ${
                isSelected
                  ? "bg-slate-950 text-white shadow-md scale-[1.03]"
                  : "hover:bg-slate-200/50"
              }`}
            >
              <span
                className={`text-[11px] font-semibold mb-1 transition-colors ${
                  isSelected ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {item.dayShort}
              </span>
              <span
                className={`text-sm sm:text-base font-extrabold leading-none ${
                  isSelected ? "text-white" : "text-slate-800"
                }`}
              >
                {item.dateNum}
              </span>

              <span
                className={`w-1.5 h-1.5 rounded-full mt-2 transition-all shrink-0 ${
                  item.dayStatus === "material"
                    ? "bg-[#2563EB]"
                    : item.dayStatus === "opened"
                    ? "bg-[#F59E0B]"
                    : item.dayStatus === "completed"
                    ? "bg-[#10B981]"
                    : item.dayStatus === "cancelled"
                    ? "bg-[#EF4444]"
                    : isSelected
                    ? "bg-slate-400"
                    : "bg-slate-300"
                }`}
              />
            </button>
          );
        })}
      </div>

      <StatusLegend />
    </div>
  );
}
