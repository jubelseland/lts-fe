import type { DictionaryKey } from "@/lib/i18n/dictionaries";

export type TournamentResult = "gold" | "silver" | "bronze" | "participation";

export type TournamentRecord = {
  achievementType: TournamentResult;
  matches?: number;
};

export function getAchievementLabelKey(type: TournamentResult): DictionaryKey {
  if (type === "gold") return "student_tourney_gold";
  if (type === "silver") return "student_tourney_silver";
  if (type === "bronze") return "student_tourney_bronze";
  return "student_tourney_participation";
}

export function summarizeTournamentRecord(items: TournamentRecord[]) {
  return {
    juara1: items.filter((item) => item.achievementType === "gold").length,
    prestasi: items.filter((item) => item.achievementType !== "participation").length,
    juara2: items.filter((item) => item.achievementType === "silver").length,
  };
}
