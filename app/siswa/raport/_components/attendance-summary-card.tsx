"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, RefreshCw } from "lucide-react";
import { formatTrainingPeriodRange } from "@/lib/api/reports/reports.catalog";
import { useTranslation } from "@/store/i18n-store";
import type { AttendanceSliceId, ReportAttendanceChart } from "../_utils/attendance-chart";
import { useCountUp } from "../_utils/use-count-up";
import { GappedDonut } from "./gapped-donut";

const LEGEND_TOP: AttendanceSliceId[] = ["present", "permission", "sick"];
const LEGEND_BOTTOM: AttendanceSliceId[] = ["alpha", "unrecorded"];

const SLICE_LABELS: Record<
  AttendanceSliceId,
  | "student_raport_present"
  | "student_raport_permission"
  | "student_raport_sick"
  | "student_raport_alpha"
  | "student_raport_unrecorded"
> = {
  present: "student_raport_present",
  permission: "student_raport_permission",
  sick: "student_raport_sick",
  alpha: "student_raport_alpha",
  unrecorded: "student_raport_unrecorded",
};

function LegendRow({
  ids,
  columns,
  chart,
  selectedId,
  onSelect,
}: {
  ids: AttendanceSliceId[];
  columns: 2 | 3;
  chart: ReportAttendanceChart;
  selectedId: AttendanceSliceId | null;
  onSelect: (id: AttendanceSliceId) => void;
}) {
  const { t } = useTranslation();

  return (
    <ul className={`grid gap-2 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {ids.map((id) => {
        const slice = chart.slices.find((item) => item.id === id);
        if (!slice) return null;
        const selected = selectedId === id;

        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={selected}
              className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-2xl bg-slate-50 py-2.5 touch-manipulation transition-[border-color,background-color] duration-200 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 ${
                columns === 3 ? "px-2" : "px-3"
              }`}
              style={{
                borderWidth: 1.5,
                borderStyle: "dashed",
                borderColor: selected ? slice.color : "transparent",
                backgroundColor: selected ? `${slice.color}14` : undefined,
              }}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold leading-tight text-slate-600">
                  {t(SLICE_LABELS[id])}
                </span>
              </span>
              <span className="ml-1 shrink-0 text-sm font-black text-slate-900">{slice.value}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function AttendanceSummaryCard({
  chart,
  isLoading,
  isError,
  isFetching,
  onRetry,
}: {
  chart: ReportAttendanceChart | null;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}) {
  const pathname = usePathname();
  const { t, lang } = useTranslation();
  const [selectedId, setSelectedId] = useState<AttendanceSliceId | null>(null);
  const selectedSlice = selectedId
    ? (chart?.slices.find((slice) => slice.id === selectedId) ?? null)
    : null;
  const targetPercentage = selectedSlice?.percentage ?? chart?.percentage ?? 0;
  const animatedPercentage = useCountUp(
    targetPercentage,
    undefined,
    `${pathname}:${chart?.periodFrom ?? ""}:${chart?.periodUntil ?? ""}`,
  );
  const periodLabel = chart
    ? formatTrainingPeriodRange(chart.periodFrom, chart.periodUntil, lang)
    : null;
  const description = chart
    ? chart.slices.map((slice) => `${t(SLICE_LABELS[slice.id])} ${slice.value}`).join(", ")
    : t("student_raport_summary_title");
  const percentageLabel = Number.isInteger(animatedPercentage)
    ? `${animatedPercentage}%`
    : `${animatedPercentage.toFixed(1)}%`;

  useEffect(() => {
    setSelectedId(null);
  }, [chart?.periodFrom, chart?.periodUntil]);

  const handleSelect = (id: AttendanceSliceId) => {
    setSelectedId((current) => (current === id ? null : id));
  };

  return (
    <section
      aria-labelledby="attendance-summary-title"
      className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-sky-600 uppercase">
            {t("student_raport_summary_title")}
          </p>
          <h2 id="attendance-summary-title" className="mt-1 text-base font-bold text-slate-900">
            {periodLabel || t("student_raport_summary_title")}
          </h2>
        </div>
        {chart ? (
          <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-slate-500">
            {chart.totalSessions} {t("student_raport_summary_total")}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col items-center" aria-hidden="true">
          <div className="size-[220px] animate-pulse rounded-full bg-slate-100" />
          <div className="mt-6 w-full space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-12 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1].map((item) => (
                <div key={item} className="h-12 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          </div>
        </div>
      ) : isError ? (
        <div className="mt-6 flex flex-col items-center py-6 text-center">
          <AlertCircle className="mb-2 size-8 text-rose-300" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-600">
            {t("student_raport_summary_error")}
          </p>
          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {t("student_raport_retry")}
          </button>
        </div>
      ) : chart ? (
        <>
          <div className="mt-5 mb-1 px-2">
            <GappedDonut
              slices={chart.slices}
              totalSessions={chart.totalSessions}
              label={percentageLabel}
              caption={
                selectedSlice
                  ? t(SLICE_LABELS[selectedSlice.id])
                  : t("student_raport_summary_center")
              }
              description={`${t("student_raport_summary_center")} ${chart.percentageLabel}. ${description}`}
              selectedId={selectedId}
              onSelect={handleSelect}
            />
          </div>

          {chart.totalSessions === 0 ? (
            <p className="mt-1 text-center text-xs font-medium text-slate-400">
              {t("student_raport_summary_empty")}
            </p>
          ) : null}

          <div className="mt-5 space-y-2">
            <LegendRow
              ids={LEGEND_TOP}
              columns={3}
              chart={chart}
              selectedId={selectedId}
              onSelect={handleSelect}
            />
            <LegendRow
              ids={LEGEND_BOTTOM}
              columns={2}
              chart={chart}
              selectedId={selectedId}
              onSelect={handleSelect}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}
