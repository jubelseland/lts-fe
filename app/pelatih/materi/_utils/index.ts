import { Users } from "lucide-react";
export * from "./types";
export * from "./use-coach-materi-data";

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

export function isApiId(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  const normalized = String(value).trim();
  return /^\d+$/.test(normalized) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized) ||
    /^[0-9a-f]{32}$/i.test(normalized) ||
    /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(normalized);
}

export function findDayInWeekRange(
  year: number,
  month: number,
  startDay: number,
  endDay: number,
  targetDayOfWeek: number
): number {
  for (let day = startDay; day <= endDay; day++) {
    const testDate = new Date(year, month, day);
    if (testDate.getDay() === targetDayOfWeek) {
      return day;
    }
  }
  return targetDayOfWeek === 3 ? Math.min(startDay + 2, endDay) : Math.min(startDay + 5, endDay);
}

export const getTeamBadgeDetails = () => ({
  icon: Users,
  iconBg: "bg-[#C91D2E] text-white",
});

export function formatTeamCardName(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bteam\b/gi, "Tim")
    .split(" ")
    .map((word) => {
      if (/^u[- ]?\d+$/i.test(word)) return word.replace(/^u/i, "U");
      return word ? `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}` : word;
    })
    .join(" ");
}
