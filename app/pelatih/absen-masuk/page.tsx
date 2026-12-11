"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  useCoachSessions,
  useCoachCheckOut,
  useCoachSessionDetail,
  useCoachSessionAttendance,
  useCoachAttendanceHistory,
  useCoachAttendanceSummary,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSessions,
  useEmployeeSessionDetail,
  useEmployeeCheckOut,
  useEmployeeTodayAttendance,
  useEmployeeAttendanceHistory,
  useEmployeeAttendanceSummary,
} from "@/lib/api/employee/use-employee";
import type { CoachSessionItem, EmployeeTodayAttendanceData } from "@/lib/api/coach/coach-checkin.types";
import {
  checkItemPresent,
  checkItemCheckedOut,
} from "@/lib/api/coach/coach-checkin.utils";
import { AbsenHeader } from "./_components/absen-header";
import { useSubscription } from "@/lib/subscription/use-subscription";
import { AbsenActionCard } from "./_components/absen-action-card";
import { AbsenCalendarSummary } from "./_components/absen-calendar-summary";
import { AbsenSummaryCard } from "./_components/absen-summary-card";
import { calculateAttendanceSummary, type AttendancePeriodFilter } from "./_utils";

/**
 * Utility helper to extract year, month (0-indexed), and day safely
 * respecting local timezone when timestamps are provided in UTC ISO strings.
 */
export function parseDateParts(dStr: any): { year: number; month: number; day: number } | null {
  if (!dStr) return null;
  const str = String(dStr).trim();

  // 1. Format murni YYYY-MM-DD tanpa waktu/zona (misal: "2026-09-21")
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map((n) => parseInt(n, 10));
    return {
      year: y,
      month: m - 1, // 0-indexed month
      day: d,
    };
  }

  // 2. Format murni DD-MM-YYYY atau DD/MM/YYYY tanpa waktu
  if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(str)) {
    const parts = str.split(/[-/]/).map((n) => parseInt(n, 10));
    return {
      year: parts[2],
      month: parts[1] - 1,
      day: parts[0],
    };
  }

  // 3. String ISO / timestamp waktu
  if (str.includes("-") || str.includes("/")) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return {
        year: d.getFullYear(),
        month: d.getMonth(),
        day: d.getDate(),
      };
    }
  }

  // 4. Fallback regex
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: parseInt(match[1], 10),
      month: parseInt(match[2], 10) - 1,
      day: parseInt(match[3], 10),
    };
  }

  return null;
}

/**
 * Helper komprehensif untuk mengekstrak string ISO tanggal (YYYY-MM-DD)
 * dari objek record absensi resmi API backend
 */
export function extractAttendanceDate(att: any, sessionsList?: any[]): string | null {
  if (!att || typeof att !== "object") return null;

  const dateCandidates = [
    att.attendance_date,
    att.session_date,
    att.date,
    att.session?.session_date,
    att.session?.attendance_date,
    att.session?.date,
    att.schedule?.session_date,
    att.schedule?.date,
    att.schedule?.day_date,
    att.pivot?.attendance_date,
    att.pivot?.session_date,
    att.pivot?.date,
  ];

  for (const raw of dateCandidates) {
    if (raw && typeof raw === "string" && (raw.includes("-") || raw.includes("/"))) {
      const parts = parseDateParts(raw);
      if (parts) {
        return `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      }
    }
  }

  const sid = att.session_id || att.schedule_id || att.session?.id || att.schedule?.id;
  if (sid && Array.isArray(sessionsList)) {
    const foundSession = sessionsList.find((s: any) => String(s.id) === String(sid));
    if (foundSession) {
      const rawDate = foundSession.session_date || foundSession.attendance_date || foundSession.date;
      if (rawDate) {
        const parts = parseDateParts(rawDate);
        if (parts) {
          return `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
        }
      }
    }
  }

  const rawCheckIn = att.check_in_at || att.checked_in_at || att.coach_checked_in_at || att.employee_checked_in_at;
  if (rawCheckIn && typeof rawCheckIn === "string" && (rawCheckIn.includes("-") || rawCheckIn.includes("/"))) {
    const parts = parseDateParts(rawCheckIn);
    if (parts) {
      return `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
    }
  }

  return null;
}

function CoachAttendanceDashboardContent() {
  const router = useRouter();
  const { canOpen } = useSubscription();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();

  const urlSessionId =
    searchParams.get("sessionId") ||
    searchParams.get("checkedIn") ||
    searchParams.get("checkedOut");
  const checkedInParam = searchParams.get("checkedIn");
  const checkedOutParam = searchParams.get("checkedOut");

  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const urlDateParam = searchParams.get("date");
  const initialDateParts = useMemo(() => {
    const raw = urlDateParam || (checkedInParam && checkedInParam.includes("-") ? checkedInParam : null) || (checkedOutParam && checkedOutParam.includes("-") ? checkedOutParam : null);
    if (!raw) return null;
    return parseDateParts(raw);
  }, [urlDateParam, checkedInParam, checkedOutParam]);

  const [time, setTime] = useState(new Date());
  const [calendarDate, setCalendarDate] = useState<Date>(() => {
    if (initialDateParts) return new Date(initialDateParts.year, initialDateParts.month, 1);
    return new Date();
  });
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(() => urlSessionId || null);
  const [selectedDay, setSelectedDay] = useState<number | null>(() => {
    if (initialDateParts) return initialDateParts.day;
    return new Date().getDate();
  });
  const [summaryFilterType, setSummaryFilterType] = useState<AttendancePeriodFilter>("this_month");

  // Sync state if initialDateParts changes from URL
  useEffect(() => {
    if (initialDateParts) {
      setCalendarDate(new Date(initialDateParts.year, initialDateParts.month, 1));
      setSelectedDay(initialDateParts.day);
    }
  }, [initialDateParts]);

  // Queries & Mutations (Strictly actor-scoped with clean query parameters)
  const {
    data: rawCoachSessions,
    isLoading: isLoadingCoachSessions,
    refetch: refetchCoachSessions,
  } = useCoachSessions(undefined, { enabled: !isEmployee });

  const {
    data: rawEmployeeSessions,
    isLoading: isLoadingEmployeeSessions,
    refetch: refetchEmployeeSessions,
  } = useEmployeeSessions(undefined, { enabled: isEmployee });

  const { data: rawEmployeeToday, refetch: refetchEmployeeToday } = useEmployeeTodayAttendance({ enabled: isEmployee });
  const { data: rawEmployeeHistory, refetch: refetchEmployeeHistory } = useEmployeeAttendanceHistory(undefined, { enabled: isEmployee });

  const summaryParams = useMemo(() => {
    if (summaryFilterType === "current_period") {
      return { period: "training_period" };
    }
    const y = calendarDate.getFullYear();
    const m = String(calendarDate.getMonth() + 1).padStart(2, "0");
    const lastDay = new Date(y, calendarDate.getMonth() + 1, 0).getDate();
    return {
      from: `${y}-${m}-01`,
      until: `${y}-${m}-${String(lastDay).padStart(2, "0")}`,
    };
  }, [summaryFilterType, calendarDate]);

  const { data: rawCoachSummary, isLoading: isLoadingCoachSummary } = useCoachAttendanceSummary(summaryParams, { enabled: !isEmployee });
  const { data: rawEmployeeSummary, isLoading: isLoadingEmployeeSummary } = useEmployeeAttendanceSummary(summaryParams, { enabled: isEmployee });

  const isLoadingSessions = isEmployee ? isLoadingEmployeeSessions : isLoadingCoachSessions;

  // Today ISO date (YYYY-MM-DD)
  const todayIso = useMemo(() => {
    const y = time.getFullYear();
    const m = String(time.getMonth() + 1).padStart(2, "0");
    const d = String(time.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [time]);

  // Selected date ISO string (YYYY-MM-DD)
  const selectedDateStr = useMemo(() => {
    if (!selectedDay) return todayIso;
    const y = calendarDate.getFullYear();
    const m = String(calendarDate.getMonth() + 1).padStart(2, "0");
    const d = String(selectedDay).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [selectedDay, calendarDate, todayIso]);

  // Formatted string for selected date
  const formattedSelectedDate = useMemo(() => {
    const parts = parseDateParts(selectedDateStr);
    if (!parts) return "";
    const d = new Date(parts.year, parts.month, parts.day);
    return d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [selectedDateStr]);

  // Date comparison & attendance eligibility validation
  const isDateToday = selectedDateStr === todayIso;
  const isDatePast = selectedDateStr < todayIso;
  const isDateFuture = selectedDateStr > todayIso;

  const selectedDateDayOfWeek = useMemo(() => {
    const parts = parseDateParts(selectedDateStr);
    if (!parts) return new Date().getDay();
    return new Date(parts.year, parts.month, parts.day).getDay(); // 0: Sunday, 6: Saturday
  }, [selectedDateStr]);

  const currentUserId = user?.id;
  const currentCoachId =
    user?.profiles?.coach?.id ||
    (user as any)?.coach_id ||
    (user as any)?.profile?.coach_id ||
    (user as any)?.coach?.id ||
    user?.id;

  // Live timer tick
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Unified sessions list
  const sessions: CoachSessionItem[] = useMemo(() => {
    const raw = isEmployee ? rawEmployeeSessions : rawCoachSessions;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray((raw as any).data)) return (raw as any).data;
    if (Array.isArray((raw as any).items)) return (raw as any).items;
    if (Array.isArray((raw as any)?.data?.items)) return (raw as any).data.items;
    if (Array.isArray((raw as any)?.data?.sessions)) return (raw as any).data.sessions;
    if (Array.isArray((raw as any)?.data?.data)) return (raw as any).data.data;
    return [];
  }, [isEmployee, rawEmployeeSessions, rawCoachSessions]);

  // Sessions on the selected date
  const sessionsOnSelectedDate = useMemo(() => {
    return sessions.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      if (!parts) return false;
      const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      return dStr === selectedDateStr;
    });
  }, [sessions, selectedDateStr]);

  // Active or selected session
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = sessions.find((s) => String(s.id) === String(selectedSessionId));
      if (found) return found;
    }
    if (sessionsOnSelectedDate.length > 0) return sessionsOnSelectedDate[0];

    if (!isDateToday) return null;

    const upcoming = sessions.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      if (!parts) return false;
      const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      return dStr >= todayIso;
    });
    return upcoming.length > 0 ? upcoming[0] : sessions[0] || null;
  }, [sessions, selectedSessionId, sessionsOnSelectedDate, isDateToday, todayIso]);

  const activeSessionId = activeSession?.id ? String(activeSession.id) : null;
  const { data: coachSessionDetail, refetch: refetchCoachSessionDetail } = useCoachSessionDetail(activeSessionId, { enabled: !isEmployee && Boolean(activeSessionId) });
  const { data: coachSessionAttendance, refetch: refetchCoachSessionAttendance } = useCoachSessionAttendance(activeSessionId, { enabled: !isEmployee && Boolean(activeSessionId) });
  const { data: coachAttendanceHistory, refetch: refetchCoachAttendanceHistory } = useCoachAttendanceHistory({ enabled: !isEmployee });
  const { refetch: refetchEmployeeSessionDetail } = useEmployeeSessionDetail(activeSessionId, { enabled: isEmployee && Boolean(activeSessionId) });

  const { canDoAttendance, restrictionReason } = useMemo(() => {
    // Rule 1: Tidak bisa lompat-lompat hari dari kalender untuk absensi (Coach & Employee)
    if (!isDateToday) {
      return {
        canDoAttendance: false,
        restrictionReason: `Presensi hanya dapat dilakukan pada hari ini. Anda sedang melihat riwayat/jadwal tanggal ${formattedSelectedDate}.`,
      };
    }

    // Rule 2: Akun Pegawai / Staf / Admin (Employee) - Absensi Senin sampai Sabtu
    if (isEmployee) {
      if (selectedDateDayOfWeek === 0) {
        return {
          canDoAttendance: false,
          restrictionReason:
            "Presensi kerja pegawai hanya dapat dilakukan pada hari kerja (Senin s/d Sabtu). Hari Minggu adalah hari libur operasional.",
        };
      }
      return { canDoAttendance: true, restrictionReason: null };
    }

    // Rule 2: Akun Pelatih (Coach) - Hanya bisa absensi jika ada jadwal sesi latihan hari ini
    if (isLoadingSessions) {
      return {
        canDoAttendance: false,
        restrictionReason: "Sedang memuat jadwal sesi latihan...",
      };
    }

    if (sessionsOnSelectedDate.length === 0) {
      return {
        canDoAttendance: false,
        restrictionReason:
          "Tidak ada jadwal sesi latihan pada hari ini. Pelatih hanya dapat melakukan absensi pada hari saat ada jadwal sesi latihan.",
      };
    }

    return { canDoAttendance: true, restrictionReason: null };
  }, [
    isDateToday,
    formattedSelectedDate,
    isEmployee,
    selectedDateDayOfWeek,
    isLoadingSessions,
    sessionsOnSelectedDate.length,
  ]);

  const employeeTodayData: EmployeeTodayAttendanceData | null = useMemo(() => {
    if (!rawEmployeeToday) return null;
    if (typeof rawEmployeeToday === "object" && "data" in rawEmployeeToday && rawEmployeeToday.data) {
      return rawEmployeeToday.data;
    }
    return rawEmployeeToday;
  }, [rawEmployeeToday]);

  const employeeHasCheckedIn = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_in_at || employeeTodayData.checked_in_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      employeeTodayData.presence_status ||
      ""
    ).toLowerCase().trim();
    if (["present", "hadir", "checked_in", "completed", "attended", "checkedin"].includes(status)) {
      return true;
    }
    return Boolean(
      employeeTodayData.selfie ||
      employeeTodayData.photo ||
      employeeTodayData.image ||
      employeeTodayData.is_checked_in ||
      employeeTodayData.has_checked_in
    );
  }, [employeeTodayData]);

  const employeeHasCheckedOut = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_out_at || employeeTodayData.checked_out_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      ""
    ).toLowerCase().trim();
    if (["completed", "closed", "checked_out", "checkedout", "selesai"].includes(status)) {
      return true;
    }
    return Boolean(employeeTodayData.is_checked_out || employeeTodayData.has_checked_out);
  }, [employeeTodayData]);

  const employeeHistoryList = useMemo(() => {
    if (!rawEmployeeHistory) return [];
    if (Array.isArray(rawEmployeeHistory)) return rawEmployeeHistory;
    if (Array.isArray((rawEmployeeHistory as any).data)) return (rawEmployeeHistory as any).data;
    if (Array.isArray((rawEmployeeHistory as any).items)) return (rawEmployeeHistory as any).items;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.items)) return (rawEmployeeHistory as any).data.items;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.attendances)) return (rawEmployeeHistory as any).data.attendances;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.data)) return (rawEmployeeHistory as any).data.data;
    return [];
  }, [rawEmployeeHistory]);

  // Refetch latest attendance data on mount
  useEffect(() => {
    if (isEmployee) {
      refetchEmployeeSessions();
      refetchEmployeeToday();
      refetchEmployeeHistory();
      if (activeSessionId) {
        refetchEmployeeSessionDetail();
      }
    } else {
      refetchCoachSessions();
      if (activeSessionId) {
        refetchCoachSessionDetail();
        refetchCoachSessionAttendance();
      }
      refetchCoachAttendanceHistory();
    }
  }, [isEmployee, activeSessionId, refetchEmployeeSessions, refetchEmployeeToday, refetchEmployeeHistory, refetchEmployeeSessionDetail, refetchCoachSessions, refetchCoachSessionDetail, refetchCoachSessionAttendance, refetchCoachAttendanceHistory]);

  // Is checked in state for the selected date (strictly scoped to current actor & user via API)
  const isCheckedIn = useMemo(() => {
    if (isEmployee) {
      if (isDateToday && employeeHasCheckedIn) return true;
      return employeeHistoryList.some((att: any) => {
        const dStr = extractAttendanceDate(att, sessions);
        return dStr === selectedDateStr && checkItemPresent(att);
      });
    }

    // Check personal attendance history from /pwa/coach/attendance (scoped to this coach's auth token)
    if (Array.isArray(coachAttendanceHistory)) {
      const foundInHistory = coachAttendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.session?.id || att.schedule?.id || "");
        const attDate = extractAttendanceDate(att, sessions);
        const sid = activeSession?.id ? String(activeSession.id) : "";
        const match = sid ? attSid === sid : Boolean(attDate) && attDate === selectedDateStr;
        return (match || attDate === selectedDateStr) && checkItemPresent(att);
      });
      if (foundInHistory) return true;
    }

    // Check personal attendance attributes inside session detail or attendance response
    const inspectTargetPersonal = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;
      if (target.my_attendance && checkItemPresent(target.my_attendance)) return true;
      if (target.user_attendance && checkItemPresent(target.user_attendance)) return true;

      if (Array.isArray(target.coach_attendances)) {
        return target.coach_attendances.some((ca: any) => {
          const isMyCoach =
            String(ca.coach_id || ca.user_id || "") === String(currentCoachId) ||
            String(ca.user_id || "") === String(currentUserId);
          return isMyCoach && checkItemPresent(ca);
        });
      }
      if (Array.isArray(target.coach_attendance)) {
        return target.coach_attendance.some((ca: any) => {
          const isMyCoach =
            String(ca.coach_id || ca.user_id || "") === String(currentCoachId) ||
            String(ca.user_id || "") === String(currentUserId);
          return isMyCoach && checkItemPresent(ca);
        });
      }
      if (target.coach_attendance && typeof target.coach_attendance === "object") {
        const ca = target.coach_attendance;
        const caCoachId = ca.coach_id || ca.user_id;
        if (!caCoachId || String(caCoachId) === String(currentCoachId) || String(caCoachId) === String(currentUserId)) {
          return checkItemPresent(ca);
        }
      }

      // If target session is specifically assigned to current coach and has coach check-in timestamp
      if (target.coach_id && (String(target.coach_id) === String(currentCoachId) || String(target.coach_id) === String(currentUserId))) {
        if (target.coach_checked_in_at || target.checked_in_at) return true;
        if (["present", "hadir", "checked_in"].includes(String(target.coach_attendance_status || target.attendance_status || "").toLowerCase())) {
          return true;
        }
      }

      return false;
    };

    if (activeSession && inspectTargetPersonal(activeSession)) return true;
    if (coachSessionDetail && inspectTargetPersonal(coachSessionDetail)) return true;
    if (coachSessionAttendance && inspectTargetPersonal(coachSessionAttendance)) return true;

    return false;
  }, [
    isEmployee,
    isDateToday,
    employeeHasCheckedIn,
    selectedDateStr,
    employeeHistoryList,
    activeSession,
    coachAttendanceHistory,
    currentCoachId,
    currentUserId,
    coachSessionDetail,
    coachSessionAttendance,
    sessions,
  ]);

  // Is checked out state for the selected date (strictly scoped to current actor & user via API)
  const isCheckedOut = useMemo(() => {
    if (isEmployee) {
      if (isDateToday && employeeHasCheckedOut) return true;
      return employeeHistoryList.some((att: any) => {
        const dStr = extractAttendanceDate(att, sessions);
        return dStr === selectedDateStr && checkItemCheckedOut(att, todayIso);
      });
    }

    // Check personal attendance history from /pwa/coach/attendance (scoped to this coach's auth token)
    if (Array.isArray(coachAttendanceHistory)) {
      const foundInHistoryOut = coachAttendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.session?.id || att.schedule?.id || "");
        const attDate = extractAttendanceDate(att, sessions);
        const sid = activeSession?.id ? String(activeSession.id) : "";
        const match = sid ? attSid === sid : Boolean(attDate) && attDate === selectedDateStr;
        return (match || attDate === selectedDateStr) && checkItemCheckedOut(att, todayIso);
      });
      if (foundInHistoryOut) return true;
    }

    // Check personal checkout inside session detail or attendance response
    const inspectTargetPersonalOut = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;
      if (target.my_attendance && checkItemCheckedOut(target.my_attendance, todayIso)) return true;
      if (target.user_attendance && checkItemCheckedOut(target.user_attendance, todayIso)) return true;

      if (Array.isArray(target.coach_attendances)) {
        return target.coach_attendances.some((ca: any) => {
          const isMyCoach =
            String(ca.coach_id || ca.user_id || "") === String(currentCoachId) ||
            String(ca.user_id || "") === String(currentUserId);
          return isMyCoach && checkItemCheckedOut(ca, todayIso);
        });
      }
      if (Array.isArray(target.coach_attendance)) {
        return target.coach_attendance.some((ca: any) => {
          const isMyCoach =
            String(ca.coach_id || ca.user_id || "") === String(currentCoachId) ||
            String(ca.user_id || "") === String(currentUserId);
          return isMyCoach && checkItemCheckedOut(ca, todayIso);
        });
      }
      if (target.coach_attendance && typeof target.coach_attendance === "object") {
        const ca = target.coach_attendance;
        const caCoachId = ca.coach_id || ca.user_id;
        if (!caCoachId || String(caCoachId) === String(currentCoachId) || String(caCoachId) === String(currentUserId)) {
          return checkItemCheckedOut(ca, todayIso);
        }
      }

      // If target session is specifically assigned to current coach and has coach checkout timestamp
      if (target.coach_id && (String(target.coach_id) === String(currentCoachId) || String(target.coach_id) === String(currentUserId))) {
        if (target.coach_checked_out_at || target.checked_out_at) return true;
        if (["completed", "closed", "checked_out", "checkedout", "selesai"].includes(String(target.coach_attendance_status || target.attendance_status || "").toLowerCase())) {
          return true;
        }
      }

      return false;
    };

    if (activeSession && inspectTargetPersonalOut(activeSession)) return true;
    if (coachSessionDetail && inspectTargetPersonalOut(coachSessionDetail)) return true;
    if (coachSessionAttendance && inspectTargetPersonalOut(coachSessionAttendance)) return true;

    return false;
  }, [
    isEmployee,
    isDateToday,
    employeeHasCheckedOut,
    selectedDateStr,
    employeeHistoryList,
    activeSession,
    coachAttendanceHistory,
    currentCoachId,
    currentUserId,
    coachSessionDetail,
    coachSessionAttendance,
    todayIso,
    sessions,
  ]);

  // Calendar calculations
  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth();
  const monthTitle = calendarDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
  const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const isCurrentMonthNow = time.getFullYear() === calYear && time.getMonth() === calMonth;
  const todayDate = isCurrentMonthNow ? time.getDate() : null;

  const sessionsThisMonth = useMemo(() => {
    return sessions.filter((s: any) => {
      const dateStr = extractAttendanceDate(s, sessions) || s.session_date || s.date || s.start_time;
      const parts = parseDateParts(dateStr);
      if (!parts) return false;
      return parts.year === calYear && parts.month === calMonth;
    });
  }, [sessions, calYear, calMonth]);

  const presentDays = useMemo(() => {
    const days: number[] = [];
    const addDay = (dStr?: string | null) => {
      if (!dStr) return;
      const parts = parseDateParts(dStr);
      if (parts && parts.year === calYear && parts.month === calMonth) {
        if (!days.includes(parts.day)) days.push(parts.day);
      }
    };

    if (isEmployee) {
      if (isCurrentMonthNow && employeeHasCheckedIn && todayDate) {
        addDay(todayIso);
      }
      employeeHistoryList.forEach((att: any) => {
        const dateStr = extractAttendanceDate(att, sessions);
        if (checkItemPresent(att)) addDay(dateStr);
      });
    } else {
      // 1. Riwayat presensi resmi dari API backend (/api/v1/pwa/coach/attendance)
      if (Array.isArray(coachAttendanceHistory)) {
        coachAttendanceHistory.forEach((att: any) => {
          const dateStr = extractAttendanceDate(att, sessions);
          if (checkItemPresent(att)) addDay(dateStr);
        });
      }

      // 2. Data sesi latihan resmi dari API backend (/api/v1/pwa/coach/sessions)
      sessionsThisMonth.forEach((s: any) => {
        const dateStr = extractAttendanceDate(s, sessions) || s.session_date || s.date || s.start_time;
        if (checkItemPresent(s)) {
          addDay(dateStr);
        }
      });
    }

    return days;
  }, [
    isEmployee,
    isCurrentMonthNow,
    employeeHasCheckedIn,
    todayDate,
    todayIso,
    employeeHistoryList,
    coachAttendanceHistory,
    sessionsThisMonth,
    sessions,
    calYear,
    calMonth,
    currentCoachId,
    currentUserId,
  ]);

  const scheduledDays = useMemo(() => {
    const days: number[] = [];
    sessionsThisMonth.forEach((s: any) => {
      const dateStr = extractAttendanceDate(s, sessions) || s.session_date || s.date || s.start_time;
      const parts = parseDateParts(dateStr);
      if (parts && parts.year === calYear && parts.month === calMonth) {
        if (!days.includes(parts.day)) days.push(parts.day);
      }
    });
    return days;
  }, [sessionsThisMonth, sessions, calYear, calMonth]);

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    const daySessions = sessionsThisMonth.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      return parts && parts.day === day;
    });
    if (daySessions.length > 0) {
      setSelectedSessionId(String(daySessions[0].id));
    } else {
      setSelectedSessionId(null);
    }
  };

  const handleResetToToday = () => {
    const now = new Date();
    setCalendarDate(now);
    setSelectedDay(now.getDate());
    setSelectedSessionId(null);
  };

  const handleStartAttendance = () => {
    if (!canDoAttendance) {
      toast.error("Tidak Dapat Melakukan Absensi", {
        description: restrictionReason || "Absensi hanya dapat dilakukan pada hari H jadwal aktif.",
      });
      return;
    }

    const params = new URLSearchParams();
    params.set("type", "check-in");
    if (selectedDateStr) params.set("date", selectedDateStr);
    if (activeSession?.id) params.set("sessionId", String(activeSession.id));
    router.push(`/pelatih/absen-masuk/kamera?${params.toString()}`);
  };

  const handleSelfieCheckOut = () => {
    if (!canDoAttendance && !isCheckedIn) {
      toast.error("Tidak Dapat Tutup Absensi", {
        description: restrictionReason || "Absensi hanya dapat dilakukan pada hari H jadwal aktif.",
      });
      return;
    }

    const params = new URLSearchParams();
    params.set("type", "check-out");
    if (selectedDateStr) params.set("date", selectedDateStr);
    if (activeSession?.id) params.set("sessionId", String(activeSession.id));
    router.push(`/pelatih/absen-masuk/kamera?${params.toString()}`);
  };

  // Ringkasan Kehadiran (Donut Chart & Status Kehadiran termasuk Telat dengan Filter Periode)
  const attendanceSummaryData = useMemo(() => {
    return calculateAttendanceSummary({
      calendarDate,
      filterType: summaryFilterType,
      sessions: sessions,
      attendanceHistory: isEmployee ? employeeHistoryList : (coachAttendanceHistory || []),
      employeeTodayData,
      isEmployee,
      currentCoachId,
      currentUserId,
      apiSummaryData: isEmployee ? rawEmployeeSummary : rawCoachSummary,
    });
  }, [
    calendarDate,
    summaryFilterType,
    sessions,
    isEmployee,
    employeeHistoryList,
    coachAttendanceHistory,
    employeeTodayData,
    currentCoachId,
    currentUserId,
    rawEmployeeSummary,
    rawCoachSummary,
  ]);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 font-sans select-none">
      {/* 1. HEADER BANNER */}
      <AbsenHeader
        onBack={goBack}
        onOpenHistory={
          canOpen("/pelatih/absen-masuk/riwayat")
            ? () => router.push("/pelatih/absen-masuk/riwayat")
            : undefined
        }
        isEmployee={isEmployee}
        formattedTime={formattedTime}
        formattedDate={formattedDate}
      />

      <div className="p-5 max-w-md mx-auto w-full -mt-6 relative z-20 space-y-5">
        {/* 2. MAIN ACTION CARD (Connected dynamically to Selected Date / Real-Time Date) */}
        <AbsenActionCard
          isEmployee={isEmployee}
          isLoadingSessions={isLoadingSessions}
          isCheckedIn={isCheckedIn}
          isCheckedOut={isCheckedOut}
          activeSession={activeSession}
          todaySessions={sessionsOnSelectedDate}
          onSelectSessionId={setSelectedSessionId}
          employeeTodayData={employeeTodayData}
          formattedDate={formattedDate}
          selectedDateStr={selectedDateStr}
          formattedSelectedDate={formattedSelectedDate}
          isDateToday={isDateToday}
          isDatePast={isDatePast}
          isDateFuture={isDateFuture}
          canDoAttendance={canDoAttendance}
          restrictionReason={restrictionReason}
          onResetToToday={handleResetToToday}
          onStartAttendance={handleStartAttendance}
          onSelfieCheckOut={handleSelfieCheckOut}
        />

        {/* 3. RINGKASAN KEHADIRAN (DONUT SUMMARY CARD DENGAN FILTER PERIODE/BULAN) */}
        <AbsenSummaryCard
          summaryData={attendanceSummaryData}
          filterType={summaryFilterType}
          onFilterChange={setSummaryFilterType}
          isLoading={isEmployee ? isLoadingEmployeeSummary : isLoadingCoachSummary}
          isEmployee={isEmployee}
        />

        {/* 4. CALENDAR SUMMARY CARD */}
        <AbsenCalendarSummary
          monthTitle={monthTitle}
          onPrevMonth={() => {
            setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
            setSelectedDay(null);
          }}
          onNextMonth={() => {
            setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
            setSelectedDay(null);
          }}
          mondayOffset={mondayOffset}
          daysInMonth={daysInMonth}
          presentDays={presentDays}
          scheduledDays={scheduledDays}
          todayDate={todayDate}
          selectedDay={selectedDay}
          onSelectDay={handleSelectDay}
          isCurrentMonthNow={isCurrentMonthNow}
          sessionsThisMonth={sessionsThisMonth}
          activeSession={activeSession}
          onSelectSessionId={setSelectedSessionId}
          isEmployee={isEmployee}
        />
      </div>
    </div>
  );
}

export default function CoachAttendanceDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
        </div>
      }
    >
      <CoachAttendanceDashboardContent />
    </Suspense>
  );
}
