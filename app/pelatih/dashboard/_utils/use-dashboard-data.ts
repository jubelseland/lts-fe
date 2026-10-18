/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useCoachScheduleData } from "@/app/pelatih/jadwal/_utils";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
  useCoachSquads,
  useCoachSquadAttendanceSummary,
  useCoachSessionAttendance,
  useCoachSquadStudents,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeStudentLeaves,
  useEmployeeSessions,
  useEmployeeLeaves,
  useEmployeeSquads,
  useEmployeeSessionFilters,
  useEmployeeSessionAttendance,
  useEmployeeSquadAttendanceSummary,
  useEmployeeSquadStudents,
} from "@/lib/api/employee/use-employee";
import { useCoachInjuries } from "@/lib/api/injuries/use-injuries";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";
import {
  useUnreadInjuriesCount,
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
} from "@/lib/utils/coach-notification-tracker";
import { getAttendanceRecordMap, isSessionMatchingSquad } from "@/lib/api/coach/coach-attendance.utils";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type {
  DashboardLeave,
  DashboardProfile,
  DashboardRecord,
  DashboardSchedule,
  KuOption,
  SessionStudentStats,
} from "./types";
import {
  buildDashboardAgeClassMap,
  buildDashboardAvailableSquads,
  buildDashboardKuOptions,
  formatToIsoDate,
  getCoachAgeGroups,
  getCoachTeamBadges,
  getDateRange,
  getMondayOfWeek,
  getSessionIsoDate,
  isRecord,
  resolveDashboardName,
  unpackSchedules,
  unwrapRecords,
} from "./dashboard-helpers";

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  return false;
}

function isApiId(val?: string | number | null): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (typeof val === "number") return !isNaN(val) && val > 0;
  const trimmed = String(val).trim();
  if (isUuid(trimmed)) return true;
  if (/^\d+$/.test(trimmed) && Number(trimmed) > 0) return true;
  return false;
}

export function useDashboardData() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user) as
    | DashboardRecord
    | undefined;
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" &&
      (user?.role === "employee" || user?.role === "admin"));

  const { data: coachProfileData } = useCoachProfile({ enabled: !isStaff });
  const { data: staffProfileData } = useStaffOrCoachProfile();
  const profile = (
    isStaff
      ? staffProfileData || coachProfileData
      : coachProfileData || staffProfileData
  ) as DashboardProfile | undefined;
  const displayName = resolveDashboardName(user, profile, isStaff);
  const coachAgeGroups = useMemo(
    () => getCoachAgeGroups(profile, isStaff),
    [profile, isStaff]
  );
  const coachTeamBadges = useMemo(
    () => getCoachTeamBadges(profile, user),
    [profile, user]
  );

  const [selectedMaterialSession, setSelectedMaterialSession] =
    useState<DashboardSchedule | null>(null);

  const selectedMateriTitle = useMemo(() => {
    if (!selectedMaterialSession) return undefined;
    const s = selectedMaterialSession as any;
    return (
      s.materi ||
      s.training_focus ||
      s.trainingFocus ||
      s.focus ||
      s.notes ||
      s.title ||
      s.material_title ||
      s.topic
    );
  }, [selectedMaterialSession]);

  const { data: materialDetail, isLoading: isMaterialLoading } =
    useSessionMaterial(
      selectedMaterialSession?.id
        ? String(selectedMaterialSession.id)
        : undefined,
      { title: selectedMateriTitle }
    );

  const { today, future } = useMemo(() => getDateRange(), []);
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const [selectedDay, setSelectedDay] = useState<string>(() =>
    formatToIsoDate(new Date())
  );

  const weekStartIso = useMemo(
    () => formatToIsoDate(currentWeekMonday),
    [currentWeekMonday]
  );

  // Filter & State Pemilihan Skuad (Untuk Official/Staff)
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<
    string | number | undefined
  >(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  // Gunakan modul jadwal pelatih/pegawai resmi terpusat untuk pegawai
  const employeeScheduleData = useCoachScheduleData({
    user: (user as any) || null,
    isStaff: Boolean(isStaff),
    selectedSquadId,
    setSelectedSquadId,
    selectedAgeClassId,
    setSelectedAgeClassId,
    kuFilter,
    modalSearch,
    filterScope: "weekly",
    currentWeekMonday,
    currentMonthDate: currentWeekMonday,
    selectedDay,
    sessionStatusOverrides: {},
  });

  const { data: rawCoachSquads = [], isLoading: isCoachSquadsLoading } =
    useCoachSquads({ enabled: !isStaff });

  const coachAgeClassMap = useMemo(() => {
    return new Map<string, string>();
  }, []);

  const coachDynamicKuOptions = useMemo(() => {
    return buildDashboardKuOptions(false, [], null, rawCoachSquads, coachAgeClassMap);
  }, [rawCoachSquads, coachAgeClassMap]);

  const coachAvailableSquads: SquadItem[] = useMemo(() => {
    return buildDashboardAvailableSquads(false, [], null, rawCoachSquads, coachAgeClassMap);
  }, [rawCoachSquads, coachAgeClassMap]);

  const availableSquads: SquadItem[] = useMemo(() => {
    if (isStaff) return employeeScheduleData.availableSquads;
    return coachAvailableSquads;
  }, [isStaff, employeeScheduleData.availableSquads, coachAvailableSquads]);

  const dynamicKuOptions = useMemo(() => {
    if (isStaff) return employeeScheduleData.dynamicKuOptions;
    return coachDynamicKuOptions;
  }, [isStaff, employeeScheduleData.dynamicKuOptions, coachDynamicKuOptions]);

  const currentSquad: SquadItem | null = useMemo(() => {
    if (isStaff) return employeeScheduleData.currentSquad;
    if (coachAvailableSquads.length === 0) return null;
    if (!selectedSquadId || selectedSquadId === "ALL") return null;
    return coachAvailableSquads.find((sq) => sq.id === selectedSquadId) || null;
  }, [isStaff, employeeScheduleData.currentSquad, coachAvailableSquads, selectedSquadId]);

  const modalFilteredSquads = useMemo(() => {
    if (isStaff) return employeeScheduleData.modalFilteredSquads;
    return coachAvailableSquads.filter((sq) => {
      const matchAgeClassId = Boolean(
        selectedAgeClassId &&
          sq.ageClassId &&
          String(sq.ageClassId) === String(selectedAgeClassId)
      );

      const normSqKu = (sq.ku || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normFilter = (kuFilter || "").toLowerCase().replace(/[^a-z0-9]/g, "");

      const matchKuName =
        kuFilter === "ALL" ||
        !kuFilter ||
        normSqKu === normFilter ||
        (sq.teamName &&
          sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name &&
          sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));

      const matchKu =
        kuFilter === "ALL" ? true : matchAgeClassId || matchKuName;

      const matchSearch =
        modalSearch === "" ||
        sq.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.shortName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.teamName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.ku.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.headCoach.toLowerCase().includes(modalSearch.toLowerCase());
      return matchKu && matchSearch;
    });
  }, [isStaff, employeeScheduleData.modalFilteredSquads, coachAvailableSquads, kuFilter, selectedAgeClassId, modalSearch]);

  const { data: rawCoachSchedules = [], isLoading: isCoachSchedulesLoading } =
    useCoachSchedules(
      {
        date_from: weekStartIso,
        date_to: future,
        sort: "session_date",
      },
      { enabled: !isStaff }
    );

  const isSchedulesLoading = isStaff
    ? employeeScheduleData.isSchedulesLoading
    : isCoachSchedulesLoading;

  const isSquadsLoading = isStaff ? employeeScheduleData.isSchedulesLoading : isCoachSquadsLoading;

  const allSchedulesList = useMemo<DashboardSchedule[]>(() => {
    if (isStaff) {
      return employeeScheduleData.allSessions as unknown as DashboardSchedule[];
    }
    return unpackSchedules(rawCoachSchedules);
  }, [isStaff, employeeScheduleData.allSessions, rawCoachSchedules]);

  const sessionsOnSelectedDay = useMemo(() => {
    const targetDate = selectedDay || today;
    if (isStaff) {
      return (employeeScheduleData.allSessions as any[]).filter((s) => {
        const sDate = s.sessionDate || getSessionIsoDate(s);
        return sDate === targetDate;
      }) as unknown as DashboardSchedule[];
    }
    return allSchedulesList.filter((s: any) => {
      const sDate = getSessionIsoDate(s);
      return sDate === targetDate;
    });
  }, [isStaff, employeeScheduleData.allSessions, allSchedulesList, selectedDay, today]);

  const {
    data: rawCoachStudentLeaves,
    isLoading: isCoachLeavesLoading,
    refetch: refetchCoachStudentLeaves,
  } = useCoachStudentLeaves(undefined, { enabled: !isStaff });
  const {
    data: rawEmpStudentLeaves,
    isLoading: isEmpLeavesLoading,
    refetch: refetchEmpStudentLeaves,
  } = useEmployeeStudentLeaves(undefined, { enabled: isStaff });
  const rawStudentLeaves = isStaff
    ? rawEmpStudentLeaves
    : rawCoachStudentLeaves;
  const isStudentLeavesLoading = isStaff
    ? isEmpLeavesLoading
    : isCoachLeavesLoading;

  useEffect(() => {
    if (isStaff) {
      refetchEmpStudentLeaves();
    } else {
      refetchCoachStudentLeaves();
    }
  }, [isStaff, refetchCoachStudentLeaves, refetchEmpStudentLeaves]);

  const studentLeaves = useMemo<DashboardLeave[]>(() => {
    const unpackList = (raw: any): any[] => {
      if (!raw) return [];
      if (Array.isArray(raw)) return raw;
      if (Array.isArray(raw.data)) return raw.data;
      if (Array.isArray(raw.data?.data)) return raw.data.data;
      if (Array.isArray(raw.student_leaves)) return raw.student_leaves;
      if (Array.isArray(raw.data?.student_leaves)) return raw.data.student_leaves;
      if (Array.isArray(raw.leaves)) return raw.leaves;
      if (Array.isArray(raw.data?.leaves)) return raw.data.leaves;
      if (Array.isArray(raw.items)) return raw.items;
      if (Array.isArray(raw.data?.items)) return raw.data.items;
      return unwrapRecords(raw);
    };

    const list = unpackList(rawStudentLeaves) as DashboardLeave[];
    return [...list].sort((a, b) => {
      const timeA = new Date(
        a.created_at || a.start_date || a.date || 0
      ).getTime();
      const timeB = new Date(
        b.created_at || b.start_date || b.date || 0
      ).getTime();
      return timeB - timeA;
    });
  }, [rawStudentLeaves]);

  const { data: rawEmpLeaves } = useEmployeeLeaves(undefined, {
    enabled: isStaff,
  });
  const employeeLeaves = useMemo<DashboardLeave[]>(() => {
    return unwrapRecords(rawEmpLeaves) as DashboardLeave[];
  }, [rawEmpLeaves]);

  const { data: rawCoachInjuries = [] } = useCoachInjuries();
  const injuriesList = useMemo(() => {
    const raw = rawCoachInjuries as unknown;
    return Array.isArray(raw)
      ? raw.filter(isRecord)
      : isRecord(raw) && Array.isArray(raw.data)
        ? raw.data.filter(isRecord)
        : [];
  }, [rawCoachInjuries]);

  const coachSquadsList = useMemo(() => {
    const fromApi = Array.isArray(rawCoachSquads)
      ? rawCoachSquads
      : Array.isArray((rawCoachSquads as any)?.data)
        ? (rawCoachSquads as any).data
        : Array.isArray((rawCoachSquads as any)?.squads)
          ? (rawCoachSquads as any).squads
          : [];
    if (fromApi.length > 0) return fromApi;

    const fromProfile =
      profile?.teams ||
      (profile as any)?.squads ||
      user?.teams ||
      (user as any)?.squads;
    if (Array.isArray(fromProfile) && fromProfile.length > 0) return fromProfile;

    return [];
  }, [rawCoachSquads, profile, user]);

  const activeSquadIds = useMemo(() => {
    const set = new Set<string>();
    sessionsOnSelectedDay.forEach((s: any) => {
      const sqId = s.squad_id || s.squad?.id || s.team_id || s.age_class_id;
      if (sqId) set.add(String(sqId));
    });
    return Array.from(set);
  }, [sessionsOnSelectedDay]);

  const totalActiveSquads = useMemo(() => {
    if (isStaff) {
      if (selectedSquadId && selectedSquadId !== "ALL") {
        return 1;
      }
      return availableSquads.length > 0 ? availableSquads.length : 1;
    }
    if (coachSquadsList.length > 0) return coachSquadsList.length;
    if (activeSquadIds.length > 0) return activeSquadIds.length;
    return 1;
  }, [isStaff, selectedSquadId, availableSquads, coachSquadsList, activeSquadIds]);

  const targetSquadId = useMemo(() => {
    if (isStaff && selectedSquadId && selectedSquadId !== "ALL") {
      const found: any = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
      if (found) {
        const candidate = found.squad_id || found.id;
        if (isApiId(candidate)) return String(candidate);
      }
      if (isApiId(selectedSquadId)) return String(selectedSquadId);
    }
    if (sessionsOnSelectedDay.length > 0) {
      const s = sessionsOnSelectedDay[0] as any;
      const sqId = s.squad_id || s.squad?.id || s.team_id || s.age_class_id;
      if (sqId && isApiId(sqId)) return String(sqId);
    }
    if (!isStaff && coachSquadsList.length > 0) {
      const sq = coachSquadsList[0] as any;
      const sqId = sq.id || sq.squad_id || sq.team_id;
      if (sqId) return String(sqId);
    }
    if (isStaff && availableSquads.length > 0) {
      const firstValid: any = availableSquads.find((s: any) => isApiId(s.squad_id || s.id));
      if (firstValid) return String(firstValid.squad_id || firstValid.id);
    }
    return undefined;
  }, [isStaff, selectedSquadId, sessionsOnSelectedDay, coachSquadsList, availableSquads]);

  const targetSessionId = useMemo(() => {
    if (sessionsOnSelectedDay.length > 0) {
      const s = sessionsOnSelectedDay[0] as any;
      if (s?.id && isApiId(s.id)) return String(s.id);
    }
    if (allSchedulesList.length > 0) {
      const s = allSchedulesList[0] as any;
      if (s?.id && isApiId(s.id)) return String(s.id);
    }
    return null;
  }, [sessionsOnSelectedDay, allSchedulesList]);

  // Coach Queries (Enabled ONLY when !isStaff)
  const { data: coachSessionAttendance } = useCoachSessionAttendance(
    !isStaff ? targetSessionId : null,
    {
      enabled: !isStaff && Boolean(targetSessionId),
    }
  );

  const { data: coachSquadSummaryData, isLoading: isCoachSquadSummaryLoading } =
    useCoachSquadAttendanceSummary(!isStaff ? targetSquadId : null, selectedDay ?? undefined, {
      enabled: !isStaff && Boolean(targetSquadId),
    });

  const { data: coachSquadStudents } = useCoachSquadStudents(
    !isStaff ? targetSquadId : null,
    {
      enabled: !isStaff && Boolean(targetSquadId),
    }
  );

  // Employee Queries (Enabled ONLY when isStaff)
  const { data: empSessionAttendance } = useEmployeeSessionAttendance(
    isStaff ? targetSessionId : null,
    {
      enabled: isStaff && Boolean(targetSessionId),
    }
  );

  const { data: empSquadSummaryData, isLoading: isEmpSquadSummaryLoading } =
    useEmployeeSquadAttendanceSummary(isStaff ? targetSquadId : null, selectedDay ?? undefined, {
      enabled: isStaff && Boolean(targetSquadId),
    });

  const { data: empSquadStudents } = useEmployeeSquadStudents(
    isStaff ? targetSquadId : null,
    {
      enabled: isStaff && Boolean(targetSquadId),
    }
  );

  const sessionAttendanceData = isStaff ? empSessionAttendance : coachSessionAttendance;
  const squadSummaryData = isStaff ? empSquadSummaryData : coachSquadSummaryData;
  const squadStudentsData = isStaff ? empSquadStudents : coachSquadStudents;
  const isSquadSummaryLoading = isStaff ? isEmpSquadSummaryLoading : isCoachSquadSummaryLoading;

  const sessionStudentStats = useMemo<SessionStudentStats>(() => {
    let present = 0;
    let total = 0;

    if (sessionAttendanceData) {
      const recMap = getAttendanceRecordMap(sessionAttendanceData);
      const entries = Object.entries(recMap);
      if (entries.length > 0) {
        const pCount = entries.filter(([, st]) => st === "Hadir").length;
        present = Math.max(present, pCount);
        total = Math.max(total, entries.length);
      }
    }

    if (squadSummaryData) {
      const p =
        squadSummaryData.present ??
        squadSummaryData.present_count ??
        squadSummaryData.present_students ??
        squadSummaryData.total_present ??
        squadSummaryData.hadir;
      const tot =
        squadSummaryData.total_students ??
        squadSummaryData.total ??
        squadSummaryData.total_players ??
        squadSummaryData.student_count;

      if (typeof p === "number") {
        present = Math.max(present, p);
      }
      if (typeof tot === "number") {
        total = Math.max(total, tot);
      }
    }

    if (sessionsOnSelectedDay.length > 0) {
      sessionsOnSelectedDay.forEach((s: any) => {
        const recMap = getAttendanceRecordMap(s);
        const entries = Object.entries(recMap);
        if (entries.length > 0) {
          const pCount = entries.filter(([, st]) => st === "Hadir").length;
          present = Math.max(present, pCount);
          total = Math.max(total, entries.length);
        }

        if (s.attendance_summary && typeof s.attendance_summary === "object") {
          const summaryP =
            s.attendance_summary.present ??
            s.attendance_summary.hadir ??
            s.attendance_summary.present_count;
          const summaryTot =
            s.attendance_summary.total ??
            s.attendance_summary.total_students;
          if (typeof summaryP === "number") {
            present = Math.max(present, summaryP);
          }
          if (typeof summaryTot === "number") {
            total = Math.max(total, summaryTot);
          }
        } else if (typeof s.present_count === "number") {
          present = Math.max(present, s.present_count);
        }

        const sTot = s.total_students || s.students_count || s.student_count;
        if (typeof sTot === "number") {
          total = Math.max(total, sTot);
        }
      });
    }

    // Jika pada hari terpilih tidak ada sesi atau present masih 0, cek sesi terdekat dari skuad ini
    if (present === 0 && allSchedulesList.length > 0) {
      for (const s of allSchedulesList) {
        const sAny = s as any;
        const recMap = getAttendanceRecordMap(sAny);
        const entries = Object.entries(recMap);
        if (entries.length > 0) {
          const pCount = entries.filter(([, st]) => st === "Hadir").length;
          if (pCount > 0) {
            present = Math.max(present, pCount);
            total = Math.max(total, entries.length);
            break;
          }
        }

        if (sAny.attendance_summary && typeof sAny.attendance_summary === "object") {
          const sp = sAny.attendance_summary.present ?? sAny.attendance_summary.hadir ?? sAny.attendance_summary.present_count;
          const st = sAny.attendance_summary.total ?? sAny.attendance_summary.total_students;
          if (typeof sp === "number" && sp > 0) {
            present = Math.max(present, sp);
            if (typeof st === "number" && st > 0) total = Math.max(total, st);
            break;
          }
        } else if (typeof sAny.present_count === "number" && sAny.present_count > 0) {
          present = Math.max(present, sAny.present_count);
          const st = sAny.total_students || sAny.students_count || sAny.student_count;
          if (typeof st === "number" && st > 0) total = Math.max(total, st);
          break;
        }
      }
    }

    if (typeof window !== "undefined") {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith(`coach_att_${selectedDay}`) || k.startsWith(`employee_att_${selectedDay}`))) {
            const raw = localStorage.getItem(k);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && typeof parsed === "object") {
                const entries = Object.entries(parsed);
                const localPresent = entries.filter(
                  ([, st]) => st === "Hadir" || st === "present"
                ).length;
                if (localPresent > 0 || entries.length > 0) {
                  present = Math.max(present, localPresent);
                  total = Math.max(total, entries.length);
                }
              }
            }
          }
        }
      } catch {}
    }

    if (total === 0) {
      if (Array.isArray(squadStudentsData) && squadStudentsData.length > 0) {
        total = squadStudentsData.length;
      } else if (currentSquad && Array.isArray(currentSquad.students) && currentSquad.students.length > 0) {
        total = currentSquad.students.length;
      }
    }

    let rate = 0;
    if (squadSummaryData && typeof squadSummaryData.percentage === "number") {
      rate = squadSummaryData.percentage;
    } else if (total > 0) {
      rate = Math.round((present / total) * 100);
    }

    return {
      presentPlayers: present,
      totalPlayers: total,
      attendanceRate: rate,
    };
  }, [
    sessionAttendanceData,
    squadSummaryData,
    sessionsOnSelectedDay,
    allSchedulesList,
    selectedDay,
    squadStudentsData,
    currentSquad,
  ]);

  const unreadStudentLeaves = useUnreadStudentLeavesCount(studentLeaves);
  const unreadEmployeeLeaves = useUnreadEmployeeLeavesCount(employeeLeaves);
  const pendingLeavesCount = unreadStudentLeaves + unreadEmployeeLeaves;
  const pendingInjuriesCount = useUnreadInjuriesCount(injuriesList);

  const closestDate = allSchedulesList[0]?.session_date;
  const scheduleTitle =
    closestDate === today
      ? t("dash_today_schedule")
      : closestDate
        ? `${t("coach_dash_schedule_title")} (${new Date(closestDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})`
        : t("coach_dash_schedule_title");

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    if (squad.ageClassId) {
      setSelectedAgeClassId(squad.ageClassId);
    }
    if (squad.ku && squad.ku !== "-") {
      setKuFilter(squad.ku);
    }
    setSelectedDay(today);
    setIsSquadModalOpen(false);
    toast.success(`Filter: ${squad.ku} (${squad.teamName})`, {
      duration: 2000,
    });
  };

  const handleSelectAllSquads = () => {
    setSelectedSquadId("ALL");
    setSelectedAgeClassId(undefined);
    setKuFilter("ALL");
    setSelectedDay(today);
    setIsSquadModalOpen(false);
    toast.success("Menampilkan Semua Skuad", {
      duration: 2000,
    });
  };

  const handleKuFilterChange = (ku: string, ageClassId?: string | number) => {
    setKuFilter(ku);
    setSelectedAgeClassId(ageClassId);
  };

  return {
    router,
    isStaff,
    displayName,
    profile,
    user,
    unreadCount,
    coachAgeGroups,
    coachTeamBadges,
    selectedMaterialSession,
    setSelectedMaterialSession,
    materialDetail,
    isMaterialLoading,
    today,
    selectedDay,
    setSelectedDay,
    currentWeekMonday,
    setCurrentWeekMonday,
    selectedSquadId,
    selectedAgeClassId,
    isSquadModalOpen,
    setIsSquadModalOpen,
    kuFilter,
    modalSearch,
    setModalSearch,
    dynamicKuOptions,
    availableSquads,
    currentSquad,
    modalFilteredSquads,
    allSchedulesList,
    isSchedulesLoading,
    scheduleTitle,
    studentLeaves,
    isStudentLeavesLoading,
    pendingLeavesCount,
    pendingInjuriesCount,
    totalActiveSquads,
    sessionStudentStats,
    isSquadsLoading,
    targetSquadId,
    isSquadSummaryLoading,
    handleSelectSquad,
    handleSelectAllSquads,
    handleKuFilterChange,
  };
}
