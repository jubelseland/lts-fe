type UnknownRecord = Record<string, unknown>;

export interface StudentAttendanceSummaryView {
  percentageLabel: string;
}

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as UnknownRecord
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;

  const parsed = Number(value.replace("%", "").replace(",", ".").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function firstNumber(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value !== null) return value;
  }

  return null;
}

function findSummaryRecord(response: unknown): UnknownRecord | null {
  const root = asRecord(response);
  if (!root) return null;

  const data = asRecord(root.data);
  const nestedSummary = data && (asRecord(data.summary) || asRecord(data.statistics));

  return nestedSummary || data || asRecord(root.summary) || asRecord(root.statistics) || root;
}

function formatPercentage(value: number | null) {
  if (value === null) return "—";
  return `${Math.round(Math.max(0, Math.min(100, value)))}%`;
}

export function getStudentAttendanceSummaryView(response: unknown): StudentAttendanceSummaryView {
  const record = findSummaryRecord(response);

  if (!record) {
    return { percentageLabel: "—" };
  }

  const percentage = firstNumber(record, [
    "percentage",
    "percentage_value",
    "attendance_percentage",
    "attendance_rate",
    "rate",
  ]);
  const eligible = firstNumber(record, ["eligible", "total_eligible", "total"]);
  const attended = firstNumber(record, ["attended", "present", "hadir", "total_present"]);
  const calculatedPercentage =
    percentage ?? (eligible && eligible > 0 && attended !== null ? (attended / eligible) * 100 : null);

  return {
    percentageLabel: formatPercentage(calculatedPercentage),
  };
}
