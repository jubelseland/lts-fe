"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  Users,
  X,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useEmployeeSessions, useEmployeeSessionFilters, useEmployeeSquads } from "@/lib/api/employee/use-employee";
import { useCoachSquads, useCoachProfile, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import { isSessionMatchingSquad } from "@/lib/api/coach/coach-attendance.utils";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { resolveSquadNameFromId, sortSessionsMondayToSaturday } from "@/app/pelatih/jadwal/_utils";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { DashboardSchedule } from "../_utils/types";

export type SchedulePreviewProps = {
  schedules?: DashboardSchedule[];
  isLoading?: boolean;
  title?: string;
  onOpenSchedule: () => void;
  onOpenMaterials?: () => void;
  onOpenMaterial: (schedule: DashboardSchedule) => void;
  selectedDay?: string | null;
  onSelectDay?: (dayIso: string | null) => void;
  currentWeekMonday?: Date;
  onWeekChange?: (monday: Date) => void;
  selectedSquadId?: string;
  selectedAgeClassId?: string | number;
  availableSquads?: any[];
};

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const DAY_SHORT_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

type DayStatus = "opened" | "completed" | "cancelled" | "material" | "none";

function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function timePart(value: unknown): string {
  if (typeof value === "string") {
    const cleaned = value.trim();
    if (cleaned.includes(":")) {
      return cleaned.substring(0, 5);
    }
    return cleaned;
  }
  return "16:00";
}

function resolveSessionStatus(status: unknown): DayStatus {
  const s = String(status || "").toLowerCase().trim();
  if (s === "cancelled" || s === "canceled" || s === "dibatalkan") return "cancelled";
  if (s === "opened" || s === "open" || s === "in_progress" || s === "ongoing" || s === "dibuka" || s === "berlangsung") return "opened";
  if (s === "completed" || s === "closed" || s === "selesai") return "completed";
  return "material";
}

function sessionStatusLabel(status: DayStatus): string {
  if (status === "cancelled") return "Di Batalkan";
  if (status === "opened") return "Berlangsung";
  if (status === "completed") return "Selesai";
  return "Terjadwal";
}

function getSessionIsoDate(s: any): string {
  if (!s) return "";
  const raw = s.session_date || s.sessionDate || s.date || s.tanggal || s.training_date || s.start_at || s.scheduled_at;
  if (!raw) return "";
  if (typeof raw === "string") {
    const match = raw.trim().match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return formatToIsoDate(d);
  return "";
}

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  return false;
}

function isApiId(val?: string | number | null): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (typeof val === "number") return !isNaN(val) && val > 0;
  const trimmed = String(val).trim();
  if (isUuid(trimmed)) return true;
  if (/^\d+$/.test(trimmed) && Number(trimmed) > 0) return true;
  return false;
}

export function SchedulePreview({
  schedules: propSchedules,
  isLoading: isPropLoading,
  onOpenSchedule,
  onOpenMaterial,
  selectedDay: propSelectedDay,
  onSelectDay,
  currentWeekMonday: propCurrentWeekMonday,
  onWeekChange,
  selectedSquadId,
  selectedAgeClassId,
  availableSquads: propAvailableSquads,
}: SchedulePreviewProps) {
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const [internalWeekMonday, setInternalWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const currentWeekMonday = propCurrentWeekMonday ?? internalWeekMonday;

  const [internalSelectedDay, setInternalSelectedDay] = useState<string | null>(() =>
    formatToIsoDate(new Date())
  );
  const selectedDay = propSelectedDay !== undefined ? propSelectedDay : internalSelectedDay;

  const handleSelectDay = (dayIso: string | null) => {
    if (propSelectedDay === undefined) {
      setInternalSelectedDay(dayIso);
    }
    onSelectDay?.(dayIso);
  };
  const setSelectedDay = handleSelectDay;

  const todayIso = useMemo(() => formatToIsoDate(new Date()), []);

  const weekRangeIso = useMemo(() => {
    const start = formatToIsoDate(currentWeekMonday);
    const endOfWeek = new Date(currentWeekMonday);
    endOfWeek.setDate(currentWeekMonday.getDate() + 6);
    const end = formatToIsoDate(endOfWeek);
    return { start, end };
  }, [currentWeekMonday]);

  const { data: rawSessionFilters } = useEmployeeSessionFilters(undefined, { enabled: isStaff });
  const { data: rawCoachSquads } = useCoachSquads({ enabled: !isStaff });
  const { data: rawEmpSquads } = useEmployeeSquads(undefined, { enabled: isStaff });
  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });

  // Age Class Map
  const ageClassMap = useMemo(() => {
    const map = new Map<string, string>();
    const rawAgeClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.ageClasses ||
      [];

    if (Array.isArray(rawAgeClasses)) {
      rawAgeClasses.forEach((ac: any) => {
        const id = String(ac.id || ac.age_class_id || "").trim();
        const name = ac.name || ac.title || ac.code || "";
        if (id && name) {
          map.set(id, name);
        }
      });
    }
    return map;
  }, [rawSessionFilters]);

  // Available squads pool
  const availableSquads = useMemo(() => {
    if (Array.isArray(propAvailableSquads) && propAvailableSquads.length > 0) {
      return propAvailableSquads;
    }
    const pool = [
      ...(Array.isArray(rawCoachSquads) ? rawCoachSquads : []),
      ...(Array.isArray(rawCoachSquads?.data) ? rawCoachSquads.data : []),
      ...(Array.isArray(rawEmpSquads) ? rawEmpSquads : []),
      ...(Array.isArray(rawEmpSquads?.data) ? rawEmpSquads.data : []),
      ...(Array.isArray(rawSessionFilters?.squads) ? rawSessionFilters.squads : []),
      ...(Array.isArray(rawSessionFilters?.data?.squads) ? rawSessionFilters.data.squads : []),
    ];
    return pool;
  }, [propAvailableSquads, rawCoachSquads, rawEmpSquads, rawSessionFilters]);

  // Resolusi ID yang valid untuk query pegawai
  const resolvedAgeClassId = useMemo(() => {
    if (selectedAgeClassId && isApiId(selectedAgeClassId)) return selectedAgeClassId;
    if (selectedSquadId && selectedSquadId !== "ALL") {
      const sq = availableSquads.find((s: any) => String(s.id) === String(selectedSquadId));
      if (sq?.ageClassId && isApiId(sq.ageClassId)) return sq.ageClassId;
      if (sq?.age_class_id && isApiId(sq.age_class_id)) return sq.age_class_id;
    }
    return undefined;
  }, [selectedAgeClassId, selectedSquadId, availableSquads]);

  const resolvedSquadId = useMemo(() => {
    if (selectedSquadId && selectedSquadId !== "ALL") {
      const found: any = availableSquads.find((s: any) => String(s.id) === String(selectedSquadId));
      if (found) {
        const candidate = found.squad_id || found.id;
        if (isApiId(candidate)) return candidate;
      }
      if (isApiId(selectedSquadId)) return selectedSquadId;
    }
    return undefined;
  }, [selectedSquadId, availableSquads]);

  // Fetch coach & employee schedules for the visible week range
  const { data: rawCoachWeekSchedules, isLoading: isCoachLoading } = useCoachSchedules(
    {
      date_from: weekRangeIso.start,
      date_to: weekRangeIso.end,
      sort: "session_date",
    },
    { enabled: !isStaff }
  );

  const { data: rawEmpWeekSchedules, isLoading: isEmpLoading } = useEmployeeSessions(
    {
      date_from: weekRangeIso.start,
      date_to: weekRangeIso.end,
      sort: "session_date",
      squad_id: resolvedSquadId,
      age_class_id: resolvedAgeClassId,
    },
    { enabled: isStaff }
  );

  const { data: rawEmpAllWeekSchedules } = useEmployeeSessions(
    undefined,
    { enabled: isStaff }
  );

  const isWeekLoading = (isStaff ? isEmpLoading : isCoachLoading) || isPropLoading;

  // Unpack array sesi dari seluruh kemungkinan format response backend
  const allWeekSchedules = useMemo<DashboardSchedule[]>(() => {
    if (isStaff && Array.isArray(propSchedules) && propSchedules.length > 0) {
      return propSchedules;
    }

    const sources = isStaff
      ? [propSchedules, rawEmpWeekSchedules, rawEmpAllWeekSchedules, rawSessionFilters]
      : [propSchedules, rawCoachWeekSchedules, rawSessionFilters];

    let extracted: any[] = [];

    if (Array.isArray(propSchedules)) {
      extracted = propSchedules;
    } else {
      for (const src of sources) {
        if (!src) continue;
        if (Array.isArray(src) && src.length > 0) {
          extracted = src;
          break;
        }
        const obj = src as any;
        if (Array.isArray(obj.sessions) && obj.sessions.length > 0) {
          extracted = obj.sessions;
          break;
        }
        if (Array.isArray(obj.schedules) && obj.schedules.length > 0) {
          extracted = obj.schedules;
          break;
        }
        if (Array.isArray(obj.data) && obj.data.length > 0) {
          extracted = obj.data;
          break;
        }
        if (Array.isArray(obj.items) && obj.items.length > 0) {
          extracted = obj.items;
          break;
        }
        if (obj.data && typeof obj.data === "object") {
          if (Array.isArray(obj.data.sessions) && obj.data.sessions.length > 0) {
            extracted = obj.data.sessions;
            break;
          }
          if (Array.isArray(obj.data.schedules) && obj.data.schedules.length > 0) {
            extracted = obj.data.schedules;
            break;
          }
          if (Array.isArray(obj.data.data) && obj.data.data.length > 0) {
            extracted = obj.data.data;
            break;
          }
          if (Array.isArray(obj.data.items) && obj.data.items.length > 0) {
            extracted = obj.data.items;
            break;
          }
        }
      }

      if (extracted.length === 0) {
        for (const src of sources) {
          if (!src) continue;
          if (Array.isArray(src)) {
            extracted = src;
            break;
          }
        }
      }
    }

    let finalPool: any[] = extracted;
    if (selectedSquadId && selectedSquadId !== "ALL") {
      const selectedSquad = availableSquads.find((sq: any) => String(sq.id) === String(selectedSquadId));
      const targetAgeClassId = resolvedAgeClassId || selectedAgeClassId || selectedSquad?.ageClassId;

      finalPool = extracted.filter((s: any) => {
        // 1. Primary matcher
        if (isSessionMatchingSquad(s, selectedSquad, selectedSquadId)) {
          return true;
        }

        const sqId = s.squad_id || s.squad?.id || s.team_id;
        const agId = s.age_class_id || s.age_class?.id;

        // 2. Direct squad ID match
        if (sqId && (String(sqId) === String(selectedSquadId) || (selectedSquad && String(sqId) === String(selectedSquad.id)) || (resolvedSquadId && String(sqId) === String(resolvedSquadId)))) {
          return true;
        }

        // 3. Direct age_class_id match
        if (targetAgeClassId && agId && String(agId) === String(targetAgeClassId)) {
          return true;
        }

        // 4. KU match
        if (selectedSquad?.ku) {
          const normKu = selectedSquad.ku.toLowerCase().replace(/[^a-z0-9]/g, "");
          const sKu = (s.ku || s.age_group || s.age_class?.name || s.age_class_name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          if (normKu && sKu && (normKu === sKu || normKu.includes(sKu) || sKu.includes(normKu))) {
            return true;
          }
        }

        return false;
      });
    }

    const inCurrentWeek = finalPool.filter((s: any) => {
      const sDate = s.sessionDate || getSessionIsoDate(s);
      if (!sDate) return true;
      return sDate >= weekRangeIso.start && sDate <= weekRangeIso.end;
    });

    return sortSessionsMondayToSaturday(inCurrentWeek) as DashboardSchedule[];
  }, [propSchedules, rawCoachWeekSchedules, rawEmpWeekSchedules, rawEmpAllWeekSchedules, rawSessionFilters, selectedSquadId, selectedAgeClassId, availableSquads, resolvedAgeClassId, resolvedSquadId, isStaff, weekRangeIso]);

  // Header week title: e.g. "7 – 13 September 2026"
  const weekRangeTitle = useMemo(() => {
    const start = currentWeekMonday;
    const end = new Date(currentWeekMonday);
    end.setDate(currentWeekMonday.getDate() + 6);

    const sameMonth = start.getMonth() === end.getMonth();
    const sameYear = start.getFullYear() === end.getFullYear();

    if (sameMonth && sameYear) {
      return `${start.getDate()} – ${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
    } else if (sameYear) {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${start.getFullYear()}`;
    } else {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${end.getFullYear()}`;
    }
  }, [currentWeekMonday]);

  // 7 days strip items
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekMonday);
      d.setDate(currentWeekMonday.getDate() + i);
      const dateIso = formatToIsoDate(d);
      const dateNum = d.getDate().toString();
      const matching = allWeekSchedules.filter((s: any) => {
        const sDate = s.sessionDate || getSessionIsoDate(s);
        return sDate === dateIso;
      });

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => resolveSessionStatus(s.status) === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => resolveSessionStatus(s.status) === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => resolveSessionStatus(s.status) === "cancelled")) {
        const hasActive = matching.some((s) => resolveSessionStatus(s.status) !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      const dayIdx = d.getDay();
      days.push({
        dateObj: d,
        dateIso,
        dateNum,
        dayShort: DAY_SHORT_NAMES[dayIdx],
        dayFull: DAY_NAMES[dayIdx],
        dayStatus,
        isToday: dateIso === todayIso,
      });
    }
    return days;
  }, [currentWeekMonday, allWeekSchedules, todayIso]);

  const handlePrevWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    if (!propCurrentWeekMonday) {
      setInternalWeekMonday(next);
    }
    onWeekChange?.(next);
  };

  const handleNextWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    if (!propCurrentWeekMonday) {
      setInternalWeekMonday(next);
    }
    onWeekChange?.(next);
  };

  // Filtered schedules for selected day or today
  const displayedSchedules = useMemo(() => {
    const activeDay = selectedDay || todayIso;
    const list = allWeekSchedules.filter((s: any) => {
      const sDate = s.sessionDate || getSessionIsoDate(s);
      return sDate === activeDay;
    });
    return sortSessionsMondayToSaturday(list);
  }, [allWeekSchedules, selectedDay, todayIso]);

  return (
    <section className="space-y-4">
      {/* 1. WEEKLY CALENDAR STRIP CARD */}
      <div className="bg-white border border-slate-100 rounded-3xl p-4 sm:p-5 shadow-xs transition-all">
        {/* Navigation Header */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevWeek}
            className="w-10 h-10 rounded-full bg-slate-100/90 hover:bg-slate-200/80 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
            aria-label="Minggu Sebelumnya"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight text-center select-none">
            {weekRangeTitle}
          </h3>

          <button
            type="button"
            onClick={handleNextWeek}
            className="w-10 h-10 rounded-full bg-slate-100/90 hover:bg-slate-200/80 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
            aria-label="Minggu Berikutnya"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 7 Days Columns */}
        <div className="grid grid-cols-7 gap-1 text-center mt-5 mb-3">
          {weekDays.map((item) => {
            const isSelected = selectedDay === item.dateIso;
            return (
              <button
                key={item.dateIso}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    handleSelectDay(null);
                  } else {
                    handleSelectDay(item.dateIso);
                  }
                }}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all cursor-pointer select-none ${
                  isSelected
                    ? "bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/10 scale-[1.03]"
                    : "hover:bg-slate-50"
                }`}
              >
                {/* Day name (Sen, Sel, Rab, Kam, Jum, Sab, Min) */}
                <span
                  className={`text-xs font-semibold mb-1 transition-colors ${
                    isSelected ? "text-slate-200" : "text-slate-500"
                  }`}
                >
                  {item.dayShort}
                </span>

                {/* Day number (7, 8, 9, 10, 11, 12, 13) */}
                <span
                  className={`text-base sm:text-lg font-bold tracking-tight leading-none ${
                    isSelected ? "text-white" : "text-slate-900"
                  }`}
                >
                  {item.dateNum}
                </span>

                {/* Status Dot */}
                <span
                  className={`w-2 h-2 rounded-full mt-2.5 transition-all shrink-0 ${
                    item.dayStatus === "material"
                      ? "bg-[#2B3990]"
                      : item.dayStatus === "opened"
                      ? "bg-[#F59E0B]"
                      : item.dayStatus === "completed"
                      ? "bg-[#10B981]"
                      : item.dayStatus === "cancelled"
                      ? "bg-[#EF4444]"
                      : isSelected
                      ? "bg-slate-500"
                      : "bg-slate-300"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Divider & Status Legend */}
        <div className="border-t border-slate-100 pt-3.5 mt-2">
          <div className="flex items-center justify-center flex-wrap gap-x-4 sm:gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2B3990] shrink-0" />
              <span>Terjadwal</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
              <span>Berlangsung</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
              <span>Selesai</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shrink-0" />
              <span>Di Batalkan</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. AGENDA SESI LAPANGAN SECTION HEADER */}
      <div className="flex items-center justify-between px-1 pt-1">
        <div className="flex items-center space-x-2 min-w-0">
          <h3 className="font-bold text-slate-800 text-sm sm:text-base truncate">
            Agenda Sesi Lapangan
          </h3>
          <span className="bg-slate-100 text-slate-600 text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
            {displayedSchedules.length} Sesi
          </span>
        </div>

        {selectedDay ? (
          <button
            type="button"
            onClick={() => setSelectedDay(null)}
            className="inline-flex items-center space-x-1 bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-brand-200/70 transition-colors cursor-pointer flex-shrink-0"
          >
            <span>Semua Jadwal</span>
            <X className="w-3 h-3 text-brand-500 ml-0.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenSchedule}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
          >
            Semua Jadwal
          </button>
        )}
      </div>

      {/* 3. SESSION CARDS */}
      <div className="space-y-3">
        {isWeekLoading ? (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 text-center space-y-2 shadow-xs animate-pulse">
            <div className="w-8 h-8 rounded-full bg-slate-100 mx-auto" />
            <div className="h-4 bg-slate-100 rounded w-1/3 mx-auto" />
            <div className="h-3 bg-slate-100 rounded w-1/2 mx-auto" />
          </div>
        ) : displayedSchedules.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
              <CalendarDays className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Tidak Ada Jadwal Latihan</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Tidak ada agenda latihan yang ditemukan pada filter kalender yang sedang aktif.
              </p>
            </div>

          </div>
        ) : (
          displayedSchedules.map((schedule, idx) => {
            const status = resolveSessionStatus(schedule.status);
            const statusText = sessionStatusLabel(status);

            const sDateIso = getSessionIsoDate(schedule);
            const dateObj = sDateIso ? new Date(sDateIso) : new Date();
            const dayName = !isNaN(dateObj.getTime()) ? DAY_NAMES[dateObj.getDay()] : "Hari";
            const fullDate = !isNaN(dateObj.getTime())
              ? `${dateObj.getDate()} ${MONTH_NAMES[dateObj.getMonth()]} ${dateObj.getFullYear()}`
              : "-";

            const startT = (schedule as any).start_time || (schedule as any).startTime || (schedule as any).time || "16:00";
            const endT = (schedule as any).end_time || (schedule as any).endTime || "18:00";
            const timeStr = `${timePart(startT)} – ${timePart(endT)} WIB`;

            const locationStr =
              getLocalizedText(schedule.location) ||
              getLocalizedText((schedule as any).location?.name) ||
              getLocalizedText((schedule as any).venue) ||
              getLocalizedText((schedule as any).field) ||
              "Lapangan Akademi";

            // Squad / KU Resolution (same as /pelatih/jadwal)
            const targetSquadId = (schedule as any).squad_id ?? (schedule as any).squadId ?? (schedule as any).squad?.id ?? (schedule as any).batch_id ?? (schedule as any).batch?.id;
            const resolvedSquadObj = (schedule as any).squad || (schedule as any).batch;
            const matchingSquad = availableSquads.find((sq: any) => {
              if (targetSquadId && String(sq.id) === String(targetSquadId)) return true;
              if (targetSquadId && sq.squad_id && String(sq.squad_id) === String(targetSquadId)) return true;
              return false;
            });
            const resolvedKuName = resolveSquadNameFromId(
              targetSquadId,
              resolvedSquadObj,
              "",
              availableSquads,
              schedule,
              ageClassMap
            );

            const kuStr =
              resolvedKuName ||
              getLocalizedText((schedule as any).batch?.name) ||
              getLocalizedText((schedule as any).ku) ||
              getLocalizedText((schedule as any).age_group) ||
              "Skuad Akademi";

            // Coach Name Resolution
            const cp = (schedule as any).coach_profile;
            const cObj = (schedule as any).coach;
            const rawCoachName =
              (typeof cp === "object" ? cp?.full_name || cp?.name : null) ||
              (typeof cObj === "object" ? cObj?.full_name || cObj?.name : null) ||
              (schedule as any).coach_name ||
              schedule.instructor ||
              (schedule as any).employee?.full_name ||
              (schedule as any).employee?.name ||
              (typeof (schedule as any).coach === "string" && !isUuid((schedule as any).coach) ? (schedule as any).coach : null) ||
              matchingSquad?.headCoach ||
              (matchingSquad as any)?.coach_name ||
              (matchingSquad as any)?.head_coach ||
              (!isStaff ? coachProfile?.full_name || coachProfile?.name || user?.name : null) ||
              "Pelatih Akademi";

            const coachStr = !isUuid(getLocalizedText(rawCoachName)) ? getLocalizedText(rawCoachName) : "Pelatih Akademi";

            // Materi / Topic
            const materiStr =
              getLocalizedText((schedule as any).training_focus) ||
              getLocalizedText((schedule as any).trainingFocus) ||
              getLocalizedText((schedule as any).focus) ||
              getLocalizedText((schedule as any).materi) ||
              getLocalizedText(schedule.notes) ||
              getLocalizedText((schedule as any).materi_title) ||
              getLocalizedText((schedule as any).material?.title) ||
              getLocalizedText((schedule as any).title) ||
              getLocalizedText((schedule as any).topic) ||
              "Latihan Sesi Lapangan";

            return (
              <div
                key={String(schedule.id || `session-${idx}`)}
                className={`bg-white border p-5 rounded-3xl transition-all ${
                  status === "cancelled"
                    ? "border-rose-200 bg-gradient-to-br from-white via-white to-rose-50/25 shadow-xs"
                    : "border-slate-100 hover:border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                }`}
              >
                {/* Header: Date + Status Badge */}
                <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        status === "cancelled"
                          ? "bg-rose-500 ring-2 ring-rose-200"
                          : status === "opened"
                          ? "bg-amber-500 ring-2 ring-amber-200 animate-pulse"
                          : status === "completed"
                          ? "bg-emerald-500 ring-2 ring-emerald-200"
                          : "bg-brand-500 ring-2 ring-brand-200"
                      }`}
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      {dayName}, {fullDate}
                    </span>
                  </div>
                  <span
                    className={`font-semibold text-[10px] px-2.5 py-0.5 rounded-full border ${
                      status === "cancelled"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : status === "opened"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : status === "completed"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-brand-50 text-brand-700 border-brand-200"
                    }`}
                  >
                    {statusText}
                  </span>
                </div>

                {/* Details list */}
                <div className="space-y-2 text-xs text-slate-600 font-medium">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 text-brand-500 mr-2 flex-shrink-0" />
                    <span>{timeStr}</span>
                  </div>

                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
                    <span>{locationStr}</span>
                  </div>

                  <div className="flex items-center text-slate-700 font-semibold pt-1">
                    <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
                    <span>
                      Pelatih Pembina:{" "}
                      <strong className="text-slate-900">{coachStr}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenMaterial(schedule)}
                    className="flex items-center w-full text-left text-slate-700 font-semibold pt-1 rounded-xl hover:bg-brand-50/80 active:scale-[0.99] transition-all cursor-pointer -mx-1 px-1 py-1 group"
                  >
                    <BookOpen className="w-4 h-4 text-brand-500 mr-2 flex-shrink-0" />
                    <span className="flex-1 min-w-0 truncate">
                      Materi:{" "}
                      <strong className="text-brand-700 underline decoration-brand-300 underline-offset-2">
                        {materiStr}
                      </strong>
                    </span>
                    <ChevronRight className="w-4 h-4 text-brand-500 flex-shrink-0 ml-1 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                {/* Bottom KU Tag */}
                <div className="pt-3 mt-3 border-t border-slate-50 flex items-center">
                  <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    {kuStr}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
