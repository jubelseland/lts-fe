import { AuthUser } from "@/lib/api/auth/auth.schemas";

export type { AuthUser, UserRole } from "@/lib/api/auth/auth.schemas";
export type PwaUser = AuthUser;

export interface SchoolConfig {
  id: string;
  name: string;
  subdomain: string;
  logo: string;
  primaryColor: string;
  accentColor: string;
  tagline: string;
}

export interface ActivityMenuItem {
  id: string;
  label: string;
  iconName: string;
  color: string;
  badge?: string;
}

export interface StudentStats {
  attendanceRate: number;
  attendanceNote: string;
  sppMonthsOwed: number;
  sppNote: string;
}
