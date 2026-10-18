/* eslint-disable @typescript-eslint/no-explicit-any */

export interface CoachSessionItem {
  id: string | number;
  session_date?: string;
  date?: string;
  training_focus?: string;
  title?: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  status?: string;
  session_status?: string;
  attendance_status?: string;
  coach_attendance_status?: string;
  checked_in_at?: string;
  check_in_at?: string;
  coach_checked_in_at?: string;
  checked_out_at?: string;
  check_out_at?: string;
  coach_checked_out_at?: string;
  is_completed?: boolean;
  is_closed?: boolean;
  is_checked_in?: boolean;
  is_checked_out?: boolean;
  [key: string]: any;
}

export interface EmployeeTodayAttendanceData {
  check_in_at?: string;
  checked_in_at?: string;
  check_out_at?: string;
  checked_out_at?: string;
  status?: string;
  attendance_status?: string;
  presence_status?: string;
  selfie?: string;
  photo?: string;
  image?: string;
  is_checked_in?: boolean;
  has_checked_in?: boolean;
  is_checked_out?: boolean;
  has_checked_out?: boolean;
  [key: string]: any;
}

export interface CheckOutPayload {
  latitude: number;
  longitude: number;
  lat: number;
  lng: number;
  notes?: string;
}
