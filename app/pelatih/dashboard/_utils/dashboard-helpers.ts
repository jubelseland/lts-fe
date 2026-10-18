/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatCoachTeams, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type {
  DashboardLeave,
  DashboardProfile,
  DashboardRecord,
  DashboardSchedule,
  KuOption,
} from "./types";

function isEmail(value: unknown): boolean {
  return typeof value === "string" && value.includes("@");
}

function validName(value: unknown) {
  return typeof value === "string" && value.trim() && !isEmail(value) ? value.trim() : null;
}

export function resolveDashboardName(
  user: DashboardRecord | undefined,
  profile: DashboardProfile | undefined,
  isStaff: boolean
) {
  const coachProfile = user?.profiles?.coach;
  const employeeProfile = user?.profiles?.employee;
  const names = isStaff
    ? [profile?.full_name, profile?.employee?.full_name, employeeProfile?.full_name, profile?.name, user?.name]
    : [
        coachProfile?.full_name,
        coachProfile?.name,
        coachProfile?.coach_name,
        profile?.full_name,
        profile?.name,
        profile?.coach?.full_name,
        profile?.coach?.name,
        profile?.employee?.full_name,
        user?.name,
      ];

  const name = names.map(validName).find(Boolean);
  if (name) return name;

  const fallback = user?.email;
  if (isEmail(fallback)) {
    return fallback.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (char: string) => char.toUpperCase());
  }
  return isStaff ? "Staff Akademi" : "Pelatih Akademi";
}

export function getCoachAgeGroups(profile: DashboardProfile | undefined, isStaff: boolean) {
  if (isStaff) return "Semua Tim & Kelas";

  const rawTeams =
    profile?.teams ||
    profile?.squads ||
    profile?.batches ||
    (profile?.team ? [profile.team] : null) ||
    (profile?.squad ? [profile.squad] : null) ||
    (profile?.batch ? [profile.batch] : null);

  if (Array.isArray(rawTeams) && rawTeams.length > 0) {
    const formatted = formatCoachTeams(rawTeams);
    if (formatted !== "-") return formatted;
  }

  for (const value of [profile?.kelompok_usia, profile?.age_groups, profile?.age_category, profile?.kelas]) {
    if (value) return formatKelompokUsia(String(value));
  }
  return "-";
}

export function getCoachTeamBadges(profile: DashboardProfile | undefined, user: DashboardRecord | undefined) {
  const rawTeams = (profile?.teams || user?.teams || profile?.coach?.teams || []) as DashboardRecord[];
  if (!Array.isArray(rawTeams)) return [];

  const badges: string[] = [];
  rawTeams.forEach((team) => {
    const teamName = typeof team?.name === "string" ? team.name.trim() : "";
    const ageClass =
      typeof team?.age_class === "object"
        ? team.age_class?.name
        : typeof team?.age_class === "string"
        ? team.age_class
        : "";
    const formattedTeam = teamName ? formatKelompokUsia(teamName) : "";
    const formattedAge = ageClass ? formatKelompokUsia(String(ageClass)) : "";

    if (formattedTeam && formattedAge && formattedTeam.toLowerCase() !== formattedAge.toLowerCase()) {
      badges.push(formattedTeam, formattedAge);
    } else if (formattedTeam || formattedAge) {
      badges.push(formattedTeam || formattedAge);
    }
  });

  return Array.from(new Set(badges.filter(Boolean)));
}

export function unwrapRecords(value: unknown): DashboardRecord[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  const data = value as DashboardRecord;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

export function getDateRange(days = 30) {
  const today = new Date();
  const date = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  const future = new Date(today);
  future.setDate(today.getDate() + days);
  return { today: date(today), future: date(future) };
}

export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function unpackSchedules(raw: unknown): DashboardSchedule[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as DashboardSchedule[];
  const obj = raw as any;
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
}

export function getSessionIsoDate(s: any): string {
  if (!s) return "";
  const raw =
    s.session_date ||
    s.sessionDate ||
    s.date ||
    s.tanggal ||
    s.training_date ||
    s.start_at ||
    s.scheduled_at ||
    s.created_at;
  if (!raw) return "";
  if (typeof raw === "string") {
    const match = raw.trim().match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return formatToIsoDate(d);
  return "";
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function buildDashboardAgeClassMap(rawSessionFilters: any): Map<string, string> {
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
}

export function buildDashboardKuOptions(
  isStaff: boolean,
  rawEmpSquads: any,
  rawSessionFilters: any,
  rawCoachSquads: any,
  ageClassMap: Map<string, string>
): KuOption[] {
  const list: KuOption[] = [{ label: "Semua", value: "ALL", id: undefined }];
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
    ? (Array.isArray(rawEmpSquads) && rawEmpSquads.length > 0
        ? rawEmpSquads
        : rawSessionFilters?.squads ||
          rawSessionFilters?.data?.squads ||
          (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
          (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
    : rawCoachSquads;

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
}

export function buildDashboardAvailableSquads(
  isStaff: boolean,
  rawEmpSquads: any,
  rawSessionFilters: any,
  rawCoachSquads: any,
  ageClassMap: Map<string, string>
): SquadItem[] {
  const rawList = isStaff
    ? (Array.isArray(rawEmpSquads) && rawEmpSquads.length > 0
        ? rawEmpSquads
        : rawSessionFilters?.squads ||
          rawSessionFilters?.data?.squads ||
          (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
          (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
    : rawCoachSquads;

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
}
