import { CheckCircle2, AlertTriangle, FileText, XCircle } from "lucide-react";

export type AttendanceStatus = "Hadir" | "Sakit" | "Izin" | "Alpa" | null;

export interface Student {
  id: string;
  name: string;
  nisn: string;
  position?: string;
  jerseyNumber?: number;
}

export interface SquadItem {
  id: string;
  ku: string;
  age_class_id?: string | number;
  ageClassId?: string | number;
  teamName: string;
  shortName: string;
  name: string;
  ageCategory: string;
  schedule: string;
  field: string;
  headCoach: string;
  isDefaultCoachSquad?: boolean;
  students: Student[];
}

export const STATUS_CONFIG = [
  {
    status: "Hadir" as const,
    labelKey: "coach_attendance_present" as const,
    defaultLabel: "Hadir",
    icon: CheckCircle2,
    activeBg: "bg-emerald-500 text-white shadow-sm",
    activeColor: "text-emerald-100",
    badge: "bg-emerald-50 text-emerald-600 border-emerald-200",
  },
  {
    status: "Sakit" as const,
    labelKey: "leave_type_sick" as const,
    defaultLabel: "Sakit",
    icon: AlertTriangle,
    activeBg: "bg-amber-500 text-white shadow-sm",
    activeColor: "text-amber-100",
    badge: "bg-amber-50 text-amber-600 border-amber-200",
  },
  {
    status: "Izin" as const,
    labelKey: "leave_type_permit" as const,
    defaultLabel: "Izin",
    icon: FileText,
    activeBg: "bg-blue-500 text-white shadow-sm",
    activeColor: "text-blue-100",
    badge: "bg-blue-50 text-blue-600 border-blue-200",
  },
  {
    status: "Alpa" as const,
    labelKey: "leave_type_alpha" as const,
    defaultLabel: "Alpa",
    icon: XCircle,
    activeBg: "bg-rose-500 text-white shadow-sm",
    activeColor: "text-rose-100",
    badge: "bg-rose-50 text-rose-600 border-rose-200",
  },
] as const;
