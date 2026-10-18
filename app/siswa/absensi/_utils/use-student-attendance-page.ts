"use client";

import { useMemo, useState } from "react";
import {
  useStudentAttendance,
  useStudentAttendanceSummary,
} from "@/lib/api/students/use-students";
import { useTranslation } from "@/store/i18n-store";
import { mapAttendanceMonth } from "./attendance-map";
import {
  buildPeriodKeys,
  formatMonthName,
  formatPeriodLabel,
  getMonthLayout,
  parsePeriodKey,
  shiftPeriod,
  toPeriodKey,
} from "./periods";
import type { AttendanceMonthSlide, AttendanceRecord } from "./types";

function recordsForPeriod(
  response: unknown,
  year: number,
  month: number,
): Record<number, AttendanceRecord> {
  return mapAttendanceMonth(response, null, year, month).attendanceRecords;
}

export function useStudentAttendancePage() {
  const { lang } = useTranslation();
  const now = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(() => now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState<number | null>(null);

  const periodKeys = useMemo(() => buildPeriodKeys(now), [now]);
  const periodKey = toPeriodKey(currentYear, currentMonth);
  const previousPeriod = shiftPeriod(currentYear, currentMonth, -1);
  const nextPeriod = shiftPeriod(currentYear, currentMonth, 1);

  const attendanceQuery = useStudentAttendance({
    month: currentMonth,
    year: currentYear,
  });
  const previousQuery = useStudentAttendance({
    month: previousPeriod.month,
    year: previousPeriod.year,
  });
  const nextQuery = useStudentAttendance({
    month: nextPeriod.month,
    year: nextPeriod.year,
  });
  const summaryQuery = useStudentAttendanceSummary({
    month: currentMonth,
    year: currentYear,
  });

  const { attendanceRecords, summaryStats } = useMemo(
    () =>
      mapAttendanceMonth(
        attendanceQuery.data,
        summaryQuery.data,
        currentYear,
        currentMonth,
      ),
    [attendanceQuery.data, summaryQuery.data, currentYear, currentMonth],
  );

  const recordsByPeriod = useMemo(() => {
    return {
      [periodKey]: attendanceRecords,
      [toPeriodKey(previousPeriod.year, previousPeriod.month)]: recordsForPeriod(
        previousQuery.data,
        previousPeriod.year,
        previousPeriod.month,
      ),
      [toPeriodKey(nextPeriod.year, nextPeriod.month)]: recordsForPeriod(
        nextQuery.data,
        nextPeriod.year,
        nextPeriod.month,
      ),
    };
  }, [
    attendanceRecords,
    nextPeriod.month,
    nextPeriod.year,
    nextQuery.data,
    periodKey,
    previousPeriod.month,
    previousPeriod.year,
    previousQuery.data,
  ]);

  const monthSlides = useMemo<AttendanceMonthSlide[]>(
    () =>
      periodKeys.flatMap((key) => {
        const parsed = parsePeriodKey(key);
        if (!parsed) return [];
        return [
          {
            periodKey: key,
            year: parsed.year,
            month: parsed.month,
            periodLabel: formatPeriodLabel(parsed.year, parsed.month, lang),
            monthName: formatMonthName(parsed.month, lang),
            ...getMonthLayout(parsed.year, parsed.month, now),
            attendanceRecords: recordsByPeriod[key] ?? {},
          },
        ];
      }),
    [lang, now, periodKeys, recordsByPeriod],
  );

  const attendanceDates = Object.keys(attendanceRecords).map(Number);
  const selectedDateValue =
    selectedDate ??
    (attendanceDates.length > 0 ? Math.max(...attendanceDates) : now.getDate());

  const currentMonthName = formatMonthName(currentMonth, lang);
  const periodLabel = formatPeriodLabel(currentYear, currentMonth, lang);
  const periodIndex = periodKeys.indexOf(periodKey);
  const todayDate =
    now.getFullYear() === currentYear && now.getMonth() + 1 === currentMonth
      ? now.getDate()
      : null;

  const setPeriod = (key: string) => {
    const parsed = parsePeriodKey(key);
    if (!parsed || key === periodKey) return;
    setSelectedDate(null);
    setCurrentYear(parsed.year);
    setCurrentMonth(parsed.month);
  };

  const handlePrevMonth = () => {
    if (periodIndex <= 0) return;
    const previous = periodKeys[periodIndex - 1];
    if (previous) setPeriod(previous);
  };

  const handleNextMonth = () => {
    if (periodIndex < 0 || periodIndex >= periodKeys.length - 1) return;
    const next = periodKeys[periodIndex + 1];
    if (next) setPeriod(next);
  };

  return {
    currentYear,
    currentMonthName,
    periodLabel,
    periodKey,
    periodKeys,
    periodIndex,
    monthSlides,
    canGoPrev: periodIndex > 0,
    canGoNext: periodIndex >= 0 && periodIndex < periodKeys.length - 1,
    isLoading: attendanceQuery.isLoading || summaryQuery.isLoading,
    summaryStats,
    attendanceRecords,
    selectedDateValue,
    selectedRecord: attendanceRecords[selectedDateValue],
    todayDate,
    setPeriod,
    handlePrevMonth,
    handleNextMonth,
    selectDate: setSelectedDate,
  };
}
