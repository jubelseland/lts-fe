import type { LanguageCode } from "@/lib/i18n/dictionaries";

export function toPeriodKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function parsePeriodKey(key: string) {
  const [yearRaw, monthRaw] = key.split("-");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  return { year, month };
}

export function buildPeriodKeys(center: Date, pastMonths = 24, futureMonths = 3) {
  const keys: string[] = [];
  const start = new Date(center.getFullYear(), center.getMonth() - pastMonths, 1);

  for (let index = 0; index <= pastMonths + futureMonths; index += 1) {
    const cursor = new Date(start.getFullYear(), start.getMonth() + index, 1);
    keys.push(toPeriodKey(cursor.getFullYear(), cursor.getMonth() + 1));
  }

  return keys;
}

function localeFor(lang: LanguageCode) {
  return lang === "en" ? "en-US" : "id-ID";
}

export function formatMonthName(month: number, lang: LanguageCode) {
  return new Date(2026, month - 1, 1).toLocaleDateString(localeFor(lang), {
    month: "long",
  });
}

export function formatPeriodLabel(year: number, month: number, lang: LanguageCode) {
  return new Date(year, month - 1, 1).toLocaleDateString(localeFor(lang), {
    month: "long",
    year: "numeric",
  });
}

export function weekdayInitials(lang: LanguageCode) {
  const monday = new Date(2026, 0, 5);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day.toLocaleDateString(localeFor(lang), { weekday: "narrow" });
  });
}

export function shiftPeriod(year: number, month: number, delta: number) {
  const cursor = new Date(year, month - 1 + delta, 1);
  return {
    year: cursor.getFullYear(),
    month: cursor.getMonth() + 1,
  };
}

export function getMonthLayout(year: number, month: number, now: Date) {
  const firstDayIndex = new Date(year, month - 1, 1).getDay();
  return {
    emptyOffset: (firstDayIndex + 6) % 7,
    totalDays: new Date(year, month, 0).getDate(),
    todayDate:
      now.getFullYear() === year && now.getMonth() + 1 === month ? now.getDate() : null,
  };
}
