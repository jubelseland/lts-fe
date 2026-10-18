"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, CalendarDays, Check, ChevronDown, Trophy } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import {
  ATTENDANCE_SUMMARY_TYPES,
  ATTENDANCE_SUMMARY_TYPE_META,
  type AttendanceSummaryType,
} from "../_utils/attendance-period";

const ICONS = {
  month: Calendar,
  months: CalendarDays,
  period: Trophy,
} as const;

export function SummaryPeriodDropdown({
  value,
  onChange,
}: {
  value: AttendanceSummaryType;
  onChange: (next: AttendanceSummaryType) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const current = ATTENDANCE_SUMMARY_TYPE_META[value];
  const CurrentIcon = ICONS[current.icon];

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex cursor-pointer items-center space-x-1.5 rounded-2xl border border-sky-100 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-600 shadow-2xs transition-all hover:bg-sky-100/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
        aria-label={t("student_raport_range_open")}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <CurrentIcon className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-bold whitespace-nowrap">{t(current.labelKey)}</span>
        <ChevronDown
          className={`size-3.5 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute top-full right-0 z-50 mt-2 w-56 animate-in fade-in zoom-in-95 rounded-2xl border border-slate-100 bg-white py-1.5 shadow-xl duration-150"
        >
          <div className="border-b border-slate-50 px-3 py-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            {t("student_raport_range_title")}
          </div>
          {ATTENDANCE_SUMMARY_TYPES.map((type) => {
            const meta = ATTENDANCE_SUMMARY_TYPE_META[type];
            const Icon = ICONS[meta.icon];
            const selected = type === value;
            const accent =
              type === "current_period"
                ? "text-emerald-600"
                : "text-sky-600";

            return (
              <button
                key={type}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(type);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 ${
                  selected
                    ? `${accent} bg-sky-50/50 font-bold`
                    : "font-medium text-slate-700"
                }`}
              >
                <span className="flex items-center space-x-2.5">
                  <Icon
                    className={`size-4 ${type === "current_period" ? "text-emerald-500" : "text-sky-500"}`}
                    aria-hidden="true"
                  />
                  <span>
                    <span>{t(meta.labelKey)}</span>
                    <span className="block text-[10px] font-normal text-slate-400">
                      {t(meta.descKey)}
                    </span>
                  </span>
                </span>
                {selected ? <Check className={`size-4 ${accent}`} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
