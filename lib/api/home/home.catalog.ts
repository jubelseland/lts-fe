import { htmlToText } from "@/lib/text/html-to-text";
import type { Announcement, AnnouncementTarget } from "./home.schemas";

export function getLocalizedText(
  value: unknown,
  language: "id" | "en" = "id",
): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";

  const localized = value as Record<string, unknown>;
  const selected = localized[language];
  const fallback = localized[language === "id" ? "en" : "id"];

  return typeof selected === "string" && selected.trim()
    ? selected
    : typeof fallback === "string"
      ? fallback
      : "";
}

export function getAnnouncementTitle(
  announcement: Announcement,
  language: "id" | "en" = "id",
) {
  return getLocalizedText(announcement.title, language) || "Pengumuman Akademi";
}

export function getAnnouncementContent(
  announcement: Announcement,
  language: "id" | "en" = "id",
) {
  return getLocalizedText(announcement.content, language);
}

export function stripHtml(value: string) {
  return htmlToText(value);
}

export function formatAnnouncementDate(
  value: string | null | undefined,
  language: "id" | "en" = "id",
) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");
}

function targetDescriptors(announcement: Announcement): AnnouncementTarget[] {
  const value = announcement.targets?.length ? announcement.targets : announcement.target;
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function targetParts(target: AnnouncementTarget) {
  if (typeof target === "string") {
    return { type: "", value: normalize(target) };
  }

  const explicitType = normalize(target.type || target.target_type);
  const explicitValue = normalize(
    target.role ||
      target.target_role ||
      target.target_value ||
      target.target_id ||
      target.value ||
      target.name,
  );
  const targetField = normalize(target.target);
  const knownTargetTypes = [
    "all",
    "role",
    "official",
    "employee",
    "student",
    "siswa",
    "pemain",
    "age_class",
    "age",
    "kelas",
    "squad",
    "team",
    "tim",
  ];

  if (explicitType) {
    return { type: explicitType, value: explicitValue || targetField };
  }

  if (knownTargetTypes.includes(targetField)) {
    return { type: targetField, value: explicitValue };
  }

  return { type: "", value: targetField || explicitValue };
}

const ACTOR_ALIASES: Record<string, string[]> = {
  student: ["student", "students", "siswa", "pemain", "player"],
  coach: ["coach", "coaches", "pelatih", "teacher", "guru"],
  employee: ["employee", "pegawai", "staff", "official", "admin", "administrator"],
  parent: ["parent", "parents", "orang_tua", "orangtua", "wali"],
};

function matchesActor(value: string, actor: string) {
  const normalizedActor = normalize(actor);
  const canonicalActor = Object.entries(ACTOR_ALIASES).find(([, aliases]) =>
    aliases.includes(normalizedActor),
  )?.[0] || normalizedActor;
  const aliases = ACTOR_ALIASES[canonicalActor] || [canonicalActor];
  return aliases.includes(value) || value === canonicalActor;
}

/**
 * The API is shared by student, coach, and official portals. Unknown non-role
 * targets remain visible until the corresponding client attributes exist;
 * the backend remains the source of truth for age class, squad, and student IDs.
 */
export function isAnnouncementVisibleForActor(
  announcement: Announcement,
  actor?: string | null,
  now = Date.now(),
) {
  if (!isAnnouncementWithinPublishWindow(announcement, now)) return false;

  const descriptors = targetDescriptors(announcement);
  if (descriptors.length === 0 || !actor) return true;

  return descriptors.some((descriptor) => {
    const { type, value } = targetParts(descriptor);
    if (!type && ["all", "everyone", "semua"].includes(value)) return true;
    if (["all", "everyone", "semua"].includes(type)) return true;
    if (!type && matchesActor(value, actor)) return true;

    if (["role", "roles"].includes(type)) {
      return matchesActor(value, actor);
    }

    if (["student", "siswa", "pemain"].includes(type)) {
      return matchesActor("student", actor);
    }

    if (["official", "employee", "pegawai", "staff"].includes(type)) {
      return matchesActor("employee", actor);
    }

    // Age class, squad, and individual student matching needs attributes that
    // are not part of the current PWA session yet. Do not hide API data early.
    return true;
  });
}

function timestamp(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isAnnouncementWithinPublishWindow(
  announcement: Announcement,
  now = Date.now(),
) {
  const publishedAt = timestamp(announcement.published_at);
  const expiresAt = timestamp(announcement.expires_at);

  if (publishedAt !== null && publishedAt > now) return false;
  if (expiresAt !== null && expiresAt <= now) return false;
  return true;
}

export function sortAnnouncementsByPublishedAt(announcements: Announcement[]) {
  return announcements
    .slice()
    .sort((left, right) => {
      const leftTime = timestamp(left.published_at) ?? 0;
      const rightTime = timestamp(right.published_at) ?? 0;
      return rightTime - leftTime;
    });
}

export function getVisibleAnnouncements(
  announcements: Announcement[],
  actor?: string | null,
  now = Date.now(),
) {
  return sortAnnouncementsByPublishedAt(
    announcements.filter((announcement) =>
      isAnnouncementVisibleForActor(announcement, actor, now),
    ),
  );
}

export function getAnnouncementAudienceLabel(
  announcement: Announcement,
  language: "id" | "en" = "id",
) {
  const descriptors = targetDescriptors(announcement);
  if (descriptors.length === 0) {
    return language === "id" ? "Untuk semua anggota Akademi" : "For everyone at Academy";
  }

  const values = descriptors.map(targetParts).map(({ type, value }) =>
    type === "role" || type === "roles" ? value : type || value,
  );
  if (values.some((value) => ["all", "everyone", "semua"].includes(value))) {
    return language === "id" ? "Untuk semua anggota Akademi" : "For everyone at Academy";
  }

  const labels = new Set<string>();
  for (const value of values) {
    if (["student", "students", "siswa", "pemain"].includes(value)) {
      labels.add(language === "id" ? "Siswa" : "Students");
    } else if (["coach", "coaches", "pelatih", "teacher", "guru"].includes(value)) {
      labels.add(language === "id" ? "Pelatih" : "Coaches");
    } else if (["official", "employee", "pegawai", "staff", "admin"].includes(value)) {
      labels.add("Official");
    } else if (["age_class", "age", "kelas"].includes(value)) {
      labels.add(language === "id" ? "Kelas tertentu" : "Selected class");
    } else if (["squad", "team", "tim"].includes(value)) {
      labels.add(language === "id" ? "Tim tertentu" : "Selected team");
    } else if (["individual", "student_id", "student"].includes(value)) {
      labels.add(language === "id" ? "Siswa tertentu" : "Selected student");
    }
  }

  return labels.size
    ? Array.from(labels).join(" · ")
    : language === "id"
      ? "Pengumuman terarah"
      : "Targeted announcement";
}
