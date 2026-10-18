import { resolveAvatarUrl } from "@/lib/auth/config";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import type { TournamentResult } from "@/lib/api/tournaments/tournaments.catalog";
import type { StudentAchievement } from "./achievements.schemas";

export type AchievementCardItem = {
  id: string;
  title: string;
  date: string;
  ku: string;
  achievementType: TournamentResult;
  rankLabel: string;
  teamName: string;
  location: string;
  organizer: string;
  category: string;
  stats: string;
  level: string;
  typeLabel: string;
  notes: string;
  squadId: string | null;
  certificateUrl: string | null;
  certificatePath: string | null;
};

export function resolveMediaUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  const resolved = resolveAvatarUrl(trimmed);
  return resolved === "/agim.png" ? null : resolved;
}

export function isRemoteMediaUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  return /^https?:\/\//i.test(rawUrl.trim()) && !rawUrl.includes("/storage/");
}

export function isStorageRelativePath(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  return Boolean(trimmed) && !/^https?:\/\//i.test(trimmed) && !trimmed.startsWith("data:") && !trimmed.startsWith("blob:");
}

export function pickCertificateSource(item: {
  certificate_url?: string | null;
  certificate_path?: string | null;
}): string | null {
  if (isRemoteMediaUrl(item.certificate_url)) return item.certificate_url!.trim();
  if (isRemoteMediaUrl(item.certificate_path)) return item.certificate_path!.trim();
  if (isStorageRelativePath(item.certificate_path)) return item.certificate_path!.trim();
  if (isStorageRelativePath(item.certificate_url)) return item.certificate_url!.trim();
  return null;
}

function normalizeRank(rank?: string | null) {
  return (rank ?? "").toLowerCase().replace(/[\s_-]+/g, "");
}

export function rankToResult(rank?: string | null): TournamentResult {
  const value = normalizeRank(rank);
  if (
    value.includes("juara1") ||
    value === "1" ||
    value.includes("gold") ||
    value.includes("juarai")
  ) {
    return "gold";
  }
  if (value.includes("juara2") || value.includes("silver") || value.includes("juaraii")) {
    return "silver";
  }
  if (value.includes("juara3") || value.includes("bronze") || value.includes("juaraiii")) {
    return "bronze";
  }
  return "participation";
}

export function isChampionRank(rank?: string | null) {
  return rankToResult(rank) === "gold";
}

export function formatAchievementDate(iso?: string | null, lang: LanguageCode = "id") {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function toAchievementCardItem(
  item: StudentAchievement,
  lang: LanguageCode = "id",
): AchievementCardItem {
  const typeLabel = item.type?.trim() || item.type_code || "";
  const level = item.level?.trim() || "";
  const notes = item.notes?.trim() || "";

  return {
    id: item.id,
    title: item.title,
    date: formatAchievementDate(item.achievement_date, lang),
    ku: level || typeLabel || "-",
    achievementType: rankToResult(item.rank),
    rankLabel: item.rank?.trim() || "",
    teamName: item.squad?.name || typeLabel || "-",
    location: item.location?.trim() || "-",
    organizer: item.organizer?.trim() || "-",
    category: item.achievement_type?.name || level || "-",
    stats: notes || [typeLabel, level].filter(Boolean).join(" · "),
    level,
    typeLabel,
    notes,
    squadId: item.squad_id ? String(item.squad_id) : item.squad?.id ?? null,
    certificateUrl: isRemoteMediaUrl(item.certificate_url)
      ? item.certificate_url!.trim()
      : isRemoteMediaUrl(item.certificate_path)
        ? item.certificate_path!.trim()
        : null,
    certificatePath: isStorageRelativePath(item.certificate_path)
      ? item.certificate_path!.trim()
      : pickCertificateSource(item),
  };
}

export function summarizeAchievements(items: Pick<AchievementCardItem, "achievementType">[]) {
  return {
    juara1: items.filter((item) => item.achievementType === "gold").length,
    juara2: items.filter((item) => item.achievementType === "silver").length,
    prestasi: items.filter((item) => item.achievementType !== "participation").length,
  };
}
