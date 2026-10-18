"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  formatTrainingPeriodRange,
  type ReportPeriodOption,
} from "@/lib/api/reports/reports.catalog";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/store/i18n-store";

interface ReportFilterSheetProps {
  open: boolean;
  periods: ReportPeriodOption[];
  value: string | null;
  onChange: (periodId: string | null) => void;
  onClose: () => void;
  onReset: () => void;
  onApply: () => void;
}

function PeriodChoice({
  checked,
  label,
  description,
  badge,
  onSelect,
}: {
  checked: boolean;
  label: string;
  description?: string | null;
  badge?: string | null;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "flex w-full cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.99]",
        checked
          ? "border-sky-300 bg-sky-50 shadow-sm"
          : "border-slate-100 bg-white hover:border-slate-200",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
          checked ? "border-sky-500 bg-sky-500" : "border-slate-300 bg-white",
        )}
        aria-hidden="true"
      >
        {checked ? <span className="size-1.5 rounded-full bg-white" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-bold text-slate-800">{label}</span>
          {badge ? (
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
              {badge}
            </span>
          ) : null}
        </span>
        {description ? (
          <span className="mt-0.5 block text-xs font-medium text-slate-500">{description}</span>
        ) : null}
      </span>
    </button>
  );
}

export function ReportFilterSheet({
  open,
  periods,
  value,
  onChange,
  onClose,
  onReset,
  onApply,
}: ReportFilterSheetProps) {
  const { t, lang } = useTranslation();
  const titleId = "report-filter-title";

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy={titleId} showClose={false}>
      <div>
        <p className="text-[10px] font-bold tracking-[0.18em] text-sky-600 uppercase">
          {t("student_raport_filter")}
        </p>
        <h3 id={titleId} className="mt-0.5 text-lg font-bold text-slate-900">
          {t("student_raport_filter_title")}
        </h3>
      </div>

      <div role="radiogroup" aria-labelledby={titleId} className="mt-5 space-y-2.5">
        <PeriodChoice
          checked={value === null}
          label={t("student_raport_filter_all")}
          description={t("student_raport_filter_all_desc")}
          onSelect={() => onChange(null)}
        />

        {periods.map((period) => (
          <PeriodChoice
            key={period.id}
            checked={value === period.id}
            label={period.name}
            description={formatTrainingPeriodRange(period.startDate, period.endDate, lang)}
            badge={period.isActive ? t("student_raport_filter_active") : null}
            onSelect={() => onChange(period.id)}
          />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onReset}
          className="h-12 cursor-pointer rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.98]"
        >
          {t("student_raport_filter_reset")}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="h-12 cursor-pointer rounded-full bg-sky-500 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.98]"
        >
          {t("student_raport_filter_apply")}
        </button>
      </div>
    </BottomSheet>
  );
}
