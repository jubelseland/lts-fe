"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  XCircle,
} from "lucide-react";
import { useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { useTranslation } from "@/store/i18n-store";
import {
  ATTENDANCE_STATUS_I18N,
  ATTENDANCE_STATUS_STYLES,
  weekdayInitials,
  type AttendanceMonthSlide,
  type AttendanceRecord,
  type AttendanceStatus,
} from "../_utils";
import { AttendanceMonthSlideView } from "./attendance-month-slide";

const STATUS_ICONS: Record<AttendanceStatus, ReactNode> = {
  hadir: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  izin: <Clock className="h-4 w-4 text-sky-600" />,
  sakit: <AlertCircle className="h-4 w-4 text-orange-600" />,
  alpa: <XCircle className="h-4 w-4 text-rose-600" />,
};

const LEGEND_STATUSES: AttendanceStatus[] = ["hadir", "izin", "sakit", "alpa"];
const WINDOW_SIZE = 3;
const WINDOW_PANEL_WIDTH = 100 / WINDOW_SIZE;
const WINDOW_TRACK_WIDTH = WINDOW_SIZE * 100;

interface AttendanceCalendarProps {
  monthName: string;
  year: number;
  periodKey: string;
  periodKeys: string[];
  periodIndex: number;
  monthSlides: AttendanceMonthSlide[];
  canGoPrev: boolean;
  canGoNext: boolean;
  todayDate: number | null;
  selectedDateValue: number;
  selectedRecord?: AttendanceRecord;
  onPeriodChange: (periodKey: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (date: number) => void;
}

export function AttendanceCalendar({
  monthName,
  year,
  periodKey,
  periodKeys,
  periodIndex,
  monthSlides,
  canGoPrev,
  canGoNext,
  todayDate,
  selectedDateValue,
  selectedRecord,
  onPeriodChange,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: AttendanceCalendarProps) {
  const { t, lang } = useTranslation();
  const weekdays = weekdayInitials(lang);
  const safeIndex = Math.max(0, periodIndex);
  const { swipeOffsetX, isSwiping, containerWidth, ...swipeHandlers } = useSwipeTabs({
    value: periodKey,
    values: periodKeys,
    onValueChange: onPeriodChange,
  });

  const windowSlides = [
    monthSlides[safeIndex - 1] ?? null,
    monthSlides[safeIndex] ?? null,
    monthSlides[safeIndex + 1] ?? null,
  ];

  const statusLabel = (status: AttendanceStatus) => t(ATTENDANCE_STATUS_I18N[status]);

  const handleSelectDate = (dateNum: number) => {
    onSelectDate(dateNum);
    const activeSlide = monthSlides[safeIndex];
    const record = activeSlide?.attendanceRecords[dateNum];
    const badge = record ? ATTENDANCE_STATUS_STYLES[record.status] : null;

    if (record && badge) {
      toast.info(
        t("student_attendance_toast_status")
          .replace("{date}", String(dateNum))
          .replace("{month}", monthName)
          .replace("{status}", statusLabel(record.status)),
        {
          description: t("student_attendance_toast_session").replace(
            "{title}",
            record.sessionTitle,
          ),
          duration: 1500,
        },
      );
      return;
    }

    toast.info(
      t("student_attendance_toast_empty_title")
        .replace("{date}", String(dateNum))
        .replace("{month}", monthName)
        .replace("{year}", String(year)),
      {
        description: t("student_attendance_toast_empty_desc"),
        duration: 1500,
      },
    );
  };

  const selectedBadge = selectedRecord
    ? ATTENDANCE_STATUS_STYLES[selectedRecord.status]
    : null;

  const titleTrackStyle = {
    width: `${WINDOW_TRACK_WIDTH}%`,
    transform: `translate3d(-${WINDOW_PANEL_WIDTH}%, 0, 0)`,
    transition: isSwiping ? "none" : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
  } as const;
  const gridTrackStyle = {
    width: `${WINDOW_TRACK_WIDTH}%`,
    transform: containerWidth > 0
      ? `translate3d(${-containerWidth + swipeOffsetX}px, 0, 0)`
      : `translate3d(-${WINDOW_PANEL_WIDTH}%, 0, 0)`,
    transition: isSwiping ? "none" : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
    willChange: isSwiping ? "transform" : "auto",
  } as const;

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_6px_25px_rgba(0,0,0,0.04)] sm:p-6">
      <div className="mb-4 flex items-center gap-1 border-b border-slate-100 pb-4">
        <button
          type="button"
          data-no-tab-swipe
          onClick={onPrevMonth}
          disabled={!canGoPrev}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-600 active:scale-95 disabled:cursor-default disabled:opacity-30"
          aria-label={t("student_attendance_prev_month")}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center" style={titleTrackStyle}>
            {windowSlides.map((slide, slot) => (
              <div
                key={slide?.periodKey ?? `month-empty-${slot}`}
                className="min-w-0 shrink-0 px-1"
                style={{ width: `${WINDOW_PANEL_WIDTH}%` }}
              >
                <span className="block truncate text-[15px] font-black tracking-tight whitespace-nowrap text-slate-900">
                  {slide?.periodLabel ?? ""}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[10px] font-bold text-slate-500">
          {LEGEND_STATUSES.map((status) => (
            <span key={status} className="flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${ATTENDANCE_STATUS_STYLES[status].dot}`} />
              {statusLabel(status)}
            </span>
          ))}
        </div>

        <button
          type="button"
          data-no-tab-swipe
          onClick={onNextMonth}
          disabled={!canGoNext}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-600 active:scale-95 disabled:cursor-default disabled:opacity-30"
          aria-label={t("student_attendance_next_month")}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div
        {...swipeHandlers}
        data-allow-tab-swipe
        className="touch-pan-y overflow-hidden"
      >
        <div className="flex items-start" style={gridTrackStyle}>
          {windowSlides.map((slide, slot) => (
            <div
              key={slide?.periodKey ?? `grid-empty-${slot}`}
              className="min-w-0 shrink-0 p-1.5"
              style={{ width: `${WINDOW_PANEL_WIDTH}%` }}
              aria-hidden={slot !== 1}
            >
              {slide ? (
                <AttendanceMonthSlideView
                  slide={slide}
                  weekdays={weekdays}
                  selectedDateValue={selectedDateValue}
                  isActive={slot === 1}
                  onSelectDate={handleSelectDate}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {selectedRecord && selectedBadge && (
        <div className="mt-4 border-t border-slate-100 pt-3.5">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-extrabold text-slate-800">
                {t("student_attendance_date_label")
                  .replace("{date}", String(selectedRecord.date))
                  .replace("{month}", monthName)}{" "}
                · {selectedRecord.sessionTitle}
              </span>
              <span
                className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${selectedBadge.cardBg}`}
              >
                {STATUS_ICONS[selectedRecord.status]}
                {statusLabel(selectedRecord.status)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-400" />
                {selectedRecord.coachName}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {selectedRecord.time}
              </span>
              {selectedRecord.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {selectedRecord.location}
                </span>
              )}
            </div>
            {selectedRecord.note && (
              <p className="mt-2 border-t border-slate-200/60 pt-2 text-[11px] text-slate-600 italic">
                {t("student_attendance_note").replace("{note}", selectedRecord.note)}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-400">
        <span>{t("student_attendance_recap")}</span>
        {todayDate ? (
          <span className="rounded-md border border-rose-100 bg-rose-50 px-2 py-0.5 font-bold text-[#C91D2E]">
            {t("student_attendance_today").replace("{date}", String(todayDate))}
          </span>
        ) : (
          <span className="font-medium text-slate-400">
            {t("student_attendance_other_month")}
          </span>
        )}
      </div>
    </div>
  );
}
