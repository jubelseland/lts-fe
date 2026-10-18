export const ATTENDANCE_SUMMARY_TYPES = [
  "this_month",
  "last_2_months",
  "last_3_months",
  "current_period",
] as const;

export type AttendanceSummaryType = (typeof ATTENDANCE_SUMMARY_TYPES)[number];

export const DEFAULT_ATTENDANCE_SUMMARY_TYPE: AttendanceSummaryType = "this_month";

export const ATTENDANCE_SUMMARY_TYPE_META: Record<
  AttendanceSummaryType,
  {
    labelKey:
      | "student_raport_range_month"
      | "student_raport_range_2_months"
      | "student_raport_range_3_months"
      | "student_raport_range_period";
    descKey:
      | "student_raport_range_month_desc"
      | "student_raport_range_2_months_desc"
      | "student_raport_range_3_months_desc"
      | "student_raport_range_period_desc";
    icon: "month" | "months" | "period";
  }
> = {
  this_month: {
    labelKey: "student_raport_range_month",
    descKey: "student_raport_range_month_desc",
    icon: "month",
  },
  last_2_months: {
    labelKey: "student_raport_range_2_months",
    descKey: "student_raport_range_2_months_desc",
    icon: "months",
  },
  last_3_months: {
    labelKey: "student_raport_range_3_months",
    descKey: "student_raport_range_3_months_desc",
    icon: "months",
  },
  current_period: {
    labelKey: "student_raport_range_period",
    descKey: "student_raport_range_period_desc",
    icon: "period",
  },
};

export type AttendanceMonthQuery = {
  month: number;
  year: number;
};

export type AttendanceRange = {
  type: AttendanceSummaryType;
  from: string;
  until: string;
  months: AttendanceMonthQuery[];
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toYmd(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function isAfterDay(
  left: { year: number; month: number; day: number },
  right: { year: number; month: number; day: number },
) {
  if (left.year !== right.year) return left.year > right.year;
  if (left.month !== right.month) return left.month > right.month;
  return left.day > right.day;
}

function parseUtcParts(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function monthsInRange(from: AttendanceMonthQuery, until: AttendanceMonthQuery) {
  const months: AttendanceMonthQuery[] = [];
  const cursor = new Date(from.year, from.month - 1, 1);
  const end = new Date(until.year, until.month - 1, 1);

  while (cursor.getTime() <= end.getTime()) {
    months.push({
      month: cursor.getMonth() + 1,
      year: cursor.getFullYear(),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

export function getAttendanceRange(
  type: AttendanceSummaryType,
  period?: { start: string | null; end: string | null } | null,
  now = new Date(),
): AttendanceRange {
  const today = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
  const until = toYmd(today.year, today.month, today.day);

  if (type === "current_period") {
    const start = parseUtcParts(period?.start);
    const end = parseUtcParts(period?.end);

    if (start) {
      const displayUntil = end ?? today;
      const fetchUntil = end && !isAfterDay(end, today) ? end : today;

      return {
        type,
        from: toYmd(start.year, start.month, start.day),
        until: toYmd(displayUntil.year, displayUntil.month, displayUntil.day),
        months: monthsInRange(start, fetchUntil),
      };
    }
  }

  const monthCount = type === "last_3_months" ? 3 : type === "last_2_months" ? 2 : 1;
  const startMonth = new Date(today.year, today.month - monthCount, 1);
  const from = {
    year: startMonth.getFullYear(),
    month: startMonth.getMonth() + 1,
    day: 1,
  };

  return {
    type,
    from: toYmd(from.year, from.month, from.day),
    until,
    months: monthsInRange(from, today),
  };
}

export function getAttendanceRangeFromReport(
  type: AttendanceSummaryType,
  report?: { training_period?: { start_date?: string | null; end_date?: string | null } | null } | null,
) {
  return getAttendanceRange(type, {
    start: report?.training_period?.start_date ?? null,
    end: report?.training_period?.end_date ?? null,
  });
}
