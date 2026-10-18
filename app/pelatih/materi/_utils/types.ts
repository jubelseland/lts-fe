export type FilterScope = "all" | "weekly" | "monthly";

export interface TrainingMaterial {
  id: string;
  title: string;
  dayName?: string;
  dateStr?: string;
  weekIndex?: number; // 0, 1, 2, 3
  session?: any;
  time?: string;
  location?: string;
  coach?: string;
  ku?: string;
}

export interface MaterialGroup {
  id: string;
  title: string;
  dateLabel?: string;
  items: TrainingMaterial[];
}

export const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

export const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
