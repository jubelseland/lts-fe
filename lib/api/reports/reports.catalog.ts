import type { StudentReport } from "./reports.schemas";

export const UNASSIGNED_REPORT_PERIOD_ID = "__unassigned__";

export type ReportPeriodOption = {
  id: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
};

export function getReportPeriodId(report: StudentReport) {
  return report.training_period?.id || report.training_period_id || UNASSIGNED_REPORT_PERIOD_ID;
}

export function getReportTitle(report: StudentReport, language: "id" | "en") {
  const periodName = report.training_period?.name?.trim();
  const fileName = report.original_name?.trim().replace(/\.[^.]+$/, "");
  const subject = periodName || fileName;

  if (!subject) return language === "id" ? "Raport evaluasi" : "Evaluation report";
  if (/^(raport|report)\b/i.test(subject)) return subject;

  return `${language === "id" ? "Raport" : "Report"} ${subject}`;
}

export function getReportPeriodLabel(report: StudentReport, language: "id" | "en") {
  const rawDate =
    report.training_period?.end_date ||
    report.training_period?.start_date ||
    report.created_at;

  if (!rawDate) return language === "id" ? "Periode belum tersedia" : "Period unavailable";

  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return language === "id" ? "Periode belum tersedia" : "Period unavailable";
  }

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatFullDate(value: string | null | undefined, language: "id" | "en") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatTrainingPeriodRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  language: "id" | "en",
) {
  const start = formatFullDate(startDate, language);
  const end = formatFullDate(endDate, language);

  if (start && end) return `${start} – ${end}`;
  return start || end;
}

export function getReportDateRangeLabel(report: StudentReport, language: "id" | "en") {
  return (
    formatTrainingPeriodRange(
      report.training_period?.start_date,
      report.training_period?.end_date,
      language,
    ) || (language === "id" ? "Belum tersedia" : "Unavailable")
  );
}

export function getReportPeriodOptions(reports: StudentReport[], language: "id" | "en") {
  const options = new Map<string, ReportPeriodOption>();

  for (const report of reports) {
    const id = getReportPeriodId(report);
    if (options.has(id)) continue;

    const isUnassigned = id === UNASSIGNED_REPORT_PERIOD_ID;
    options.set(id, {
      id,
      name: isUnassigned
        ? language === "id"
          ? "Tanpa periode"
          : "No period"
        : report.training_period?.name?.trim() ||
          (language === "id" ? "Periode latihan" : "Training period"),
      startDate: report.training_period?.start_date ?? null,
      endDate: report.training_period?.end_date ?? null,
      isActive: Boolean(report.training_period?.is_active),
    });
  }

  return [...options.values()].sort((left, right) => {
    if (left.id === UNASSIGNED_REPORT_PERIOD_ID) return 1;
    if (right.id === UNASSIGNED_REPORT_PERIOD_ID) return -1;
    if (left.isActive !== right.isActive) return left.isActive ? -1 : 1;

    const leftTime = left.startDate ? Date.parse(left.startDate) : 0;
    const rightTime = right.startDate ? Date.parse(right.startDate) : 0;
    return rightTime - leftTime;
  });
}
