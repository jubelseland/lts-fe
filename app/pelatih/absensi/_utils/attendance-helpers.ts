/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatKelompokUsia } from "@/lib/api/coach/use-coach";
import {
  extractSessionDate,
  isSessionMatchingSquad,
  isUuid,
} from "@/lib/api/coach/coach-attendance.utils";
import type { SquadItem } from "./types";

export function buildAgeClassMap(
  rawSessionFilters: any,
  employeeSquads: any[],
  coachProfile: any,
  user: any,
  apiSquads: any[]
): Map<string, string> {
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
      const rawName = ac?.name || ac?.title || ac?.code || (ac?.age ? `U-${ac.age}` : "");
      if (ac?.id && rawName) {
        map.set(String(ac.id), formatKelompokUsia(String(rawName)));
      }
    });
  }

  const coachAny = coachProfile as any;
  const userAny = user as any;
  const allSources = [
    ...(Array.isArray(employeeSquads) ? employeeSquads : []),
    ...(Array.isArray(coachAny?.teams) ? coachAny.teams : []),
    ...(Array.isArray(coachAny?.squads) ? coachAny.squads : []),
    ...(Array.isArray(userAny?.teams) ? userAny.teams : []),
    ...(Array.isArray(userAny?.squads) ? userAny.squads : []),
    ...(Array.isArray(apiSquads) ? apiSquads : []),
  ];

  allSources.forEach((t: any) => {
    const ageClassName =
      t?.age_class?.name ||
      t?.age_class?.title ||
      t?.age_class?.code ||
      t?.age_class_name ||
      t?.age_group ||
      t?.kelompok_usia;
    if (ageClassName) {
      const formatted = formatKelompokUsia(String(ageClassName));
      if (t?.age_class_id) map.set(String(t.age_class_id), formatted);
      if (t?.age_class?.id) map.set(String(t.age_class.id), formatted);
    }
  });

  return map;
}

export function buildAvailableSquads(
  isStaff: boolean,
  employeeSquads: any[],
  rawSessionFilters: any,
  allSquadSources: any[],
  apiSquads: any[],
  ageClassMap: Map<string, string>
): SquadItem[] {
  const rawList = isStaff
    ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
        ? employeeSquads
        : rawSessionFilters?.squads ||
          rawSessionFilters?.data?.squads ||
          (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
          (Array.isArray(rawSessionFilters) ? rawSessionFilters : null) ||
          allSquadSources)
    : (allSquadSources.length > 0 ? allSquadSources : apiSquads);

  if (Array.isArray(rawList) && rawList.length > 0) {
    const map = new Map<string, SquadItem>();
    rawList.forEach((sq: any, idx: number) => {
      const sqAgeClassId = String(sq?.age_class_id || sq?.age_class?.id || "").trim();

      let cleanKu = sqAgeClassId ? ageClassMap.get(sqAgeClassId) : undefined;
      if (!cleanKu) {
        const rawKu =
          sq?.age_class?.name ||
          sq?.age_class?.code ||
          sq?.age_class_name ||
          (typeof sq?.age_class === "string" ? sq.age_class : null) ||
          sq?.age_group ||
          sq?.age_category ||
          sq?.ku;
        if (rawKu) {
          cleanKu = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
        }
      }

      if (!cleanKu && sq?.name) {
        const match = String(sq.name).match(/U[- ]?(\d+)/i);
        if (match) {
          cleanKu = `U ${match[1]}`;
        }
      }

      const teamName = sq?.name || sq?.team_name || (cleanKu ? `${cleanKu} (Tim ${idx + 1})` : `Tim ${idx + 1}`);
      const coachName =
        sq?.coach?.full_name ||
        sq?.coach?.name ||
        sq?.coach_name ||
        sq?.head_coach ||
        sq?.instructor ||
        "-";

      const scheduleStr =
        sq?.schedule ||
        sq?.training_schedule ||
        sq?.days_schedule ||
        "-";

      const id = String(sq.id || sq.squad_id || `sq-${idx}`);
      map.set(id, {
        id,
        ku: cleanKu || "-",
        ageClassId: sqAgeClassId || undefined,
        age_class_id: sqAgeClassId || undefined,
        teamName,
        shortName: sq?.short_name || teamName,
        name: sq?.name || teamName,
        ageCategory:
          sq?.age_category ||
          sq?.age_class?.description ||
          sq?.description ||
          (cleanKu ? `Kelompok Usia ${cleanKu}` : "-"),
        schedule: scheduleStr,
        field: sq?.field || sq?.location || "-",
        headCoach: coachName,
        students: Array.isArray(sq?.students) ? sq.students : [],
      });
    });

    return Array.from(map.values());
  }

  return [];
}

export function buildSessionQueryParams(
  selectedSquadId: string,
  availableSquads: SquadItem[]
): Record<string, any> | undefined {
  const params: Record<string, any> = {};

  let resolvedAgeClassId: string | number | undefined = undefined;
  let resolvedSquadId: string | number | undefined = undefined;

  if (selectedSquadId && selectedSquadId !== "ALL") {
    const found = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
    if (found) {
      if (isUuid(found.id) || (!isNaN(Number(found.id)) && Number(found.id) > 0)) {
        resolvedSquadId = found.id;
      }
      const aId = found.ageClassId || found.age_class_id;
      if (aId && (isUuid(String(aId)) || (!isNaN(Number(aId)) && Number(aId) > 0))) {
        resolvedAgeClassId = aId;
      }
    } else if (isUuid(selectedSquadId) || (!isNaN(Number(selectedSquadId)) && Number(selectedSquadId) > 0)) {
      resolvedSquadId = selectedSquadId;
    }
  }

  if (resolvedAgeClassId) {
    params.age_class_id = resolvedAgeClassId;
  }
  if (resolvedSquadId) {
    params.squad_id = resolvedSquadId;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

export function extractActiveSessions(sources: any[]): any[] {
  for (const src of sources) {
    if (!src) continue;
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
  }

  for (const src of sources) {
    if (!src) continue;
    if (Array.isArray(src)) return src;
    const obj = src as any;
    if (Array.isArray(obj.sessions)) return obj.sessions;
    if (Array.isArray(obj.schedules)) return obj.schedules;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.items)) return obj.items;
  }

  return [];
}

export function matchSession(
  activeSessions: any[],
  selectedDate: string,
  selectedSquadId: string,
  availableSquads: SquadItem[],
  requestedSessionId: string | null,
  requestedSessionDetail: any,
  isStaff: boolean
): any | null {
  if (isStaff && !selectedSquadId && !requestedSessionId) {
    return null;
  }

  const selSquad = availableSquads.find((sq) => String(sq.id) === String(selectedSquadId)) || null;

  if (Array.isArray(activeSessions) && activeSessions.length > 0) {
    const onDate = activeSessions.filter((s: any) => extractSessionDate(s) === selectedDate);
    if (onDate.length > 0) {
      if (selectedSquadId || selSquad?.id) {
        const bySquad = onDate.find((s: any) => isSessionMatchingSquad(s, selSquad, selectedSquadId));
        return bySquad || null;
      }
      return isStaff ? null : onDate[0];
    }
  }

  if (requestedSessionId && requestedSessionDetail) {
    const reqDate = extractSessionDate(requestedSessionDetail);
    if (!reqDate || reqDate === selectedDate) return requestedSessionDetail;
  }

  return null;
}

export function calculateScheduledDates(
  activeSessions: any[],
  selectedSquadId: string,
  availableSquads: SquadItem[],
  isStaff: boolean,
  requestedSessionDetail: any,
  todayIso: string
) {
  const active: Date[] = [];
  const ended: Date[] = [];
  const all: Date[] = [];
  const seenActive = new Set<string>();
  const seenEnded = new Set<string>();
  const seenAll = new Set<string>();

  const selSquad = availableSquads.find((sq) => String(sq.id) === String(selectedSquadId)) || null;

  const processSession = (s: any) => {
    const dStr = extractSessionDate(s);
    if (!dStr) return;

    const parts = dStr.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return;

    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

    if (!seenAll.has(dStr)) {
      seenAll.add(dStr);
      all.push(dateObj);
    }

    const rawStatus = String(
      s?.status?.name || s?.status?.value || s?.status || s?.session_status || ""
    )
      .toLowerCase()
      .trim();
    const isCompletedOrClosed =
      rawStatus === "completed" ||
      rawStatus === "selesai" ||
      rawStatus === "cancelled" ||
      rawStatus === "dibatalkan" ||
      Boolean(s?.attendance_closed_at) ||
      Boolean(s?.is_completed) ||
      Boolean(s?.is_closed);

    const isPastDate = dStr < todayIso;

    if (isCompletedOrClosed || isPastDate) {
      if (!seenEnded.has(dStr)) {
        seenEnded.add(dStr);
        ended.push(dateObj);
      }
    } else {
      if (!seenActive.has(dStr)) {
        seenActive.add(dStr);
        active.push(dateObj);
      }
    }
  };

  if (Array.isArray(activeSessions)) {
    activeSessions.forEach((s: any) => {
      if (selectedSquadId || selSquad?.id) {
        if (!isSessionMatchingSquad(s, selSquad, selectedSquadId)) {
          return;
        }
      } else if (isStaff) {
        return;
      }

      processSession(s);
    });
  }

  if (requestedSessionDetail) {
    processSession(requestedSessionDetail);
  }

  return {
    activeScheduledDates: active,
    endedScheduledDates: ended,
    scheduledDates: all,
  };
}

export function formatDateToIndonesian(selectedDate?: string | null): string {
  if (!selectedDate) return "-";
  const parts = selectedDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return "-";
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
