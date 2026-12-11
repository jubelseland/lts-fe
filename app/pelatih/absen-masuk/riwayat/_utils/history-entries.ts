/* eslint-disable @typescript-eslint/no-explicit-any */

export interface AttendanceHistoryEntry {
  id: string;
  date: string;
  dateLabel: string;
  title: string;
  status: "present" | "late" | "absent" | "unknown";
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInDistance: number | null;
  checkOutDistance: number | null;
  notes: string | null;
}

export interface AttendanceHistoryGroup {
  key: string;
  label: string;
  entries: AttendanceHistoryEntry[];
}

const ISO_DATE = /(\d{4})-(\d{2})-(\d{2})/;
const WALL_TIME = /T(\d{2}):(\d{2})/;
const HAS_OFFSET = /(?:[+-]\d{2}:?\d{2})$/;

function pickString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function pickNumber(...values: unknown[]): number | null {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function unwrapList(raw: unknown): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  const data = raw as Record<string, any>;
  for (const candidate of [
    data.data,
    data.items,
    data.attendances,
    data.data?.data,
    data.data?.items,
    data.data?.attendances,
  ]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

/**
 * Backend sudah mengirim waktu dalam zona akademi (ISO dengan offset),
 * jadi jam dibaca langsung dari string agar tidak bergeser oleh zona perangkat.
 */
export function formatEntryTime(value: string | null): string | null {
  if (!value) return null;
  if (HAS_OFFSET.test(value)) {
    const wall = value.match(WALL_TIME);
    if (wall) return `${wall[1]}:${wall[2]}`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const wall = value.match(/(\d{2}):(\d{2})/);
    return wall ? `${wall[1]}:${wall[2]}` : null;
  }
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false })
    .replace(".", ":");
}

function toStatus(value: unknown): AttendanceHistoryEntry["status"] {
  const status = String(
    (value as any)?.value ?? (value as any)?.name ?? value ?? "",
  ).toLowerCase();
  if (["present", "hadir", "checked_in", "completed", "attended"].includes(status)) return "present";
  if (["late", "telat", "terlambat"].includes(status)) return "late";
  if (["absent", "alpa", "alpha"].includes(status)) return "absent";
  return "unknown";
}

function resolveDate(item: any): string | null {
  const session = item.training_session ?? item.session ?? item.schedule;
  const candidates = [
    item.attendance_date,
    item.date,
    session?.session_date,
    session?.date,
    item.check_in_at,
    item.checked_in_at,
    item.created_at,
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const match = candidate.match(ISO_DATE);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return null;
}

function formatDateLabel(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMonthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}

export function buildHistoryEntries(raw: unknown): AttendanceHistoryEntry[] {
  const entries: AttendanceHistoryEntry[] = [];

  unwrapList(raw).forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const date = resolveDate(item);
    if (!date) return;

    const session = item.training_session ?? item.session ?? item.schedule ?? {};
    const checkInAt = pickString(item.check_in_at, item.checked_in_at, item.coach_checked_in_at);
    const checkOutAt = pickString(item.check_out_at, item.checked_out_at, item.coach_checked_out_at);

    entries.push({
      id: String(item.id ?? `${date}-${index}`),
      date,
      dateLabel: formatDateLabel(date),
      title:
        pickString(session.title, session.name, session.topic, item.session_title) ??
        "Sesi Latihan",
      status: toStatus(item.status ?? item.attendance_status),
      checkInAt,
      checkOutAt,
      checkInDistance: pickNumber(item.check_in_distance_meters),
      checkOutDistance: pickNumber(item.check_out_distance_meters),
      notes: pickString(item.notes),
    });
  });

  return entries.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.checkInAt ?? "").localeCompare(a.checkInAt ?? "");
  });
}

export function groupEntriesByMonth(entries: AttendanceHistoryEntry[]): AttendanceHistoryGroup[] {
  const groups = new Map<string, AttendanceHistoryGroup>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 7);
    const group = groups.get(key) ?? { key, label: formatMonthLabel(key), entries: [] };
    group.entries.push(entry);
    groups.set(key, group);
  }
  return Array.from(groups.values());
}
