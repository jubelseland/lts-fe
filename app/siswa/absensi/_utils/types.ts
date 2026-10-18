export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";

export interface AttendanceRecord {
  date: number;
  status: AttendanceStatus;
  sessionTitle: string;
  coachName: string;
  time: string;
  location?: string;
  note?: string;
}

export interface AttendanceSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
}

export interface AttendanceDateParts {
  year: number;
  month: number;
  day: number;
}

export interface AttendanceMonthSlide {
  periodKey: string;
  year: number;
  month: number;
  periodLabel: string;
  monthName: string;
  emptyOffset: number;
  totalDays: number;
  todayDate: number | null;
  attendanceRecords: Record<number, AttendanceRecord>;
}

export const EMPTY_ATTENDANCE_SUMMARY: AttendanceSummary = {
  hadir: 0,
  izin: 0,
  sakit: 0,
  alpa: 0,
};

export const ATTENDANCE_STATUS_STYLES: Record<
  AttendanceStatus,
  {
    bg: string;
    cardBg: string;
    dot: string;
  }
> = {
  hadir: {
    bg: "bg-emerald-500 text-white shadow-emerald-500/30",
    cardBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  izin: {
    bg: "bg-sky-500 text-white shadow-sky-500/30",
    cardBg: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
  },
  sakit: {
    bg: "bg-orange-500 text-white shadow-orange-500/30",
    cardBg: "bg-orange-50 text-orange-700 border-orange-200",
    dot: "bg-orange-500",
  },
  alpa: {
    bg: "bg-rose-500 text-white shadow-rose-500/30",
    cardBg: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};

export const ATTENDANCE_STATUS_I18N = {
  hadir: "student_attendance_status_hadir",
  izin: "student_attendance_status_izin",
  sakit: "student_attendance_status_sakit",
  alpa: "student_attendance_status_alpa",
} as const;
