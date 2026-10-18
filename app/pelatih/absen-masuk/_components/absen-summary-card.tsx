"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  Trophy,
} from "lucide-react";
import { GappedDonut } from "./gapped-donut";
import { useCountUp } from "../_utils/use-count-up";
import {
  type AttendancePeriodFilter,
  type CoachAttendanceSlice,
  type CoachAttendanceSliceId,
  type CoachAttendanceSummaryData,
} from "../_utils/attendance-summary.types";

const ROW_TOP: CoachAttendanceSliceId[] = ["present", "late", "permission"];
const ROW_BOTTOM: CoachAttendanceSliceId[] = ["sick", "alpha", "unrecorded"];

interface FilterOption {
  type: AttendancePeriodFilter;
  label: string;
  desc: string;
  icon: typeof Calendar;
}

const FILTER_OPTIONS: FilterOption[] = [
  {
    type: "this_month",
    label: "Bulan Ini",
    desc: "Ringkasan kehadiran bulan berjalan",
    icon: Calendar,
  },
  {
    type: "current_period",
    label: "Periode",
    desc: "Seluruh semester / periode aktif",
    icon: Trophy,
  },
];

interface AbsenSummaryCardProps {
  summaryData: CoachAttendanceSummaryData;
  filterType: AttendancePeriodFilter;
  onFilterChange: (next: AttendancePeriodFilter) => void;
  isLoading?: boolean;
  isEmployee?: boolean;
}

export function AbsenSummaryCard({
  summaryData,
  filterType,
  onFilterChange,
  isLoading = false,
  isEmployee = false,
}: AbsenSummaryCardProps) {
  const [selectedId, setSelectedId] = useState<CoachAttendanceSliceId | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  const selectedSlice = useMemo(() => {
    return selectedId ? summaryData.slices.find((s) => s.id === selectedId) ?? null : null;
  }, [selectedId, summaryData.slices]);

  const targetPercentage = selectedSlice ? selectedSlice.percentage : summaryData.percentage;
  const animatedPercentage = useCountUp(
    targetPercentage,
    undefined,
    `${summaryData.periodRangeLabel}:${filterType}:${selectedId ?? "all"}`
  );

  const percentageLabel = Number.isInteger(animatedPercentage)
    ? `${animatedPercentage}%`
    : `${animatedPercentage.toFixed(1)}%`;

  const centerCaption = selectedSlice ? selectedSlice.label.toUpperCase() : "KEHADIRAN";

  const handleSelect = (id: CoachAttendanceSliceId) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const currentOption = FILTER_OPTIONS.find((opt) => opt.type === filterType) || FILTER_OPTIONS[0];
  const CurrentIcon = currentOption.icon;

  const renderLegendRow = (ids: CoachAttendanceSliceId[]) => {
    return (
      <ul className="grid grid-cols-3 gap-2">
        {ids.map((id) => {
          const slice = summaryData.slices.find((s) => s.id === id);
          if (!slice) return null;
          const isSelected = selectedId === id;

          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => handleSelect(id)}
                aria-pressed={isSelected}
                className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-2.5 py-2 touch-manipulation transition-[border-color,background-color,transform] duration-200 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30"
                style={{
                  borderWidth: 1.5,
                  borderStyle: "dashed",
                  borderColor: isSelected ? slice.color : "transparent",
                  backgroundColor: isSelected ? `${slice.color}14` : undefined,
                }}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold leading-tight text-slate-600 truncate">
                    {slice.label}
                  </span>
                </span>
                <span className="ml-1 shrink-0 text-xs sm:text-sm font-black text-slate-900 tabular-nums">
                  {slice.value}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  if (isLoading) {
    return (
      <section className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-xs animate-pulse">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="h-3 w-28 bg-slate-200 rounded" />
            <div className="h-5 w-48 bg-slate-200 rounded" />
          </div>
          <div className="h-6 w-20 bg-slate-100 rounded-full" />
        </div>
        <div className="mt-6 flex justify-center">
          <div className="size-[220px] rounded-full bg-slate-100" />
        </div>
        <div className="mt-6 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 rounded-2xl bg-slate-100" />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 rounded-2xl bg-slate-100" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="coach-attendance-summary-title"
      className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all"
    >
      {/* Header Card */}
      <div className="space-y-1">
        {/* Row 1: Category Tag & Filter Dropdown */}
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold tracking-[0.16em] text-sky-600 uppercase">
            RINGKASAN KEHADIRAN
          </p>

          {/* Dropdown Filter Periode / Bulan */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex cursor-pointer items-center space-x-1.5 rounded-2xl border border-sky-100 bg-sky-50 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-sky-600 shadow-2xs transition-all hover:bg-sky-100/80 active:scale-95"
              aria-label="Pilih Rentang Filter"
            >
              <CurrentIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="font-bold whitespace-nowrap">{currentOption.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div
                role="listbox"
                className="absolute top-full right-0 z-50 mt-2 w-52 animate-in fade-in zoom-in-95 rounded-2xl border border-slate-100 bg-white py-1.5 shadow-xl duration-150"
              >
                <div className="border-b border-slate-50 px-3 py-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Filter Periode Kehadiran
                </div>
                {FILTER_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = opt.type === filterType;
                  const isPeriod = opt.type === "current_period";
                  const accent = isPeriod ? "text-emerald-600" : "text-sky-600";

                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => {
                        onFilterChange(opt.type);
                        setIsDropdownOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 ${
                        selected ? `${accent} bg-sky-50/50 font-bold` : "font-medium text-slate-700"
                      }`}
                    >
                      <span className="flex items-center space-x-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isPeriod ? "text-emerald-500" : "text-sky-500"
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block font-semibold">{opt.label}</span>
                          <span className="block text-[10px] font-normal text-slate-400 truncate">
                            {opt.desc}
                          </span>
                        </span>
                      </span>
                      {selected && <Check className={`w-4 h-4 shrink-0 ${accent}`} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Date Range Label & Total Sessions/Days Badge */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <h2
            id="coach-attendance-summary-title"
            className="text-xs sm:text-sm md:text-base font-extrabold text-slate-900 tracking-tight truncate"
          >
            {summaryData.periodRangeLabel}
          </h2>

          <span className="shrink-0 rounded-full bg-slate-50 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-slate-500 border border-slate-100/80">
            {summaryData.totalSessions} Total {isEmployee ? "hari" : "sesi"}
          </span>
        </div>
      </div>

      {/* Center Donut Chart */}
      <div className="mt-5 mb-1 px-2">
        <GappedDonut
          slices={summaryData.slices}
          totalSessions={summaryData.totalSessions}
          label={percentageLabel}
          caption={centerCaption}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      </div>

      {summaryData.totalSessions === 0 && (
        <p className="mt-1 text-center text-xs font-medium text-slate-400">
          Belum ada jadwal sesi tercatat untuk periode ini.
        </p>
      )}

      {/* Status Legend Pills (2 rows of 3 columns) */}
      <div className="mt-5 space-y-2">
        {renderLegendRow(ROW_TOP)}
        {renderLegendRow(ROW_BOTTOM)}
      </div>
    </section>
  );
}
