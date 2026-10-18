import { Users } from "lucide-react";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { TrainingSession } from "./types";

export * from "./types";
export * from "./use-coach-schedule-data";

export function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

export function resolveSessionTime(sch: any): string {
  if (sch.start_time && sch.end_time) {
    return `${String(sch.start_time).substring(0, 5)} - ${String(sch.end_time).substring(0, 5)} WIB`;
  }
  if (sch.start_time) {
    return `${String(sch.start_time).substring(0, 5)} WIB`;
  }
  if (sch.time || sch.jam) {
    return String(sch.time || sch.jam);
  }
  return "-";
}

export function resolveSessionStatus(sch: any): "scheduled" | "opened" | "completed" | "cancelled" {
  const rawStatus = String(sch.status || "").toLowerCase().trim();
  const isCancelled =
    rawStatus === "cancelled" ||
    rawStatus === "canceled" ||
    rawStatus === "batal" ||
    rawStatus === "dibatalkan" ||
    Boolean(sch.is_cancelled || sch.is_canceled || sch.cancelled_at || sch.canceled_at);

  if (isCancelled) return "cancelled";

  const isCompleted =
    rawStatus === "completed" ||
    rawStatus === "selesai" ||
    Boolean(sch.attendance_closed_at || sch.is_completed);

  if (isCompleted) return "completed";

  const isOpened =
    rawStatus === "opened" ||
    rawStatus === "open" ||
    rawStatus === "in_progress" ||
    rawStatus === "ongoing" ||
    rawStatus === "dibuka" ||
    (Boolean(sch.attendance_opened_at) && !sch.attendance_closed_at) ||
    Boolean(sch.is_opened);

  if (isOpened) return "opened";

  return "scheduled";
}

export function getTeamBadgeDetails(teamName: string) {
  return {
    icon: Users,
    iconBg: "bg-[#C91D2E] text-white",
  };
}

/**
 * Menyelesaikan nama KU dan Tim dari field squad_id (misal: "u12-utama" -> "U 12 (Tim Utama)", objek squad, atau apiSquads)
 */
export function resolveSquadNameFromId(
  squadIdOrData: any,
  squadObj?: any,
  fallbackKu?: string,
  apiSquads?: any[],
  sessionObj?: any,
  ageClassMap?: Map<string, string>
): string {
  // 1. Prioritas Utama: Ambil dari field age_class.name (sesuai spesifikasi backend)
  const extractAgeClassName = (obj: any) => {
    if (!obj || typeof obj !== "object") return "";
    const rawVal =
      obj.age_class?.name ||
      obj.age_class?.title ||
      obj.ageClass?.name ||
      obj.ageClass?.title ||
      obj.age_class_name ||
      obj.ageClassName ||
      (typeof obj.age_class === "string" ? obj.age_class : "");
    return getLocalizedText(rawVal);
  };

  const directAge =
    extractAgeClassName(sessionObj) ||
    extractAgeClassName(squadObj) ||
    extractAgeClassName(squadIdOrData) ||
    extractAgeClassName(sessionObj?.squad) ||
    extractAgeClassName(sessionObj?.batch);

  if (directAge && typeof directAge === "string" && directAge.trim()) {
    return directAge.trim();
  }

  // 2. Cek via ageClassMap jika ada id kelompok usia
  const targetAgeClassId =
    sessionObj?.age_class_id ||
    sessionObj?.ageClassId ||
    squadObj?.age_class_id ||
    squadObj?.ageClassId ||
    (squadIdOrData && typeof squadIdOrData === "object" ? (squadIdOrData.age_class_id || squadIdOrData.ageClassId) : "");

  if (targetAgeClassId && ageClassMap && ageClassMap.has(String(targetAgeClassId))) {
    const mapped = ageClassMap.get(String(targetAgeClassId));
    if (mapped) return mapped;
  }

  // 3. Cocokkan dengan daftar skuad API (apiSquads)
  const rawId = String(
    squadIdOrData?.id ?? squadIdOrData?.squad_id ?? squadIdOrData ?? squadObj?.id ?? squadObj?.squad_id ?? ""
  ).trim();

  if (Array.isArray(apiSquads) && apiSquads.length > 0 && rawId) {
    const apiMatch = apiSquads.find(
      (sq: any) =>
        String(sq.id) === rawId ||
        String(sq.squad_id) === rawId ||
        String(sq.slug || "").toLowerCase() === rawId.toLowerCase() ||
        String(sq.code || "").toLowerCase() === rawId.toLowerCase() ||
        String(sq.name || "").toLowerCase().includes(rawId.toLowerCase())
    );
    if (apiMatch) {
      const matchAge =
        extractAgeClassName(apiMatch) ||
        (apiMatch.age_class_id && ageClassMap ? ageClassMap.get(String(apiMatch.age_class_id)) : "") ||
        getLocalizedText(apiMatch.ku) ||
        getLocalizedText(apiMatch.age_group) ||
        getLocalizedText(apiMatch.age_category) ||
        "";
      if (matchAge && typeof matchAge === "string" && matchAge.trim()) {
        return matchAge.trim();
      }
    }
  }

  // 4. Cek fallback dari properti skuad (ku, age_category, age_group)
  if (squadObj && typeof squadObj === "object") {
    const ku =
      getLocalizedText(squadObj.ku) ||
      getLocalizedText(squadObj.age_category) ||
      getLocalizedText(squadObj.age_group) ||
      "";
    if (ku) return ku;
    const name = getLocalizedText(squadObj.name);
    if (name) return name;
  }

  if (squadIdOrData && typeof squadIdOrData === "object") {
    const ku =
      getLocalizedText(squadIdOrData.ku) ||
      getLocalizedText(squadIdOrData.age_category) ||
      getLocalizedText(squadIdOrData.age_group) ||
      "";
    if (ku) return ku;
    const name = getLocalizedText(squadIdOrData.name);
    if (name) return name;
  }

  if (fallbackKu) {
    return getLocalizedText(fallbackKu);
  }

  return rawId ? `Skuad #${rawId}` : "";
}

export function sessionStatusLabel(status: TrainingSession["status"], t: (key: DictionaryKey) => string) {
  if (status === "cancelled") return t("student_schedule_status_cancelled");
  if (status === "opened") return t("student_schedule_status_opened");
  if (status === "completed") return t("student_schedule_status_completed");
  return t("student_schedule_status_material");
}

/**
 * Menghitung bobot urutan hari dalam seminggu:
 * 1: Senin, 2: Selasa, 3: Rabu, 4: Kamis, 5: Jumat, 6: Sabtu, 7: Minggu
 */
export function getDayOfWeekRank(item: any): number {
  if (!item) return 99;

  // Jika item adalah string nama hari (atau memiliki field dayName / hari)
  const name = String(item.dayName || item.day_name || item.day || item.hari || (typeof item === "string" ? item : "")).toLowerCase().trim();
  if (name.includes("senin") || name === "sen" || name === "mon" || name === "monday") return 1;
  if (name.includes("selasa") || name === "sel" || name === "tue" || name === "tuesday") return 2;
  if (name.includes("rabu") || name === "rab" || name === "wed" || name === "wednesday") return 3;
  if (name.includes("kamis") || name === "kam" || name === "thu" || name === "thursday") return 4;
  if (name.includes("jumat") || name.includes("jum'at") || name === "jum" || name === "fri" || name === "friday") return 5;
  if (name.includes("sabtu") || name === "sab" || name === "sat" || name === "saturday") return 6;
  if (name.includes("minggu") || name === "min" || name === "sun" || name === "sunday") return 7;

  // Jika item memiliki rawDate (Date object)
  if (item.rawDate instanceof Date && !isNaN(item.rawDate.getTime())) {
    const day = item.rawDate.getDay();
    return day === 0 ? 7 : day;
  }

  // Jika item memiliki sessionDate / date / tanggal (format YYYY-MM-DD)
  const dateStr = item.sessionDate || item.date || item.tanggal || (typeof item === "string" ? item : "");
  if (typeof dateStr === "string" && dateStr.includes("-")) {
    const parts = dateStr.slice(0, 10).split("-").map(Number);
    if (parts.length === 3) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(d.getTime())) {
        const day = d.getDay();
        return day === 0 ? 7 : day;
      }
    }
  }

  return 99;
}

/**
 * Mengurutkan daftar sesi latihan dari hari Senin ke hari Sabtu (lalu Minggu):
 * 1. Urutkan berdasarkan tanggal (sessionDate) jika dalam rentang mingguan/kalender yang sama
 * 2. Urutkan berdasarkan bobot hari (Senin -> Selasa -> Rabu -> Kamis -> Jumat -> Sabtu -> Minggu)
 * 3. Urutkan berdasarkan waktu mulai (time / start_time)
 */
export function sortSessionsMondayToSaturday<T extends any>(sessions: T[]): T[] {
  if (!Array.isArray(sessions) || sessions.length <= 1) return sessions;

  return [...sessions].sort((a: any, b: any) => {
    // 1. Urutkan berdasarkan tanggal ISO jika keduanya memiliki sessionDate yang valid
    const dateA = String(a.sessionDate || a.date || a.tanggal || "").slice(0, 10);
    const dateB = String(b.sessionDate || b.date || b.tanggal || "").slice(0, 10);
    if (dateA && dateB && dateA !== dateB) {
      return dateA.localeCompare(dateB);
    }

    // 2. Urutkan berdasarkan bobot hari: Senin (1) s/d Sabtu (6), Minggu (7)
    const rankA = getDayOfWeekRank(a);
    const rankB = getDayOfWeekRank(b);
    if (rankA !== rankB) {
      return rankA - rankB;
    }

    // 3. Urutkan berdasarkan jam mulai (misal: "08:00" sebelum "16:00")
    const timeA = String(a.start_time || a.startTime || a.time || a.jam || "");
    const timeB = String(b.start_time || b.startTime || b.time || b.jam || "");
    if (timeA && timeB && timeA !== timeB) {
      return timeA.localeCompare(timeB);
    }

    return 0;
  });
}

