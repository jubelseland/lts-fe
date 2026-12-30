import { getLocalizedText, stripHtml } from "@/lib/api/home/home.catalog";
import {
  isSessionIdentifier,
  resolveStudentSessionCoach,
  resolveStudentSessionLocation,
  resolveStudentSessionTitle,
} from "@/lib/api/students/student-session.utils";
import {
  EMPTY_ATTENDANCE_SUMMARY,
  type AttendanceDateParts,
  type AttendanceRecord,
  type AttendanceStatus,
  type AttendanceSummary,
} from "./types";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);

  if (typeof value === "string") {
    const text = value.trim();
    return text && !isSessionIdentifier(text) ? text : "";
  }

  if (Array.isArray(value)) return asText(value[0]);

  const record = asRecord(value);
  if (!record) return "";

  const nested = asText(
    record.title || record.name || record.topic || record.label,
  );
  if (nested) return nested;

  const localized = getLocalizedText(record).trim();
  return localized && !isSessionIdentifier(localized) ? localized : "";
}

export function normalizeStatus(value?: unknown): AttendanceStatus | null {
  const status = asText(value).toLowerCase();
  if (!status) return null;
  if (
    status === "hadir" ||
    status === "present" ||
    status === "h" ||
    status === "selesai" ||
    // Absen mandiri setelah jam mulai sesi disimpan backend sebagai "terlambat".
    status === "terlambat" ||
    status === "late"
  ) {
    return "hadir";
  }
  if (status === "izin" || status === "permit" || status === "leave" || status === "i") {
    return "izin";
  }
  if (status === "sakit" || status === "sick" || status === "s") return "sakit";
  if (status === "alpa" || status === "alpha" || status === "absent" || status === "a") {
    return "alpa";
  }
  return null;
}

export function parseDateYMD(value?: unknown): AttendanceDateParts | null {
  if (value == null) return null;
  const dateStr = typeof value === "string" ? value : String(value);
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: parseInt(match[1], 10),
      month: parseInt(match[2], 10),
      day: parseInt(match[3], 10),
    };
  }

  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;

  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
  };
}

function cleanNote(value: unknown): string {
  const text = asText(value);
  return text ? stripHtml(text) : "";
}

export function unwrapAttendanceList(response: unknown): UnknownRecord[] {
  if (Array.isArray(response)) return response.filter(asRecord) as UnknownRecord[];

  const root = asRecord(response);
  if (!root) return [];

  const candidates = [
    root.data,
    root.records,
    root.attendances,
    root.items,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate.filter(asRecord) as UnknownRecord[];

    const nested = asRecord(candidate);
    if (!nested) continue;

    const nestedList = unwrapAttendanceList(nested);
    if (nestedList.length > 0) return nestedList;
  }

  return [];
}

function countFromRecord(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = Number(record[key]);
    if (!Number.isNaN(value)) return value;
  }
  return NaN;
}

export function extractSummary(value: unknown): AttendanceSummary | null {
  if (!value) return null;

  if (Array.isArray(value)) {
    const summary = { ...EMPTY_ATTENDANCE_SUMMARY };
    let matched = false;

    value.forEach((entry) => {
      const record = asRecord(entry);
      if (!record) return;

      const status = normalizeStatus(
        record.status || record.status_code || record.name || record.label,
      );
      const count = Number(
        record.count ?? record.total ?? record.value ?? record.jumlah ?? 0,
      );
      if (!status) return;

      summary[status] += count;
      matched = true;
    });

    return matched ? summary : null;
  }

  const root = asRecord(value);
  if (!root) return null;

  const nestedData = asRecord(root.data);
  const target =
    asRecord(nestedData?.summary) ||
    asRecord(nestedData?.statistics) ||
    nestedData ||
    asRecord(root.summary) ||
    asRecord(root.statistics) ||
    root;

  if (!target) return null;

  const hadir = countFromRecord(target, [
    "hadir",
    "total_hadir",
    "hadir_count",
    "present",
    "present_sessions",
    "total_present",
    "completed",
    "selesai",
    "attendance_count",
    "total_attendance",
  ]);
  const izin = countFromRecord(target, [
    "izin",
    "total_izin",
    "izin_count",
    "permit",
    "permission",
    "permission_sessions",
    "excused_sessions",
    "excused",
    "leave",
  ]);
  const sakit = countFromRecord(target, [
    "sakit",
    "total_sakit",
    "sakit_count",
    "sick",
    "sick_sessions",
  ]);
  const alpa = countFromRecord(target, [
    "alpa",
    "total_alpa",
    "alpa_count",
    "alpha",
    "alpha_sessions",
    "absent",
  ]);

  if ([hadir, izin, sakit, alpa].every((count) => Number.isNaN(count))) {
    return null;
  }

  return {
    hadir: Number.isNaN(hadir) ? 0 : hadir,
    izin: Number.isNaN(izin) ? 0 : izin,
    sakit: Number.isNaN(sakit) ? 0 : sakit,
    alpa: Number.isNaN(alpa) ? 0 : alpa,
  };
}

function sessionDateParts(item: UnknownRecord, session: UnknownRecord | null) {
  return parseDateYMD(
    session?.session_date ||
      item.attendance_date ||
      item.date ||
      item.checked_at,
  );
}

function mapAttendanceRecord(item: UnknownRecord): Omit<AttendanceRecord, "date"> {
  const session = asRecord(item.training_session) || asRecord(item.session);
  const status =
    normalizeStatus(item.status_code) ||
    normalizeStatus(item.status) ||
    "hadir";

  const sessionTitle =
    asText(item.session_title) ||
    asText(item.session_name) ||
    (session ? resolveStudentSessionTitle(session) : "") ||
    (session && asText(session.status) ? `Sesi ${asText(session.status)}` : "") ||
    "Latihan Liga Top Skor";

  let time = asText(item.time) || "-";
  if (session?.start_time && session?.end_time) {
    time = `${String(session.start_time).substring(0, 5)} - ${String(session.end_time).substring(0, 5)} WIB`;
  } else if (session?.start_time) {
    time = `${String(session.start_time).substring(0, 5)} WIB`;
  }

  const resolvedCoach = session ? resolveStudentSessionCoach(session) : "";
  const location =
    (session ? resolveStudentSessionLocation(session) : "") ||
    asText(item.location);
  const coachName =
    asText(item.coach_name) ||
    (resolvedCoach && resolvedCoach !== "-" ? resolvedCoach : "") ||
    (location && location !== "-" ? `Lokasi: ${location}` : "Pelatih SSB");

  let note =
    cleanNote(item.notes) ||
    cleanNote(item.note) ||
    cleanNote(session?.notes);
  if (!note && session?.training_focus_description) {
    note = cleanNote(session.training_focus_description);
  }
  if (!note && item.source) {
    note = `Presensi terverifikasi via ${asText(item.source)}`;
  }

  return {
    status,
    sessionTitle,
    coachName,
    time,
    location: location && location !== "-" ? location : undefined,
    note: note || undefined,
  };
}

export function mapAttendanceMonth(
  attendanceResponse: unknown,
  summaryResponse: unknown,
  year: number,
  month: number,
): {
  attendanceRecords: Record<number, AttendanceRecord>;
  summaryStats: AttendanceSummary;
} {
  const list = unwrapAttendanceList(attendanceResponse);
  const records: Record<number, AttendanceRecord> = {};
  const monthlySummary = { ...EMPTY_ATTENDANCE_SUMMARY };

  list.forEach((item) => {
    const session = asRecord(item.training_session) || asRecord(item.session);
    const dateParts = sessionDateParts(item, session);
    if (!dateParts || dateParts.year !== year || dateParts.month !== month) {
      return;
    }

    const record = mapAttendanceRecord(item);
    records[dateParts.day] = {
      date: dateParts.day,
      ...record,
    };
    monthlySummary[record.status] += 1;
  });

  return {
    attendanceRecords: records,
    summaryStats:
      extractSummary(summaryResponse) ||
      extractSummary(attendanceResponse) ||
      monthlySummary,
  };
}
