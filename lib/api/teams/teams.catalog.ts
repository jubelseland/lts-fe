import { resolveMediaUrl } from "@/lib/api/achievements/achievements.catalog";
import {
  getSquadStudentKey,
  getSquadStudentPhoto,
} from "@/lib/api/squads/squads.catalog";
import type { SquadStudent } from "@/lib/api/squads/squads.schemas";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import {
  studentTeamApiSchema,
  studentTeamSchema,
  type CoachAssignment,
  type StudentTeam,
  type StudentTeamApi,
  type TeamCoach,
  type TeamPlayer,
  type TeamStaff,
} from "./teams.schemas";

export type TeamCurrentUser = {
  id?: string | null;
  name?: string | null;
  studentId?: string | null;
};

const ROLE_PRIORITY: Record<string, number> = {
  head: 0,
  assistant: 1,
  gk: 2,
  goalkeeper: 2,
  fitness: 3,
  analyst: 4,
  official: 5,
};

function namesMatch(left?: string | null, right?: string | null) {
  const a = left?.trim().toLowerCase();
  const b = right?.trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  return a.startsWith(`${b} `) || b.startsWith(`${a} `);
}

function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isUuidLike(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim(),
  );
}

function readableLabel(value?: string | null) {
  const trimmed = value?.trim();
  if (!trimmed || isUuidLike(trimmed)) return null;
  return trimmed;
}

export function isAssignmentActive(
  assignment: CoachAssignment,
  day = todayIsoDate(),
) {
  const start = assignment.starts_at?.trim();
  const end = assignment.ends_at?.trim();
  if (!start && !end) return true;
  if (start && start > day) return false;
  if (end && end < day) return false;
  return true;
}

function staffKey(assignment: CoachAssignment, name: string) {
  return (
    assignment.coach_profile_id ||
    assignment.coach_profile?.id ||
    assignment.coach_profile?.employee?.id ||
    name.toLowerCase()
  );
}

function staffFromAssignment(assignment: CoachAssignment): TeamStaff | null {
  const profile = assignment.coach_profile;
  const profileData = profile as (typeof profile & Record<string, any>) | null | undefined;
  const employee = profileData?.employee as Record<string, any> | null | undefined;
  const employeeUser = employee?.user as Record<string, any> | null | undefined;
  const rawName =
    profileData?.full_name ||
    profileData?.name ||
    profileData?.coach_name ||
    profileData?.nama_lengkap ||
    employee?.full_name ||
    employee?.name ||
    employee?.coach_name ||
    employeeUser?.full_name ||
    employeeUser?.name;
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) return null;

  return {
    id: staffKey(assignment, name),
    profileId: assignment.coach_profile_id || profile?.id,
    employeeId: profile?.employee?.id,
    name,
    role: assignment.assignment_type?.trim() || "Pelatih",
    roleCode: assignment.assignment_type_code?.trim() || null,
    photoUrl: resolveMediaUrl(
      profile?.photo_path ?? profile?.employee?.photo_path,
    ),
    licenseNumber: profile?.license_number?.trim() || null,
    startsAt: assignment.starts_at ?? null,
    endsAt: assignment.ends_at ?? null,
    isActive: isAssignmentActive(assignment),
  };
}

function preferAssignment(current: CoachAssignment, next: CoachAssignment) {
  const currentActive = isAssignmentActive(current);
  const nextActive = isAssignmentActive(next);
  if (currentActive !== nextActive) return nextActive ? next : current;
  return (next.starts_at || "") > (current.starts_at || "") ? next : current;
}

export function getTeamStaffFromAssignments(
  assignments: CoachAssignment[],
): TeamStaff[] {
  const unique = new Map<string, CoachAssignment>();

  for (const assignment of assignments) {
    const staff = staffFromAssignment(assignment);
    if (!staff) continue;

    const existing = unique.get(staff.id);
    unique.set(
      staff.id,
      existing ? preferAssignment(existing, assignment) : assignment,
    );
  }

  return [...unique.values()]
    .map(staffFromAssignment)
    .filter((item): item is TeamStaff => item != null)
    .sort((left, right) => {
      const leftRank = ROLE_PRIORITY[left.roleCode || ""] ?? 8;
      const rightRank = ROLE_PRIORITY[right.roleCode || ""] ?? 8;
      if (leftRank !== rightRank) return leftRank - rightRank;
      return left.name.localeCompare(right.name, "id");
    });
}

function coachFromStaff(staff: TeamStaff): TeamCoach {
  return {
    id: staff.profileId || staff.employeeId || staff.id,
    name: staff.name,
    role: staff.role,
    photo_url: staff.photoUrl,
  };
}

function pickCoachFromAssignments(
  assignments: CoachAssignment[],
): TeamCoach | null {
  const staff = getTeamStaffFromAssignments(assignments);
  if (!staff.length) return null;

  const preferred =
    staff.find((item) => item.isActive && item.roleCode === "head") ||
    staff.find((item) => item.roleCode === "head") ||
    staff.find((item) => item.isActive) ||
    staff[0];

  return preferred ? coachFromStaff(preferred) : null;
}

function ageClassFromAssignments(assignments: CoachAssignment[]) {
  for (const assignment of assignments) {
    for (const team of assignment.coach_profile?.teams ?? []) {
      const nested = team.age_class;
      const label = readableLabel(nested?.name) || readableLabel(nested?.code);
      if (label) return formatAgeClassLabel(label);
    }
  }
  return null;
}

function getAgeClassLabel(raw: StudentTeamApi) {
  const nested = raw.age_class;
  if (typeof nested === "string") {
    const label = readableLabel(nested);
    if (label) return formatAgeClassLabel(label);
  }
  if (nested && typeof nested === "object") {
    const label = readableLabel(nested.name) || readableLabel(nested.code);
    if (label) return formatAgeClassLabel(label);
  }
  return ageClassFromAssignments(raw.coach_assignments ?? []);
}

export function formatAgeClassLabel(raw?: string | null) {
  const value = readableLabel(raw);
  if (!value) return null;

  const match = value.match(/^(?:ku|u)[\s-]?(\d{1,2})$/i);
  if (match) return `U-${match[1]}`;
  return value;
}

export function getAgeClassKit(ageClass?: string | null) {
  const label = formatAgeClassLabel(ageClass);
  if (!label) return null;

  const match = label.match(/^U-(\d{1,2})$/i);
  if (!match)
    return {
      label,
      prefix: null as string | null,
      number: null as string | null,
    };
  return { label, prefix: "U", number: match[1] };
}

export function isBlankTeamData(value: unknown): boolean {
  if (value == null) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value !== "object") return true;

  const team = value as Record<string, unknown>;
  const id = team.id == null ? "" : String(team.id).trim();
  const name = typeof team.name === "string" ? team.name.trim() : "";
  return !id && !name;
}

export function unwrapTeamPayload(raw: unknown): unknown {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const record = raw as Record<string, unknown>;
  return "data" in record ? record.data : raw;
}

export function pickTeamCoach(raw: StudentTeamApi): TeamCoach | null {
  if (raw.coach?.name?.trim()) return raw.coach;
  const fromAssignments = pickCoachFromAssignments(raw.coach_assignments ?? []);
  if (fromAssignments) return fromAssignments;
  const fallback = raw.coach_name?.trim();
  return fallback ? { id: undefined, name: fallback } : null;
}

export function normalizeStudentTeam(raw: unknown): StudentTeam | null {
  if (isBlankTeamData(raw)) return null;
  const parsed = studentTeamApiSchema.safeParse(raw);
  if (!parsed.success) return null;
  const staff = getTeamStaffFromAssignments(parsed.data.coach_assignments ?? []);
  const coach =
    pickTeamCoach(parsed.data) ?? (staff[0] ? coachFromStaff(staff[0]) : null);

  return studentTeamSchema.parse({
    id: parsed.data.id,
    name: parsed.data.name,
    age_class: getAgeClassLabel(parsed.data),
    description: parsed.data.description,
    is_active: parsed.data.is_active,
    coach,
    coach_name: coach?.name ?? parsed.data.coach_name,
    staff,
    players: parsed.data.players ?? [],
  });
}

export function toTeamPlayerFromSquad(
  student: SquadStudent,
  index: number,
): TeamPlayer {
  return {
    id: getSquadStudentKey(student, index),
    student_id: student.id,
    name: student.name,
    photo_url: getSquadStudentPhoto(student),
    position: null,
    number: null,
    is_captain: false,
    is_me: false,
  };
}

export function getTeamCoachName(team: StudentTeam) {
  return team.coach?.name || team.coach_name || null;
}

export function getTeamCoachRole(team: StudentTeam) {
  return team.coach?.role || null;
}

export function getTeamStaff(team: StudentTeam) {
  if (team.staff.length) return team.staff;
  const coach = team.coach;
  if (!coach?.name) return [];
  return [
    {
      id: coach.id || coach.name,
      profileId: coach.id,
      name: coach.name,
      role: coach.role || "Pelatih",
      photoUrl: coach.photo_url,
      isActive: true,
    } satisfies TeamStaff,
  ];
}

export function getTeamStaffById(team: StudentTeam, staffId?: string | null) {
  if (!staffId) return null;
  return getTeamStaff(team).find((item) => item.id === staffId) ?? null;
}

function parseIsoDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAssignmentPeriod(
  startsAt?: string | null,
  endsAt?: string | null,
  language: LanguageCode = "id",
) {
  const locale = language === "id" ? "id-ID" : "en-US";
  const start = parseIsoDate(startsAt);
  const end = parseIsoDate(endsAt);
  if (!start && !end) return null;

  const formatDay = (date: Date) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);

  if (start && end) {
    if (startsAt === endsAt) return formatDay(start);
    const sameMonth =
      start.getMonth() === end.getMonth() &&
      start.getFullYear() === end.getFullYear();
    if (sameMonth) {
      const day = new Intl.DateTimeFormat(locale, { day: "numeric" }).format(
        start,
      );
      return `${day}–${formatDay(end)}`;
    }
    return `${formatDay(start)} – ${formatDay(end)}`;
  }

  return formatDay((start || end)!);
}

export function isCurrentTeamPlayer(
  player: TeamPlayer,
  current?: TeamCurrentUser | null,
) {
  if (player.is_me) return true;
  if (!current) return false;

  const ids = [current.id, current.studentId].filter(Boolean).map(String);
  if (
    ids.includes(player.id) ||
    (player.student_id && ids.includes(player.student_id))
  ) {
    return true;
  }

  return namesMatch(player.name, current.name);
}

export function sortRosterWithCurrentFirst(
  players: TeamPlayer[],
  current?: TeamCurrentUser | null,
) {
  return [...players].sort((a, b) => {
    const aMe = isCurrentTeamPlayer(a, current);
    const bMe = isCurrentTeamPlayer(b, current);
    if (aMe === bMe) return 0;
    return aMe ? -1 : 1;
  });
}
