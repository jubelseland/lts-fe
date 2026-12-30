/* eslint-disable @typescript-eslint/no-explicit-any */
import { Trophy, Flame, ShieldCheck } from "lucide-react";
import { formatKelompokUsia } from "./use-coach";
import type { AttendanceStatus, Student } from "./coach-attendance.types";

export const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const shiftDate = (dateStr: string, days: number): string => {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2] + days);
  return toDateStr(d);
};

export function isoToDate(iso: string): Date | undefined {
  if (!iso) return undefined;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

export function dateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function extractSessionDate(s: any): string | null {
  if (!s || typeof s !== "object") return null;
  const raw = s.session_date || s.date || s.training_date || s.start_at || s.scheduled_at || s.schedule_date || s.day_date;
  if (!raw) return null;
  const match = String(raw).trim().match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

export function extractRowStatus(item: any): unknown {
  if (!item) return null;
  if (typeof item === "string") return item;
  if (typeof item !== "object") return null;

  return (
    item.status?.value ??
    item.status?.name ??
    item.status?.status ??
    (typeof item.status === "string" ? item.status : null) ??
    item.attendance_status?.value ??
    item.attendance_status?.name ??
    item.attendance_status?.status ??
    (typeof item.attendance_status === "string" ? item.attendance_status : null) ??
    item.attendance?.status ??
    (typeof item.attendance === "string" ? item.attendance : null) ??
    item.presence ??
    item.presence_status ??
    item.pivot?.status ??
    item.pivot?.attendance_status ??
    item.pivot?.presence ??
    item.student?.pivot?.status ??
    item.student?.attendance?.status ??
    item.is_present ??
    item.is_attended ??
    item.attended ??
    item.present
  );
}

export function extractStudentId(item: any): string | null {
  if (!item) return null;
  if (typeof item !== "object") return String(item);
  const nested = item.student || item.player || item.user || item.student_profile;
  const id =
    item.student_id ??
    item.studentId ??
    item.student_profile_id ??
    item.user_id ??
    item.member_id ??
    item.pivot?.student_id ??
    nested?.id ??
    nested?.student_id ??
    nested?.user_id ??
    item.id;
  return id ? String(id) : null;
}

export function mapAttendanceStatus(val: unknown): AttendanceStatus {
  const s = String(val ?? "").toLowerCase().replace(/[-\s]/g, "_");
  // Backend menyimpan check-in selfie yang lewat toleransi sebagai "terlambat";
  // UI pelatih hanya punya 4 status, jadi dihitung Hadir.
  if (["hadir", "present", "attendance", "attended", "h", "1", "true", "masuk", "terlambat", "late"].includes(s)) return "Hadir";
  if (["sakit", "sick", "ill", "s"].includes(s)) return "Sakit";
  if (["izin", "permit", "excused", "i"].includes(s)) return "Izin";
  if (["alpa", "alpha", "absent", "tidak_hadir", "not_present", "a", "0", "false"].includes(s)) return "Alpa";
  return null;
}

export function toApiAttendanceStatus(status: AttendanceStatus): string | null {
  const map: Record<string, string> = { Hadir: "present", Sakit: "sick", Izin: "permit", Alpa: "absent" };
  return status ? map[status] || null : null;
}

export function getAttendanceRows(payload: unknown, depth = 0): Record<string, any>[] {
  if (!payload || typeof payload !== "object" || depth > 2) return [];
  if (Array.isArray(payload)) return payload;
  const data = payload as Record<string, any>;
  for (const k of [
    "data", "attendance", "attendances", "session_attendances", "student_attendances",
    "records", "items", "students", "players", "members", "details", "squad_students", "roster", "student_list",
    "session", "squad", "team", "class", "result", "payload"
  ]) {
    if (Array.isArray(data[k])) return data[k];
    if (data[k] && typeof data[k] === "object" && !Array.isArray(data[k])) {
      const nested = getAttendanceRows(data[k], depth + 1);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

export function getAttendanceRecordMap(payload: unknown): Record<string, AttendanceStatus> {
  const map: Record<string, AttendanceStatus> = {};
  for (const item of getAttendanceRows(payload)) {
    if (!item) continue;
    const sid = extractStudentId(item);
    const rawStatus = extractRowStatus(item);
    const st = mapAttendanceStatus(rawStatus);
    if (sid && st) {
      map[sid] = st;
    }
  }
  return map;
}

export function getApiStudents(payload: unknown): Student[] {
  const map = new Map<string, Student>();
  for (const row of getAttendanceRows(payload)) {
    if (!row) continue;
    const nested = [row.student, row.player, row.user, row.student_profile].find((v) => v && typeof v === "object");
    const id = extractStudentId(row);
    const name =
      row.student_name ??
      row.studentName ??
      row.name ??
      row.full_name ??
      nested?.name ??
      nested?.full_name ??
      nested?.student_name;
    if (!id || !name) continue;

    map.set(String(id), {
      id: String(id),
      name: String(name),
      nisn: String(row.nisn ?? nested?.nisn ?? nested?.student_number ?? nested?.code ?? "-"),
      position: row.position ? String(row.position) : nested?.position ? String(nested.position) : undefined,
      jerseyNumber: row.jersey_number ? Number(row.jersey_number) : nested?.jersey_number ? Number(nested.jersey_number) : undefined,
    });
  }
  return Array.from(map.values());
}

export const getStorageKey = (date: string, squadId: string, sessId?: string | null) =>
  `coach_att_${date}_${squadId || "default"}_${sessId || "nosess"}`;

export const loadSavedAttendance = (date: string, squadId: string, sessId?: string | null): Record<string, AttendanceStatus> => {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(getStorageKey(date, squadId, sessId));
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
};

export const saveAttendanceToStorage = (
  date: string,
  squadId: string,
  sessId: string | null | undefined,
  data: Record<string, AttendanceStatus>
) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(date, squadId, sessId), JSON.stringify(data));
  } catch {}
};

export function resolveSquadInfo(source: any, squadsList?: any[], profile?: any, ageClassMap?: Map<string, string>) {
  if (!source || typeof source !== "object") {
    return {
      ku: "-",
      teamName: "",
      shortName: "-",
      name: "-",
    };
  }

  const pool = [
    ...(Array.isArray(squadsList) ? squadsList : []),
    ...(Array.isArray(profile?.teams) ? profile.teams : []),
    ...(Array.isArray(profile?.squads) ? profile.squads : []),
  ];

  let matchedSquad: any = null;
  const targetSquadId = source.squad_id || source.squad?.id || source.id;
  const targetAgeClassId = String(
    source.age_class_id ||
    source.ageClassId ||
    source.squad?.age_class_id ||
    source.squad?.ageClassId ||
    ""
  ).trim();

  if (pool.length > 0) {
    if (targetSquadId) {
      matchedSquad = pool.find(
        (sq: any) => String(sq.id) === String(targetSquadId) || String(sq.squad_id) === String(targetSquadId)
      );
    }
    if (!matchedSquad && targetAgeClassId) {
      matchedSquad = pool.find(
        (sq: any) =>
          String(sq.age_class_id || sq.ageClassId) === targetAgeClassId ||
          String(sq.age_class?.id) === targetAgeClassId ||
          String(sq.id) === targetAgeClassId
      );
    }
  }

  const sq = source.squad || source.team || source.class || matchedSquad || source;
  const sqAgeClassId = String(sq?.age_class_id || sq?.ageClassId || targetAgeClassId || "").trim();

  // 1. Resolve Age Group / KU directly from ageClassMap, API object or matched API squad
  let rawKu =
    (targetAgeClassId && ageClassMap?.get(targetAgeClassId)) ||
    (sqAgeClassId && ageClassMap?.get(sqAgeClassId)) ||
    source.age_class_name ||
    source.age_group ||
    source.age_category ||
    source.kelompok_usia ||
    source.ku ||
    sq?.age_class_name ||
    sq?.age_group ||
    sq?.age_category ||
    sq?.kelompok_usia ||
    sq?.ku ||
    matchedSquad?.age_class_name ||
    matchedSquad?.age_group ||
    matchedSquad?.kelompok_usia ||
    matchedSquad?.ku ||
    (typeof source.age_class === "object" ? source.age_class?.name || source.age_class?.title || source.age_class?.code : (typeof source.age_class === "string" && !source.age_class.includes("-") && source.age_class.length < 15 ? source.age_class : null)) ||
    (typeof sq?.age_class === "object" ? sq.age_class?.name || sq.age_class?.title || sq?.age_class?.code : (typeof sq?.age_class === "string" && !sq.age_class.includes("-") && sq.age_class.length < 15 ? sq.age_class : null)) ||
    (typeof matchedSquad?.age_class === "object" ? matchedSquad.age_class?.name || matchedSquad.age_class?.title || matchedSquad?.age_class?.code : null) ||
    (typeof source.ageClass === "object" ? source.ageClass?.name || source.ageClass?.title : null) ||
    (typeof sq?.ageClass === "object" ? sq.ageClass?.name || sq.ageClass?.title : null) ||
    profile?.kelompok_usia ||
    profile?.age_groups ||
    profile?.age_category ||
    profile?.kelas;

  let ku = "";
  if (rawKu && typeof rawKu === "string" && rawKu.trim()) {
    ku = formatKelompokUsia(rawKu.trim());
  }

  // 2. Resolve Team Name directly from API object or matched API squad
  let rawTeam =
    source.team_name ||
    source.team ||
    sq?.team_name ||
    sq?.team ||
    matchedSquad?.team_name ||
    matchedSquad?.team;

  if (typeof rawTeam === "object" && rawTeam !== null) {
    rawTeam = rawTeam.name || rawTeam.title;
  }

  let teamName = typeof rawTeam === "string" && rawTeam.trim() && rawTeam.trim() !== "-" ? rawTeam.trim() : "";

  // 3. Resolve Full Name directly from API object or matched API squad
  const rawName = sq?.name || sq?.title || source.name || source.title || matchedSquad?.name;
  const name = (typeof rawName === "string" && rawName.trim()) ? rawName.trim() : (teamName || "-");
  const shortName = name;

  return {
    ku: ku || "-",
    teamName: teamName || "",
    shortName,
    name,
  };
}

export function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

export function isSessionMatchingSquad(s: any, selSquad: any, selectedSquadId?: string | null): boolean {
  if (!s || typeof s !== "object") return false;
  if (!selectedSquadId && !selSquad?.id) return false;

  const targetSquadId = String(selectedSquadId || selSquad?.id || selSquad?.squad_id || "").trim();

  // 1. Ekstrak squad_id dari objek sesi
  const sSquadId = String(
    s?.squad_id ?? s?.squad?.id ?? s?.squadId ?? s?.batch_id ?? s?.batch?.id ?? s?.team_id ?? s?.team?.id ?? s?.class_id ?? s?.class?.id ?? ""
  ).trim();

  const targetIds = new Set<string>();
  if (selectedSquadId) targetIds.add(String(selectedSquadId).trim().toLowerCase());
  if (selSquad?.id) targetIds.add(String(selSquad.id).trim().toLowerCase());
  if (selSquad?.squad_id) targetIds.add(String(selSquad.squad_id).trim().toLowerCase());
  if (selSquad?.team_id) targetIds.add(String(selSquad.team_id).trim().toLowerCase());

  // Jika kedua sisi memiliki ID skuad nyata dan cocok
  if (sSquadId && targetIds.has(sSquadId.toLowerCase())) {
    return true;
  }

  // Jika kedua ID adalah ID database valid (UUID atau angka > 0) dan keduanya berbeda
  const isRealTargetId = isUuid(targetSquadId) || (!isNaN(Number(targetSquadId)) && Number(targetSquadId) > 0);
  const isRealSessionSquadId = isUuid(sSquadId) || (!isNaN(Number(sSquadId)) && Number(sSquadId) > 0);

  if (isRealTargetId && isRealSessionSquadId && sSquadId.toLowerCase() !== targetSquadId.toLowerCase()) {
    return false;
  }

  // 2. Jika salah satu pihak menggunakan format relasi nama/KU atau ID placeholder
  if (selSquad) {
    // A. Cek Kelompok Usia (KU / Age Class)
    const sAgeId = String(
      s?.age_class_id ?? s?.ageClassId ?? s?.squad?.age_class_id ?? s?.squad?.age_class?.id ?? s?.batch?.age_class_id ?? s?.age_group_id ?? ""
    ).trim();
    const targetAgeId = String(selSquad.ageClassId || selSquad.age_class_id || "").trim();

    const sKu = String(
      s?.age_class?.name || s?.age_class?.code || s?.age_class_name || s?.squad?.age_class_name || s?.squad?.age_class?.name || s?.batch?.age_class?.name || s?.age_group || s?.ku || ""
    ).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
    const targetKu = String(selSquad.ku || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

    const matchAgeId = Boolean(sAgeId && targetAgeId && sAgeId.toLowerCase() === targetAgeId.toLowerCase());
    const matchKuText = Boolean(sKu && targetKu && (sKu === targetKu || sKu.includes(targetKu) || targetKu.includes(sKu)));
    const mismatchKu = Boolean(sKu && targetKu && sKu !== "-" && targetKu !== "-" && sKu !== targetKu && !sKu.includes(targetKu) && !targetKu.includes(sKu));

    if (mismatchKu) {
      return false;
    }

    // B. Cek Nama Tim / Skuad
    const sName = String(
      s?.squad?.name || s?.squad?.short_name || s?.squad_name || s?.batch?.name || s?.team_name || s?.team?.name || s?.name || s?.title || ""
    ).trim().toLowerCase();

    const targetNames = [
      String(selSquad.name || "").trim().toLowerCase(),
      String(selSquad.teamName || "").trim().toLowerCase(),
      String(selSquad.shortName || "").trim().toLowerCase(),
    ].filter(Boolean);

    // Jika ada nama tim di sesi, cek kecocokan nama tim
    if (sName && targetNames.length > 0) {
      const matchName = targetNames.some((tName) =>
        tName && (sName === tName || sName.includes(tName) || tName.includes(sName))
      );
      if (matchName) return true;
    }

    // Jika KU cocok atau tidak ada pertentangan nama
    if (matchAgeId || matchKuText || (!sKu && !sName)) {
      return true;
    }
  }

  return false;
}

export function getTeamBadgeDetails(teamName = "") {
  const lower = teamName.toLowerCase();
  if (lower.includes("utama")) {
    return { icon: Trophy, label: "Tim Utama", tag: "Skuad Inti", accentBg: "bg-blue-50 text-blue-700 border-blue-200", iconBg: "bg-gradient-to-br from-blue-600 to-indigo-700 text-white" };
  }
  if (lower.includes("train")) {
    return { icon: Flame, label: "Training", tag: "Pengembangan", accentBg: "bg-amber-50 text-amber-800 border-amber-200", iconBg: "bg-gradient-to-br from-amber-500 to-orange-600 text-white" };
  }
  return { icon: ShieldCheck, label: "Goal Keeper", tag: "Khusus Kiper", accentBg: "bg-purple-50 text-purple-700 border-purple-200", iconBg: "bg-gradient-to-br from-purple-600 to-violet-700 text-white" };
}

export function checkSessionClosed(
  sessionDetail: any,
  sessionAttendance: any,
  matchingSession: any,
  requestedSessionDetail: any,
  selectedDate: string,
  todayIso: string
): boolean {
  if (selectedDate && selectedDate < todayIso) {
    return true;
  }

  const closedStatuses = ["closed", "finished", "completed", "ended", "selesai", "tutup", "ditutup"];

  const checkStatus = (obj: any, depth = 0): boolean => {
    if (!obj || typeof obj !== "object" || depth > 2) return false;

    const st = String(
      obj.status?.name || obj.status?.value || obj.status ||
      obj.session_status || obj.attendance_status || obj.presence_status ||
      obj.coach_attendance_status || obj.state || ""
    ).toLowerCase().trim();

    // Jika sesi secara eksplisit dibuka atau sedang berlangsung, maka sesi masih aktif (TIDAK closed)
    if (["opened", "open", "in_progress", "ongoing", "dibuka", "berlangsung"].includes(st)) {
      return false;
    }
    if (
      obj.attendance_opened_at ||
      obj.attendance_started_at ||
      obj.is_attendance_open ||
      obj.is_open ||
      obj.is_opened ||
      obj.is_attendance_opened
    ) {
      return false;
    }

    if (closedStatuses.includes(st)) return true;

    if (
      obj.is_completed || obj.is_closed || obj.is_finished || obj.is_ended ||
      obj.is_expired || obj.isExpired || obj.is_past || obj.is_attendance_closed ||
      obj.attendance_is_closed || obj.attendance_closed_at || obj.closed_at ||
      obj.ended_at || obj.checked_out_at || obj.checkout_at ||
      obj.coach_checked_out_at
    ) {
      return true;
    }

    if (depth === 0) {
      for (const nested of [obj.coach_attendance, obj.attendance, obj.coach_session, obj.session, obj.data]) {
        if (nested && typeof nested === "object" && checkStatus(nested, depth + 1)) return true;
      }
    }

    return false;
  };

  return (
    checkStatus(sessionDetail) ||
    checkStatus(sessionAttendance) ||
    checkStatus(matchingSession) ||
    checkStatus(requestedSessionDetail)
  );
}
