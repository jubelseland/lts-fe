import { useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatKelompokUsia } from "@/lib/api/coach/use-coach";
import { getLocalizedText, stripHtml } from "@/lib/api/home/home.catalog";
import {
  useCoachSchedules,
} from "@/lib/api/schedules/use-schedules";
import {
  useCoachSquads,
  useCoachProfile,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSessionFilters,
  useEmployeeSquads,
  useEmployeeSessions,
} from "@/lib/api/employee/use-employee";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type { AuthUser } from "@/lib/api/auth/auth.schemas";

import {
  DAY_NAMES,
  DAY_SHORT_NAMES,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  formatToIsoDate,
  isUuid,
  resolveSessionStatus,
  resolveSessionTime,
  resolveSquadNameFromId,
  sortSessionsMondayToSaturday,
  type DayStatus,
  type FilterScope,
  type TrainingSession,
} from "./index";
import type { WeekDayItem } from "../_components/weekly-calendar-strip";
import {
  checkItemPresent,
  getUserScopedKey,
  loadStorageSet,
} from "@/lib/api/coach/coach-checkin.utils";
import { isSessionMatchingSquad } from "@/lib/api/coach/coach-attendance.utils";

interface UseCoachScheduleDataParams {
  user: AuthUser | null;
  isStaff: boolean;
  selectedSquadId: string;
  setSelectedSquadId: (id: string) => void;
  selectedAgeClassId: string | number | undefined;
  setSelectedAgeClassId: (id: string | number | undefined) => void;
  kuFilter: string;
  modalSearch: string;
  filterScope: FilterScope;
  currentWeekMonday: Date;
  currentMonthDate: Date;
  selectedDay: string | null;
  sessionStatusOverrides: Record<string, "scheduled" | "opened" | "completed" | "cancelled">;
}

export function useCoachScheduleData({
  user,
  isStaff,
  selectedSquadId,
  setSelectedSquadId,
  selectedAgeClassId,
  setSelectedAgeClassId,
  kuFilter,
  modalSearch,
  filterScope,
  currentWeekMonday,
  currentMonthDate,
  selectedDay,
  sessionStatusOverrides,
}: UseCoachScheduleDataParams) {
  const { data: apiSquads } = useCoachSquads({ enabled: !isStaff });
  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });

  const { data: rawSessionFilters } = useEmployeeSessionFilters(
    undefined,
    { enabled: isStaff }
  );
  const { data: employeeSquads = [] } = useEmployeeSquads(undefined, { enabled: isStaff });

  // Map ID kelompok usia ke nama terformat (misal: "01a0785e-..." -> "U 13")
  const ageClassMap = useMemo(() => {
    const map = new Map<string, string>();
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses)) {
      apiClasses.forEach((ac: any) => {
        const rawName =
          getLocalizedText(ac?.name) ||
          getLocalizedText(ac?.title) ||
          ac?.code ||
          (ac?.age ? `U ${ac.age}` : "");
        if (ac?.id && rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          map.set(String(ac.id), formatted);
        }
      });
    }
    return map;
  }, [rawSessionFilters]);

  // Opsi Kelompok Usia Dinamis (Pills) MURNI dari data API
  const dynamicKuOptions = useMemo(() => {
    const list: { id?: string | number; label: string; value: string }[] = [
      { label: "Semua", value: "ALL", id: undefined },
    ];
    const seen = new Set<string>();

    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses) && apiClasses.length > 0) {
      apiClasses.forEach((ac: any) => {
        const rawName =
          getLocalizedText(ac?.name) ||
          getLocalizedText(ac?.title) ||
          ac?.code ||
          (ac?.age ? `U ${ac.age}` : `ID-${ac?.id}`);
        const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
        if (!seen.has(formatted)) {
          seen.add(formatted);
          list.push({
            id: ac?.id,
            label: formatted || String(rawName),
            value: formatted || String(rawName),
          });
        }
      });
      return list;
    }

    const squadsSource = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(squadsSource) && squadsSource.length > 0) {
      squadsSource.forEach((sq: any) => {
        const sqAgeClassId = sq?.age_class_id || sq?.age_class?.id;
        const mappedFromId = sqAgeClassId ? ageClassMap.get(String(sqAgeClassId)) : undefined;
        const rawKu =
          mappedFromId ||
          getLocalizedText(sq?.age_class?.name) ||
          sq?.age_class?.code ||
          getLocalizedText(sq?.age_class_name) ||
          getLocalizedText(sq?.age_class) ||
          getLocalizedText(sq?.age_group) ||
          getLocalizedText(sq?.age_category) ||
          getLocalizedText(sq?.ku);

        if (rawKu) {
          const formatted = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
          if (!seen.has(formatted)) {
            seen.add(formatted);
            list.push({
              id: sqAgeClassId,
              label: formatted,
              value: formatted,
            });
          }
        }
      });
      return list;
    }

    return list;
  }, [isStaff, employeeSquads, rawSessionFilters, apiSquads, ageClassMap]);

  // Daftar Skuad / Tim Dinamis MURNI dari respons API backend
  const availableSquads: SquadItem[] = useMemo(() => {
    const rawList = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map((sq: any, idx: number) => {
        const sqAgeClassId = String(sq?.age_class_id || sq?.age_class?.id || "").trim();

        let cleanKu = sqAgeClassId ? ageClassMap.get(sqAgeClassId) : undefined;
        if (!cleanKu) {
          const rawKu =
            getLocalizedText(sq?.age_class?.name) ||
            sq?.age_class?.code ||
            getLocalizedText(sq?.age_class_name) ||
            getLocalizedText(sq?.age_class) ||
            getLocalizedText(sq?.age_group) ||
            getLocalizedText(sq?.age_category) ||
            getLocalizedText(sq?.ku);
          if (rawKu) {
            cleanKu = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
          }
        }

        const rawTeamName = getLocalizedText(sq?.name) || getLocalizedText(sq?.team_name);
        if (!cleanKu && rawTeamName) {
          const match = rawTeamName.match(/U[- ]?(\d+)/i);
          if (match) {
            cleanKu = `U ${match[1]}`;
          }
        }

        const teamName = rawTeamName || (cleanKu ? `${cleanKu} (Tim ${idx + 1})` : `Tim ${idx + 1}`);
        const coachName =
          getLocalizedText(sq?.coach?.full_name) ||
          getLocalizedText(sq?.coach?.name) ||
          getLocalizedText(sq?.coach_name) ||
          getLocalizedText(sq?.head_coach) ||
          getLocalizedText(sq?.instructor) ||
          "";

        const scheduleStr =
          getLocalizedText(sq?.schedule) ||
          getLocalizedText(sq?.training_schedule) ||
          getLocalizedText(sq?.days_schedule) ||
          "";

        return {
          id: String(sq.id || `sq-${idx}`),
          ku: cleanKu || "",
          ageClassId: sqAgeClassId || undefined,
          age_class_id: sqAgeClassId || undefined,
          teamName,
          shortName: getLocalizedText(sq?.short_name) || teamName,
          name: rawTeamName || teamName,
          ageCategory:
            getLocalizedText(sq?.age_category) ||
            getLocalizedText(sq?.age_class?.description) ||
            getLocalizedText(sq?.description) ||
            (cleanKu ? `Kelompok Usia ${cleanKu}` : ""),
          schedule: scheduleStr,
          field: getLocalizedText(sq?.field) || getLocalizedText(sq?.location) || "",
          headCoach: coachName,
          students: Array.isArray(sq?.students) ? sq.students : [],
        };
      });
    }

    return [];
  }, [isStaff, employeeSquads, rawSessionFilters, apiSquads, ageClassMap]);

  // Map ID pelatih ke nama pelatih yang valid dari API filters, squads, dll
  const coachMap = useMemo(() => {
    const map = new Map<string, string>();

    const activeCoachProfile = coachProfile as any;
    if (activeCoachProfile?.id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.id), pName);
      }
    }
    if (activeCoachProfile?.coach_profile_id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.coach_profile_id), pName);
      }
    }

    const filterCoaches =
      rawSessionFilters?.coaches ||
      rawSessionFilters?.data?.coaches ||
      rawSessionFilters?.coach_profiles ||
      rawSessionFilters?.data?.coach_profiles ||
      rawSessionFilters?.coaches_list ||
      rawSessionFilters?.data?.coaches_list ||
      rawSessionFilters?.employees ||
      rawSessionFilters?.data?.employees;

    if (Array.isArray(filterCoaches)) {
      filterCoaches.forEach((c: any) => {
        const cName =
          c?.full_name ||
          c?.name ||
          c?.coach_name ||
          c?.employee?.full_name ||
          c?.employee?.name ||
          c?.user?.name;
        if (cName && typeof cName === "string" && !isUuid(cName)) {
          if (c.id) map.set(String(c.id), cName.trim());
          if (c.coach_profile_id) map.set(String(c.coach_profile_id), cName.trim());
          if (c.coach_id) map.set(String(c.coach_id), cName.trim());
          if (c.user_id) map.set(String(c.user_id), cName.trim());
        }
      });
    }

    const allSquadsList = [...(availableSquads || []), ...(apiSquads || [])];
    allSquadsList.forEach((sq: any) => {
      const sqCoachName =
        sq?.head_coach ||
        sq?.coach_name ||
        sq?.coach?.name ||
        sq?.coach?.full_name ||
        sq?.coach_profile?.name ||
        sq?.coach_profile?.full_name;
      if (sqCoachName && typeof sqCoachName === "string" && !isUuid(sqCoachName)) {
        if (sq.coach_profile_id) map.set(String(sq.coach_profile_id), sqCoachName.trim());
        if (sq.coach_id) map.set(String(sq.coach_id), sqCoachName.trim());
      }
    });

    return map;
  }, [coachProfile, rawSessionFilters, availableSquads, apiSquads]);

  // Sinkronisasi otomatis skuad pertama saat data filter dimuat
  useEffect(() => {
    if (availableSquads.length > 0 && !selectedSquadId) {
      const first = availableSquads[0];
      setSelectedSquadId(first.id);
      if (first.ageClassId) {
        setSelectedAgeClassId(first.ageClassId);
      }
    }
  }, [availableSquads, selectedSquadId, setSelectedSquadId, setSelectedAgeClassId]);

  const currentSquad: SquadItem | null = useMemo(() => {
    if (availableSquads.length === 0) return null;
    return (
      availableSquads.find((sq) => sq.id === selectedSquadId) ||
      availableSquads[0]
    );
  }, [availableSquads, selectedSquadId]);

  const modalFilteredSquads = useMemo(() => {
    return availableSquads.filter((sq) => {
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
        (sq.teamName && sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name && sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));

      const matchKu = kuFilter === "ALL" ? true : (matchAgeClassId || matchKuName);

      const matchSearch =
        modalSearch === "" ||
        sq.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.shortName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.teamName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.ku.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.headCoach.toLowerCase().includes(modalSearch.toLowerCase());
      return matchKu && matchSearch;
    });
  }, [availableSquads, kuFilter, selectedAgeClassId, modalSearch]);

  const todayIso = useMemo(() => formatToIsoDate(new Date()), []);

  // Query params dinamis untuk endpoint backend
  const apiQueryParams = useMemo(() => {
    const empParams: Record<string, any> = {};

    let resolvedAgeClassId: string | number | undefined = selectedAgeClassId;
    if (!resolvedAgeClassId && kuFilter && kuFilter !== "ALL") {
      const matchedKuOpt = dynamicKuOptions.find(
        (opt) =>
          opt.value.toLowerCase() === kuFilter.toLowerCase() ||
          opt.label.toLowerCase() === kuFilter.toLowerCase()
      );
      if (matchedKuOpt?.id) {
        resolvedAgeClassId = matchedKuOpt.id;
      }
    }

    let resolvedSquadId: string | number | undefined = undefined;
    if (selectedSquadId && selectedSquadId !== "ALL" && selectedSquadId !== "u12-utama") {
      const found = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
      if (found && (isUuid(found.id) || !isNaN(Number(found.id)))) {
        resolvedSquadId = found.id;
        if (!resolvedAgeClassId && found.ageClassId) {
          resolvedAgeClassId = found.ageClassId;
        }
      } else if (isUuid(selectedSquadId) || !isNaN(Number(selectedSquadId))) {
        resolvedSquadId = selectedSquadId;
      }
    }

    if (resolvedAgeClassId && (isUuid(String(resolvedAgeClassId)) || !isNaN(Number(resolvedAgeClassId)))) {
      empParams.age_class_id = resolvedAgeClassId;
    }
    if (resolvedSquadId && (isUuid(String(resolvedSquadId)) || !isNaN(Number(resolvedSquadId)))) {
      empParams.squad_id = resolvedSquadId;
    }

    if (filterScope === "weekly") {
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      empParams.date_from = formatToIsoDate(currentWeekMonday);
      empParams.date_to = formatToIsoDate(endOfWeek);
    } else if (filterScope === "monthly") {
      const y = currentMonthDate.getFullYear();
      const m = currentMonthDate.getMonth();
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);
      empParams.date_from = formatToIsoDate(firstDay);
      empParams.date_to = formatToIsoDate(lastDay);
      empParams.month = m + 1;
      empParams.year = y;
    }

    return empParams;
  }, [
    kuFilter,
    selectedAgeClassId,
    selectedSquadId,
    dynamicKuOptions,
    availableSquads,
    filterScope,
    currentWeekMonday,
    currentMonthDate,
  ]);

  // Fetch coach schedules from API (/pwa/coach/sessions)
  const { data: apiSchedulesData, isLoading: isCoachSchedulesLoading } = useCoachSchedules(apiQueryParams, {
    enabled: !isStaff,
  });
  const { data: employeeSessionsData, isLoading: isEmpSessionsLoading } = useEmployeeSessions(apiQueryParams, {
    enabled: isStaff,
  });
  const { data: rawEmpAllSessions, isLoading: isEmpAllLoading } = useEmployeeSessions(undefined, {
    enabled: isStaff,
  });

  const isSchedulesLoading = isStaff
    ? isEmpSessionsLoading && isEmpAllLoading
    : isCoachSchedulesLoading;

  // Unpack array sesi jika API membungkus data dalam struktur bersarang
  const rawSessionsList = useMemo(() => {
    const unpackList = (src: any): any[] => {
      if (!src) return [];
      if (Array.isArray(src) && src.length > 0) return src;
      const obj = src as any;
      if (Array.isArray(obj.sessions) && obj.sessions.length > 0) return obj.sessions;
      if (Array.isArray(obj.schedules) && obj.schedules.length > 0) return obj.schedules;
      if (Array.isArray(obj.data) && obj.data.length > 0) return obj.data;
      if (Array.isArray(obj.items) && obj.items.length > 0) return obj.items;
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.sessions) && obj.data.sessions.length > 0) return obj.data.sessions;
        if (Array.isArray(obj.data.schedules) && obj.data.schedules.length > 0) return obj.data.schedules;
        if (Array.isArray(obj.data.data) && obj.data.data.length > 0) return obj.data.data;
        if (Array.isArray(obj.data.items) && obj.data.items.length > 0) return obj.data.items;
      }
      return [];
    };

    if (!isStaff) {
      const coachSources = [apiSchedulesData, rawSessionFilters];
      for (const src of coachSources) {
        const res = unpackList(src);
        if (res.length > 0) return res;
      }
      return [];
    }

    // Untuk pegawai/staf:
    // 1. Coba hasil dari employeeSessionsData (yang dipanggil dengan apiQueryParams)
    const filteredEmpList = unpackList(employeeSessionsData);
    if (filteredEmpList.length > 0) {
      return filteredEmpList;
    }

    // 2. Fallback: ambil dari seluruh sesi pegawai (rawEmpAllSessions)
    const allEmpList = unpackList(rawEmpAllSessions);
    if (allEmpList.length > 0) {
      // Jika user memilih skuad tertentu (bukan ALL), filter sesuai skuad terpilih
      if (selectedSquadId && selectedSquadId !== "ALL") {
        const selectedSquad = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
        const matched = allEmpList.filter((s: any) => {
          if (isSessionMatchingSquad(s, selectedSquad, selectedSquadId)) return true;
          const sqId = s.squad_id ?? s.squad?.id ?? s.team_id ?? s.batch_id;
          if (sqId && (String(sqId) === String(selectedSquadId) || (selectedSquad && String(sqId) === String(selectedSquad.id)))) {
            return true;
          }
          if (selectedSquad?.ageClassId) {
            const agId = s.age_class_id ?? s.age_class?.id;
            if (agId && String(agId) === String(selectedSquad.ageClassId)) return true;
          }
          if (selectedSquad?.ku) {
            const normKu = selectedSquad.ku.toLowerCase().replace(/[^a-z0-9]/g, "");
            const sKu = (s.ku || s.age_group || s.age_class?.name || s.age_class_name || "")
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "");
            if (normKu && sKu && (normKu === sKu || normKu.includes(sKu) || sKu.includes(normKu))) {
              return true;
            }
          }
          return false;
        });

        if (matched.length > 0) {
          return matched;
        }
      }
      return allEmpList;
    }

    // 3. Fallback terakhir ke rawSessionFilters
    return unpackList(rawSessionFilters);
  }, [
    isStaff,
    apiSchedulesData,
    employeeSessionsData,
    rawEmpAllSessions,
    rawSessionFilters,
    selectedSquadId,
    availableSquads,
  ]);

  // Informasi skuad binaan pelatih dinamis dari API / profil / sesi aktif
  const coachSquadInfo = useMemo(() => {
    const coachName =
      coachProfile?.full_name ||
      coachProfile?.name ||
      user?.name ||
      "Pelatih Akademi";

    const cleanKu = (val: any) => {
      const text = getLocalizedText(val);
      if (!text) return "";
      const formatted = formatKelompokUsia(text);
      if (!formatted) return "";
      return formatted.replace(/^U-?/i, "U ");
    };

    if (Array.isArray(apiSquads) && apiSquads.length > 0) {
      const first = apiSquads[0];
      const rawKu =
        cleanKu(first.ku) ||
        cleanKu(first.age_group) ||
        cleanKu(first.age_category) ||
        cleanKu(first.kelompok_usia) ||
        cleanKu(coachProfile?.kelompok_usia) ||
        "";
      const rawTeam = first.team_name || first.teamName || first.name || "";
      const teamName = getLocalizedText(rawTeam);
      
      let title = teamName;
      if (rawKu && teamName) {
        title =
          teamName.toLowerCase().includes(rawKu.toLowerCase().replace(/\s+/g, "")) ||
          teamName.toLowerCase().includes(rawKu.toLowerCase())
            ? teamName
            : `${rawKu} (${teamName})`;
      } else if (teamName) {
        title = teamName;
      } else if (rawKu) {
        title = `Kelas ${rawKu}`;
      } else {
        title = "Skuad Binaan";
      }

      return {
        ku: rawKu,
        teamName,
        title,
        coachName,
      };
    }

    if (rawSessionsList && rawSessionsList.length > 0) {
      const firstSch = rawSessionsList[0];
      const targetSquadId = firstSch.squad_id ?? firstSch.squad?.id ?? firstSch.batch_id;
      const rawResolved = resolveSquadNameFromId(
        targetSquadId,
        firstSch.squad || firstSch.batch,
        "",
        apiSquads,
        firstSch,
        ageClassMap
      );
      const resolved = getLocalizedText(rawResolved);
      if (resolved && resolved !== "Liga Top Skor" && resolved !== "Liga TopSkor" && !resolved.includes("U 12 (Tim Utama)")) {
        return {
          ku: "",
          teamName: resolved,
          title: resolved,
          coachName,
        };
      }
    }

    if (coachProfile?.squads && Array.isArray(coachProfile.squads) && coachProfile.squads.length > 0) {
      const first = coachProfile.squads[0];
      const rawKu =
        cleanKu(first.ku) ||
        cleanKu(first.age_group) ||
        cleanKu(first.age_category) ||
        cleanKu(coachProfile?.kelompok_usia) ||
        "";
      const rawTeam = first.team_name || first.name || "";
      const teamName = getLocalizedText(rawTeam);
      const title =
        rawKu && teamName
          ? `${rawKu} (${teamName})`
          : teamName || (rawKu ? `Kelas ${rawKu}` : "Skuad Binaan");

      return {
        ku: rawKu,
        teamName,
        title,
        coachName,
      };
    }

    if (coachProfile?.kelompok_usia) {
      const ku = cleanKu(coachProfile.kelompok_usia);
      return {
        ku,
        teamName: ku ? `Kelas ${ku}` : "Skuad Binaan",
        title: ku ? `Kelas ${ku}` : "Skuad Binaan",
        coachName,
      };
    }

    return {
      ku: "",
      teamName: "Skuad Binaan",
      title: "Skuad Binaan",
      coachName,
    };
  }, [apiSquads, rawSessionsList, coachProfile, user, ageClassMap]);

  // Tracking absensi masuk lokal yang tersimpan di device user
  const effectiveUserId = user?.id || (user as any)?.profiles?.coach?.id || (user as any)?.profiles?.employee?.id;
  const localCheckedInSessionIds = useMemo(() => {
    const coachInKey = getUserScopedKey(effectiveUserId, "coach_checked_in_sessions");
    return loadStorageSet(coachInKey);
  }, [effectiveUserId]);
  const localCheckedInDates = useMemo(() => {
    const empInKey = getUserScopedKey(effectiveUserId, "employee_checked_in");
    return loadStorageSet(empInKey);
  }, [effectiveUserId]);

  // Normalisasi data sesi murni dari API backend
  const allSessions: TrainingSession[] = useMemo(() => {
    if (rawSessionsList && rawSessionsList.length > 0) {
      const parsed = rawSessionsList.map((sch: any) => {
        const dateVal = sch.session_date || sch.date || sch.tanggal;
        let schDate = new Date();
        if (dateVal) {
          const parsedDate = new Date(dateVal);
          if (!isNaN(parsedDate.getTime())) {
            schDate = parsedDate;
          }
        }

        const sessionDate = formatToIsoDate(schDate);
        const isToday = Boolean(sessionDate === todayIso);
        const time = resolveSessionTime(sch);
        const rawLocation =
          typeof sch.location === "string" && sch.location.trim()
            ? sch.location.trim()
            : sch.location?.name || sch.location || sch.venue || currentSquad?.field || "Lapangan Akademi";
        const location = getLocalizedText(rawLocation) || "Lapangan Akademi";

        const targetSquadId = sch.squad_id ?? sch.squadId ?? sch.squad?.id ?? sch.batch_id ?? sch.batch?.id;
        const resolvedSquadObj = sch.squad || sch.batch;
        const ku = resolveSquadNameFromId(
          targetSquadId,
          resolvedSquadObj,
          currentSquad ? `${currentSquad.ku} (${currentSquad.teamName})` : "",
          availableSquads,
          sch,
          ageClassMap
        );

        let coach = "";

        if (sch.coach_profile && typeof sch.coach_profile === "object") {
          const cp = sch.coach_profile;
          const name =
            cp.full_name ||
            cp.name ||
            cp.coach_name ||
            cp.nama ||
            cp.nama_lengkap ||
            cp.employee?.full_name ||
            cp.employee?.name ||
            cp.employee?.nama_lengkap ||
            cp.user?.name ||
            cp.user?.full_name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        if (!coach && sch.coach && typeof sch.coach === "object") {
          const c = sch.coach;
          const name =
            c.name ||
            c.full_name ||
            c.coach_name ||
            c.nama ||
            c.user?.name ||
            c.employee?.full_name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        if (!coach && typeof sch.coach === "string" && sch.coach.trim() && !isUuid(sch.coach)) {
          coach = sch.coach.trim();
        }

        if (!coach) {
          const direct =
            sch.coach_name ||
            sch.coach_full_name ||
            sch.nama_pelatih ||
            sch.pelatih ||
            sch.employee?.full_name ||
            sch.employee?.name ||
            sch.instructor?.name ||
            sch.instructor?.full_name;
          if (typeof direct === "string" && direct.trim() && !isUuid(direct)) {
            coach = direct.trim();
          }
        }

        if (!coach && sch.coach_profile_id && typeof sch.coach_profile_id === "object") {
          const cpi = sch.coach_profile_id;
          const name = cpi.full_name || cpi.name || cpi.coach_name || cpi.user?.name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        if (
          !coach &&
          typeof sch.coach_profile_id === "string" &&
          sch.coach_profile_id.trim() &&
          !isUuid(sch.coach_profile_id)
        ) {
          coach = sch.coach_profile_id.trim();
        }

        const targetCoachId = sch.coach_profile_id ?? sch.coach_id ?? sch.employee_id;
        if (!coach && targetCoachId) {
          const mappedName = coachMap.get(String(targetCoachId));
          if (mappedName && !isUuid(mappedName)) {
            coach = mappedName;
          }
        }

        if (
          !coach &&
          targetCoachId &&
          coachProfile?.id &&
          String(targetCoachId) === String(coachProfile.id)
        ) {
          const pName = coachProfile.full_name || coachProfile.name || (user?.name !== "Coach SSB" ? user?.name : "");
          if (pName && !isUuid(pName)) {
            coach = pName;
          }
        }

        if (!coach) {
          const matchingSquad =
            resolvedSquadObj ||
            availableSquads.find((s) => String(s.id) === String(targetSquadId));
          if (matchingSquad) {
            const sqCoach =
              matchingSquad.head_coach ||
              matchingSquad.coach_name ||
              matchingSquad.coach?.name ||
              matchingSquad.coach_profile?.name ||
              matchingSquad.coach_profile?.full_name;
            if (typeof sqCoach === "string" && sqCoach.trim() && !isUuid(sqCoach)) {
              coach = sqCoach.trim();
            }
          }
        }

        if (!coach) {
          coach = "Belum ditentukan";
        }

        const rawMateri =
          sch.training_focus ||
          sch.trainingFocus ||
          sch.focus ||
          sch.material_title ||
          sch.topic ||
          sch.title ||
          sch.notes ||
          sch.materi;
        const materi =
          stripHtml(getLocalizedText(rawMateri)) ||
          (ku ? `Materi Latihan ${ku}` : "Materi Latihan");
        const status = sessionStatusOverrides[String(sch.id)] || resolveSessionStatus(sch);

        const dayIdx = schDate.getDay();
        const monthIdx = schDate.getMonth();
        const dayName = DAY_NAMES[dayIdx];
        const fullDate = `${schDate.getDate()} ${MONTH_NAMES[monthIdx]} ${schDate.getFullYear()}`;

        const isCoachAttendancePresent =
          checkItemPresent(sch.coach_attendance) ||
          checkItemPresent(sch.employee_attendance) ||
          checkItemPresent(sch) ||
          Boolean(
            sch.coach_attendance ||
            sch.coach_attended ||
            sch.is_coach_attended ||
            sch.coach_checked_in ||
            sch.has_coach_attendance ||
            sch.coach_attendance_id ||
            sch.coach_attendance_at ||
            sch.employee_attendance ||
            sch.is_employee_attended ||
            sch.has_employee_attendance ||
            sch.employee_checked_in ||
            (Array.isArray(sch.attendances) &&
              sch.attendances.some(
                (a: any) =>
                  (a.role === "coach" ||
                    a.type === "coach" ||
                    a.actor === "coach" ||
                    a.role === "employee" ||
                    a.type === "employee" ||
                    a.actor === "employee") &&
                  checkItemPresent(a),
              )) ||
            sch.coach_profile?.attendance,
          );

        const isLocallyCheckedIn =
          Boolean(sch.id && localCheckedInSessionIds.has(String(sch.id))) ||
          Boolean(localCheckedInDates.has(sessionDate));

        const hasCoachAttended = isCoachAttendancePresent || isLocallyCheckedIn;

        return {
          id: String(sch.id ?? `sess-${sessionDate}-${Math.random()}`),
          sessionDate,
          rawDate: schDate,
          dateStr: String(schDate.getDate()),
          dayName,
          fullDate,
          time,
          location,
          ku: getLocalizedText(ku),
          squad_id: targetSquadId,
          squadId: targetSquadId,
          squad: resolvedSquadObj,
          coach,
          materi,
          periodName:
            getLocalizedText(sch.period?.name) ||
            getLocalizedText(sch.period_name) ||
            getLocalizedText(sch.academic_year?.name) ||
            "Periode Aktif",
          status,
          isToday,
          rawSession: sch,
          hasCoachAttended,
        };
      });

      const squadCoachMap = new Map<string, string>();
      for (const s of parsed) {
        if (s.squad_id && s.coach && s.coach !== "Belum ditentukan") {
          squadCoachMap.set(String(s.squad_id), s.coach);
        }
      }
      const resolvedList = parsed.map((s) => {
        if (s.coach === "Belum ditentukan" && s.squad_id) {
          const resolved = squadCoachMap.get(String(s.squad_id));
          if (resolved) return { ...s, coach: resolved };
        }
        return s;
      });
      return sortSessionsMondayToSaturday(resolvedList);
    }

    return [];
  }, [
    rawSessionsList,
    currentSquad,
    availableSquads,
    sessionStatusOverrides,
    todayIso,
    coachMap,
    coachProfile,
    user?.name,
    ageClassMap,
    localCheckedInSessionIds,
    localCheckedInDates,
  ]);

  // Kalender mingguan
  const weekDays: WeekDayItem[] = useMemo(() => {
    const days: WeekDayItem[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekMonday);
      d.setDate(currentWeekMonday.getDate() + i);
      const dateIso = formatToIsoDate(d);
      const dateNum = d.getDate().toString();
      const matching = allSessions.filter((s) => s.sessionDate === dateIso);
      const isToday = dateIso === todayIso;

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      const dayIdx = d.getDay();
      days.push({
        dateObj: d,
        dateIso,
        dateNum,
        dayShort: DAY_SHORT_NAMES[dayIdx],
        dayFull: DAY_NAMES[dayIdx],
        dayStatus,
        isToday,
      });
    }
    return days;
  }, [currentWeekMonday, allSessions, todayIso]);

  const weekRangeTitle = useMemo(() => {
    const start = currentWeekMonday;
    const end = new Date(currentWeekMonday);
    end.setDate(currentWeekMonday.getDate() + 6);

    const sameMonth = start.getMonth() === end.getMonth();
    const sameYear = start.getFullYear() === end.getFullYear();

    if (sameMonth && sameYear) {
      return `${start.getDate()} – ${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
    } else if (sameYear) {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${start.getFullYear()}`;
    } else {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${end.getFullYear()}`;
    }
  }, [currentWeekMonday]);

  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  // Filter sesi sesuai mode & tanggal, lalu urutkan dari hari Senin ke hari Sabtu
  const filteredSessions = useMemo(() => {
    const list = allSessions.filter((session) => {
      const sDate = session.sessionDate;

      if (filterScope === "weekly") {
        const startWeek = formatToIsoDate(currentWeekMonday);
        const endOfWeekDate = new Date(currentWeekMonday);
        endOfWeekDate.setDate(currentWeekMonday.getDate() + 6);
        const endWeek = formatToIsoDate(endOfWeekDate);

        if (sDate < startWeek || sDate > endWeek) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      if (filterScope === "monthly" || filterScope === "period") {
        const y = currentMonthDate.getFullYear();
        const m = currentMonthDate.getMonth();
        if (session.rawDate.getFullYear() !== y || session.rawDate.getMonth() !== m) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      return true;
    });

    return sortSessionsMondayToSaturday(list);
  }, [allSessions, filterScope, currentWeekMonday, currentMonthDate, selectedDay]);

  return {
    dynamicKuOptions,
    availableSquads,
    currentSquad,
    modalFilteredSquads,
    isSchedulesLoading,
    coachSquadInfo,
    allSessions,
    weekDays,
    weekRangeTitle,
    monthTitle,
    filteredSessions,
  };
}
