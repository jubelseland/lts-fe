import React, { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  Layers,
} from "lucide-react";
import type { FilterScope } from "../_utils/types";

interface CoachMateriHeaderProps {
  onBack: () => void;
  filterScope: FilterScope;
  onFilterScopeChange: (scope: FilterScope) => void;
  currentScopeLabel: string;
}

export function CoachMateriHeader({
  onBack,
  filterScope,
  onFilterScopeChange,
  currentScopeLabel,
}: CoachMateriHeaderProps) {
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
    <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
      <div className="flex items-center justify-between gap-2 max-w-lg mx-auto w-full">
        <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
          <button
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
              Materi Latihan
            </h1>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              Silabus Sesi Akademi
            </p>
          </div>
        </div>

        {/* DROPDOWN FILTERING (Semua, Mingguan, Bulanan) */}
        <div className="relative flex-shrink-0" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap bg-sky-50 hover:bg-sky-100/80 text-sky-600 border-sky-100"
            aria-label="Pilih Mode Filter"
          >
            {filterScope === "all" ? (
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
            ) : filterScope === "weekly" ? (
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
            ) : (
              <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
            )}
            <span className="whitespace-nowrap font-bold">
              {currentScopeLabel}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                Filter Materi
              </div>

              <button
                onClick={() => {
                  onFilterScopeChange("all");
                  setIsDropdownOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                  filterScope === "all"
                    ? "text-sky-600 font-bold bg-sky-50/50"
                    : "text-slate-700 font-medium"
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Layers className="w-4 h-4 text-sky-500" />
                  <div>
                    <span>Semua</span>
                    <span className="block text-[10px] text-slate-400 font-normal">
                      Seluruh materi kurikulum
                    </span>
                  </div>
                </div>
                {filterScope === "all" && <Check className="w-4 h-4 text-sky-600" />}
              </button>

              <button
                onClick={() => {
                  onFilterScopeChange("weekly");
                  setIsDropdownOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                  filterScope === "weekly"
                    ? "text-sky-600 font-bold bg-sky-50/50"
                    : "text-slate-700 font-medium"
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Calendar className="w-4 h-4 text-sky-500" />
                  <div>
                    <span>Mingguan</span>
                    <span className="block text-[10px] text-slate-400 font-normal">
                      Per rentang 7 hari
                    </span>
                  </div>
                </div>
                {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
              </button>

              <button
                onClick={() => {
                  onFilterScopeChange("monthly");
                  setIsDropdownOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                  filterScope === "monthly"
                    ? "text-sky-600 font-bold bg-sky-50/50"
                    : "text-slate-700 font-medium"
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <CalendarDays className="w-4 h-4 text-sky-500" />
                  <div>
                    <span>Bulanan</span>
                    <span className="block text-[10px] text-slate-400 font-normal">
                      Materi dalam satu bulan
                    </span>
                  </div>
                </div>
                {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
