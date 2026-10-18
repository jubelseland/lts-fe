import type {
  InjuryCategoryId,
  InjuryCategoryValue,
  InjurySeverity,
  InjuryStatus,
} from "./injuries.schemas";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { resolveAvatarUrl } from "@/lib/auth/config";

export type InjuryCategory = {
  id: InjuryCategoryId;
  apiValue: InjuryCategoryValue;
  icon: string;
  color: string;
  labelKey: DictionaryKey;
};

export const INJURY_CATEGORIES: InjuryCategory[] = [
  { id: "lutut", apiValue: "Cedera lutut / ACL", icon: "🦵", color: "bg-blue-50 text-blue-600 border-blue-200", labelKey: "injury_cat_lutut" },
  { id: "engkel", apiValue: "Cedera kaki", icon: "🦶", color: "bg-emerald-50 text-emerald-600 border-emerald-200", labelKey: "injury_cat_engkel" },
  { id: "paha", apiValue: "Cedera paha / hamstring", icon: "🦵", color: "bg-amber-50 text-amber-600 border-amber-200", labelKey: "injury_cat_paha" },
  { id: "kepala", apiValue: "Cedera kepala / benturan", icon: "🤕", color: "bg-red-50 text-red-600 border-red-200", labelKey: "injury_cat_kepala" },
  { id: "bahu", apiValue: "Cedera bahu / tangan", icon: "💪", color: "bg-purple-50 text-purple-600 border-purple-200", labelKey: "injury_cat_bahu" },
  { id: "lainnya", apiValue: "Cedera lainnya", icon: "🩺", color: "bg-slate-50 text-slate-600 border-slate-200", labelKey: "injury_cat_lainnya" },
];

export function getInjuryCategory(id: InjuryCategoryId): InjuryCategory {
  return INJURY_CATEGORIES.find((item) => item.id === id) ?? INJURY_CATEGORIES[5];
}

export function getInjuryCategoryByValue(value: string): InjuryCategory {
  const normalizedValue = value.toLocaleLowerCase("id-ID");
  const exactMatch = INJURY_CATEGORIES.find(
    (item) => item.apiValue.toLocaleLowerCase("id-ID") === normalizedValue,
  );
  if (exactMatch) return exactMatch;

  return (
    INJURY_CATEGORIES.find((item) => {
      if (item.id === "lutut") return normalizedValue.includes("lutut") || normalizedValue.includes("acl");
      if (item.id === "engkel") return normalizedValue.includes("engkel") || normalizedValue.includes("kaki");
      if (item.id === "paha") return normalizedValue.includes("paha") || normalizedValue.includes("hamstring");
      if (item.id === "kepala") return normalizedValue.includes("kepala") || normalizedValue.includes("benturan");
      if (item.id === "bahu") return normalizedValue.includes("bahu") || normalizedValue.includes("tangan");
      return false;
    }) ?? INJURY_CATEGORIES[5]
  );
}

export function getInjuryImageUrl(injury?: {
  image_url?: string | null;
  image_path?: string | null;
  photo_url?: string | null;
  photo_path?: string | null;
} | null) {
  if (!injury) return null;
  const raw =
    injury.image_url?.trim() ||
    injury.image_path?.trim() ||
    injury.photo_url?.trim() ||
    injury.photo_path?.trim() ||
    "";
  if (!raw) return null;
  return resolveAvatarUrl(raw) || raw;
}

export function isStudentInjuryActive(status?: string | null) {
  if (!status) return true;
  const normalizedStatus = status.toLocaleLowerCase("id-ID");
  return !["recovered", "resolved", "sembuh", "selesai"].includes(normalizedStatus);
}

export const INJURY_SEVERITY_STYLES: Record<InjurySeverity, string> = {
  ringan: "bg-emerald-50 text-emerald-700 border-emerald-100",
  sedang: "bg-amber-50 text-amber-700 border-amber-100",
  berat: "bg-rose-50 text-rose-700 border-rose-100",
};

export const INJURY_STATUS_STYLES: Record<InjuryStatus, string> = {
  pending: "bg-orange-50 text-orange-800 border-orange-200/60",
  reviewed: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  recovering: "bg-orange-50 text-orange-800 border-orange-200/60",
  recovered: "bg-emerald-50 text-emerald-800 border-emerald-200/60",
  rejected: "bg-rose-50 text-rose-800 border-rose-200/60",
};

export type NormalizedInjuryStatus = InjuryStatus;

export function resolveInjuryStatus(
  statusCode?: string | null,
  status?: string | null,
): NormalizedInjuryStatus {
  const combined = `${statusCode ?? ""} ${status ?? ""}`.toLocaleLowerCase("id-ID").trim();

  if (
    combined.includes("tolak") ||
    combined.includes("reject") ||
    combined.includes("decline") ||
    combined.includes("batal")
  ) {
    return "rejected";
  }

  if (
    combined.includes("setuju") ||
    combined.includes("review") ||
    combined.includes("approve") ||
    combined.includes("terima") ||
    combined.includes("accept") ||
    combined.includes("verif")
  ) {
    return "reviewed";
  }

  if (
    combined.includes("sembuh") ||
    combined.includes("recovered") ||
    combined.includes("pulih") ||
    combined.includes("selesai") ||
    combined.includes("resolved")
  ) {
    return "recovered";
  }

  if (
    combined.includes("rawat") ||
    combined.includes("pemulihan") ||
    combined.includes("recovering")
  ) {
    return "recovering";
  }

  return "pending";
}

export function isMachineInjuryStatus(val?: string | null): boolean {
  if (!val) return true;
  return ["pending", "reviewed", "rejected", "recovering", "recovered"].includes(
    val.trim().toLowerCase(),
  );
}

export function sortStudentInjuriesDesc<T extends { created_at?: string | null; occurred_on?: string | null; id?: string | number }>(
  list: T[],
): T[] {
  return [...list].sort((a, b) => {
    const timeA = new Date(a.created_at || a.occurred_on || 0).getTime();
    const timeB = new Date(b.created_at || b.occurred_on || 0).getTime();
    if (timeB !== timeA && !isNaN(timeA) && !isNaN(timeB)) {
      return timeB - timeA;
    }
    const numA = Number(a.id);
    const numB = Number(b.id);
    if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
      return numB - numA;
    }
    return String(b.id ?? "").localeCompare(String(a.id ?? ""));
  });
}

export function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatIdDate(iso: string) {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
  return `${Number(day)} ${months[Number(month) - 1]} ${year}`;
}
