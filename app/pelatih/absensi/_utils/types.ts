export type {
  AttendanceStatus,
  Student,
  SquadItem,
} from "@/lib/api/coach/coach-attendance.types";

import type {
  AttendanceStatus,
  Student,
  SquadItem,
} from "@/lib/api/coach/coach-attendance.types";

export type AttendanceRecordMap = Record<string, Record<string, AttendanceStatus>>;

export interface ScheduledDatesInfo {
  activeScheduledDates: Date[];
  endedScheduledDates: Date[];
  scheduledDates: Date[];
}

export interface AttendanceStudentListProps {
  isLoading: boolean;
  isStaff: boolean;
  selectedSquadId: string;
  requestedSessionId: string | null;
  sessionId: string | null;
  todayFormatted: string;
  searchQuery: string;
  filteredStudents: Student[];
  currentAttendance: Record<string, AttendanceStatus>;
  isSessionClosed: boolean;
  isCoachAttended: boolean;
  isSessionOpened: boolean;
  isOpeningSession?: boolean;
  isMarkingAll?: boolean;
  onOpenSession?: () => void;
  onMarkAllPresent?: () => void;
  onOpenClassModal: () => void;
  onCheckInCoach: () => void;
  onSetStatus: (studentId: string, status: AttendanceStatus) => Promise<void>;
}
