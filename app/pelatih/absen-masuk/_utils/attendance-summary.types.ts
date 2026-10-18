export const ATTENDANCE_SLICE_COLORS = {
  present: "#22c55e",
  late: "#eab308",
  permission: "#3b82f6",
  sick: "#f97316",
  alpha: "#ef4444",
  unrecorded: "#64748b",
} as const;

export const ATTENDANCE_EMPTY_COLOR = "#f1f5f9";

export type CoachAttendanceSliceId = keyof typeof ATTENDANCE_SLICE_COLORS;

export type AttendancePeriodFilter = "this_month" | "current_period";

export interface CoachAttendanceSlice {
  id: CoachAttendanceSliceId;
  label: string;
  value: number;
  percentage: number;
  color: string;
}

export interface CoachAttendanceSummaryData {
  percentage: number;
  percentageLabel: string;
  totalSessions: number;
  periodRangeLabel: string;
  filterType: AttendancePeriodFilter;
  filterLabel: string;
  slices: CoachAttendanceSlice[];
}
