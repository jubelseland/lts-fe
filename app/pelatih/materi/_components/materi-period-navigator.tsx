import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { FilterScope } from "../_utils/types";

interface MateriPeriodNavigatorProps {
  filterScope: FilterScope;
  weekRangeTitle: string;
  monthTitle: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

export function MateriPeriodNavigator({
  filterScope,
  weekRangeTitle,
  monthTitle,
  onPrevWeek,
  onNextWeek,
  onPrevMonth,
  onNextMonth,
}: MateriPeriodNavigatorProps) {
  if (filterScope === "all") return null;

  return (
    <div className="bg-white border border-slate-100 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-2xs flex items-center justify-between">
      <button
        onClick={filterScope === "weekly" ? onPrevWeek : onPrevMonth}
        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
        aria-label="Periode Sebelumnya"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div className="text-center">
        <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider block">
          {filterScope === "weekly" ? "Rentang Minggu" : "Periode Bulan"}
        </span>
        <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight mt-0.5">
          {filterScope === "weekly" ? weekRangeTitle : monthTitle}
        </h2>
      </div>

      <button
        onClick={filterScope === "weekly" ? onNextWeek : onNextMonth}
        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
        aria-label="Periode Berikutnya"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
