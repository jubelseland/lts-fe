import { getLocalizedText } from "@/lib/api/home/home.catalog";

type SessionRecord = Record<string, unknown>;

export function isSessionIdentifier(value: unknown): boolean {
  if (typeof value !== "string") return false;

  const normalized = value.trim();
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized) ||
    /^[0-9a-f]{32}$/i.test(normalized) ||
    /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(normalized)
  );
}

export function unwrapStudentSessions(response: unknown): SessionRecord[] {
  if (Array.isArray(response)) return response.filter(isRecord);
  if (!isRecord(response)) return [];

  const candidates = [
    response.data,
    response.sessions,
    response.schedules,
    response.items,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate.filter(isRecord);
    if (isRecord(candidate)) {
      const nested = unwrapStudentSessions(candidate);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

export function resolveStudentSessionCoach(
  session: SessionRecord,
  coachNamesById?: ReadonlyMap<string, string>,
): string {
  const visited = new Set<object>();

  const readName = (value: unknown): string | null => {
    if (typeof value === "string") {
      const name = value.trim();
      return name && !isSessionIdentifier(name) ? name : null;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        const name = readName(item);
        if (name) return name;
      }
      return null;
    }

    if (!isRecord(value)) return null;
    if (visited.has(value)) return null;
    visited.add(value);

    const directName =
      value.full_name ||
      value.name ||
      value.coach_name ||
      value.nama ||
      value.display_name ||
      value.nama_lengkap;

    if (typeof directName === "string") {
      const name = directName.trim();
      if (name && !isSessionIdentifier(name)) return name;
    }

    const relatedPeople = [
      value.user,
      value.profile,
      value.coach_profile,
      value.user_profile,
      value.employee,
      value.staff,
      value.coach,
      value.account,
      value.identity,
      value.person,
      value.data,
    ];

    for (const relatedPerson of relatedPeople) {
      const name = readName(relatedPerson);
      if (name) return name;
    }

    return null;
  };

  const candidates = [
    session.coach,
    session.coach_profile,
    session.trainer,
    session.instructor,
    session.pelatih,
    nestedRecord(session.squad)?.coach,
    nestedRecord(session.squad)?.head_coach,
    nestedRecord(session.team)?.coach,
    nestedRecord(session.batch)?.coach,
    session.coach_name,
    session.coach_full_name,
    session.trainer_name,
    session.pelatih_name,
    session.nama_pelatih,
  ];

  for (const candidate of candidates) {
    const name = readName(candidate);
    if (name) return name;
  }

  const coachIds = [
    session.coach_profile_id,
    session.coach_id,
    session.employee_id,
    nestedRecord(session.coach_profile)?.id,
    nestedRecord(session.coach)?.id,
    session.squad_id,
    nestedRecord(session.squad)?.id,
    session.team_id,
    nestedRecord(session.team)?.id,
  ];

  for (const coachId of coachIds) {
    if (coachId == null || typeof coachId === "object") continue;
    const mappedName = coachNamesById?.get(String(coachId));
    if (mappedName) return mappedName;
  }

  const teamCoachName = coachNamesById?.get("__default__");
  if (teamCoachName) return teamCoachName;

  return "-";
}

export function createStudentCoachNameMap(team: unknown): Map<string, string> {
  const map = new Map<string, string>();
  if (!isRecord(team)) return map;

  const people = [
    team.coach,
    ...(Array.isArray(team.staff) ? team.staff : []),
    team.coach_name ? { id: team.id, name: team.coach_name } : null,
  ];

  let defaultName: string | null = null;

  for (const person of people) {
    if (!isRecord(person)) continue;

    const name = readTextValue(
      person.name || person.full_name || person.coach_name,
    );
    if (!name) continue;
    if (!defaultName) defaultName = name;

    const ids = [person.id, person.profileId, person.employeeId];
    for (const id of ids) {
      if (id != null && typeof id !== "object") {
        map.set(String(id), name);
      }
    }
  }

  if (defaultName) map.set("__default__", defaultName);

  return map;
}

export function resolveStudentSessionTitle(session: SessionRecord): string {
  const sources = [
    session,
    nestedRecord(session.session),
    nestedRecord(session.training_session),
    nestedRecord(session.training_material),
    nestedRecord(session.material),
    nestedRecord(session.schedule),
  ];

  for (const src of sources) {
    if (!src) continue;
    const focus = readTextValue(
      src.training_focus ??
      src.trainingFocus ??
      src.training_focus_name ??
      src.training_focus_title ??
      src.training_focus_label ??
      src.focus ??
      src.training_focus_description
    );
    if (focus) return focus;
  }

  for (const src of sources) {
    if (!src) continue;
    const raw =
      src.material_title ??
      src.materi ??
      src.materi_latihan ??
      src.topic ??
      src.topic_title ??
      src.title ??
      src.name ??
      src.theme ??
      src.notes ??
      src.catatan ??
      src.description ??
      src.deskripsi;
    const title = readTextValue(raw);
    if (title) return title;
  }

  const squadName = readTextValue(
    nestedRecord(session.squad)?.name || session.squad_name,
  );
  return squadName || "Latihan";
}

export function resolveStudentSessionTime(session: SessionRecord): string {
  if (session.start_time && session.end_time) {
    return `${String(session.start_time).substring(0, 5)} - ${String(session.end_time).substring(0, 5)}`;
  }
  if (session.start_time) return String(session.start_time).substring(0, 5);
  return readTextValue(session.time || session.jam) || "-";
}

export function resolveStudentSessionLocation(session: SessionRecord): string {
  return (
    readTextValue(
      session.location || session.lokasi || session.venue || session.field,
    ) || "-"
  );
}

export function getStudentSessionId(
  session: SessionRecord | null | undefined,
): string | null {
  if (!session) return null;
  const raw = session.id ?? session.session_id ?? session.uuid ?? session.ulid;
  if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return null;
}

export function isStudentSessionAttendanceOpen(session: SessionRecord): boolean {
  const rawStatus = String(
    session.status || session.session_status || session.attendance_status || "",
  )
    .toLowerCase()
    .trim();

  const isCancelled =
    rawStatus === "cancelled" ||
    rawStatus === "canceled" ||
    rawStatus === "batal" ||
    rawStatus === "dibatalkan" ||
    Boolean(
      session.is_cancelled ||
        session.is_canceled ||
        session.cancelled_at ||
        session.canceled_at,
    );
  if (isCancelled) return false;

  const isCompleted =
    rawStatus === "completed" ||
    rawStatus === "selesai" ||
    Boolean(session.attendance_closed_at || session.is_completed);
  if (isCompleted) return false;

  return (
    rawStatus === "opened" ||
    rawStatus === "open" ||
    rawStatus === "in_progress" ||
    rawStatus === "ongoing" ||
    rawStatus === "berlangsung" ||
    rawStatus === "dibuka" ||
    rawStatus === "active" ||
    (Boolean(session.attendance_opened_at) && !session.attendance_closed_at) ||
    Boolean(session.is_opened)
  );
}

function pickClosestSession(
  sessions: SessionRecord[],
  now = new Date(),
): SessionRecord | null {
  if (sessions.length === 0) return null;
  if (sessions.length === 1) return sessions[0];

  const nowMs = now.getTime();
  return [...sessions].sort(
    (left, right) =>
      Math.abs(getStudentSessionTimestamp(left) - nowMs) -
      Math.abs(getStudentSessionTimestamp(right) - nowMs),
  )[0];
}

export function pickStudentCheckInSession(
  sessions: SessionRecord[],
  now = new Date(),
): SessionRecord | null {
  const opened = sessions.filter(isStudentSessionAttendanceOpen);
  return pickClosestSession(opened.length > 0 ? opened : sessions, now);
}

export function getStudentSessionTimestamp(session: SessionRecord): number {
  const dateValue =
    session.session_date ||
    session.date ||
    session.tanggal ||
    session.start_date ||
    session.created_at;
  if (!dateValue) return Number.MAX_SAFE_INTEGER;

  const date = new Date(String(dateValue));
  if (Number.isNaN(date.getTime())) return Number.MAX_SAFE_INTEGER;

  if (session.start_time) {
    const [hours, minutes] = String(session.start_time)
      .split(":")
      .map(Number);
    if (Number.isFinite(hours) && Number.isFinite(minutes)) {
      date.setHours(hours, minutes, 0, 0);
    }
  }

  return date.getTime();
}

function isRecord(value: unknown): value is SessionRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function nestedRecord(value: unknown): SessionRecord | null {
  return isRecord(value) ? value : null;
}

function readTextValue(value: unknown): string | null {
  if (value == null) return null;

  if (typeof value === "string") {
    let text = value.trim();
    if (!text || text === "-" || isSessionIdentifier(text)) return null;

    if (
      (text.startsWith("[") && text.endsWith("]")) ||
      (text.startsWith("{") && text.endsWith("}"))
    ) {
      try {
        const parsed = JSON.parse(text);
        const res = readTextValue(parsed);
        if (res) return res;
      } catch {
        // continue
      }
    }

    if (/<\/?[a-z][\s\S]*>/i.test(text)) {
      text = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      if (!text || text === "-" || isSessionIdentifier(text)) return null;
    }

    return text;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const res = readTextValue(item);
      if (res) return res;
    }
    return null;
  }

  if (isRecord(value)) {
    const nested = readTextValue(
      value.training_focus ||
      value.trainingFocus ||
      value.focus ||
      value.title ||
      value.name ||
      value.topic ||
      value.label ||
      value.text ||
      value.value ||
      value.description
    );
    if (nested) return nested;

    const localized = getLocalizedText(value).trim();
    if (localized && !isSessionIdentifier(localized)) return localized;
  }

  return null;
}
