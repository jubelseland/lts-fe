/* API dashboard masih mengembalikan bentuk record yang fleksibel. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";

export type DashboardRecord = Record<string, any>;

export type DashboardSchedule = DashboardRecord & {
  id: string | number;
};

export type DashboardLeave = DashboardRecord & {
  id: string | number;
};

export type DashboardProfile = DashboardRecord;

export interface KuOption {
  id?: string | number;
  label: string;
  value: string;
}

export interface SessionStudentStats {
  presentPlayers: number;
  totalPlayers: number;
  attendanceRate: number;
}

export type { SquadItem };
