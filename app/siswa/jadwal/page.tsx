"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useStudentSessions, useStudentProfile } from "@/lib/api/students/use-students";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  CalendarDays,
  Trophy,
  MapPin,
  Clock,
  User,
  Users,
  BookOpen,
  X,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import type { TrainingMaterial } from "@/lib/api/materials/materials.schemas";
import { looksLikeHtml, stripHtml } from "@/lib/api/materials/materials.catalog";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import { createStudentCoachNameMap } from "@/lib/api/students/student-session.utils";
import { sortSessionsMondayToSaturday } from "@/app/pelatih/jadwal/_utils";

// =========================================================
// TYPES & CONSTANTS
// =========================================================
export type FilterScope = "weekly" | "monthly" | "period";
export type DayStatus = "completed" | "opened" | "material" | "cancelled" | "none";

export interface TrainingSession {
  id: string;
  sessionDate: string; // "YYYY-MM-DD"
  rawDate: Date;
  dateStr: string;
  dayName: string;
  fullDate: string;
  time: string;
  location: string;
  ku: string;
  coach: string;
  materi: string;
  isToday: boolean;
  periodName: string;
  status: "scheduled" | "opened" | "completed" | "cancelled";
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const DAY_SHORT_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// =========================================================
// HELPER UTILITIES
// =========================================================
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

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

function resolveSessionTime(sch: any): string {
  if (sch.start_time && sch.end_time) {
    return `${String(sch.start_time).substring(0, 5)} - ${String(sch.end_time).substring(0, 5)} WIB`;
  }
  if (sch.start_time) {
    return `${String(sch.start_time).substring(0, 5)} WIB`;
  }
  if (sch.time || sch.jam) {
    return String(sch.time || sch.jam);
  }
  return "-";
}

function resolveSessionCoach(
  sch: any,
  coachNamesById?: ReadonlyMap<string, string>,
): string {
  const readName = (value: unknown): string | null => {
    if (typeof value === "string") {
      const name = value.trim();
      return name && !isUuid(name) ? name : null;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const name = readName(item);
        if (name) return name;
      }
      return null;
    }
    if (!value || typeof value !== "object") return null;

    const person = value as Record<string, any>;
    const directName =
      person.full_name ||
      person.name ||
      person.coach_name ||
      person.nama ||
      person.display_name ||
      person.nama_lengkap;
    if (typeof directName === "string") {
      const name = directName.trim();
      if (name && !isUuid(name)) return name;
    }

    const relatedPeople = [
      person.user,
      person.profile,
      person.coach_profile,
      person.user_profile,
      person.employee,
      person.staff,
      person.coach,
      person.account,
      person.identity,
      person.person,
      person.data,
    ];

    for (const relatedPerson of relatedPeople) {
      const name = readName(relatedPerson);
      if (name) return name;
    }
    return null;
  };

  const candidates = [
    sch.coach,
    sch.coach_profile,
    sch.trainer,
    sch.instructor,
    sch.pelatih,
    sch.squad?.coach,
    sch.squad?.head_coach,
    sch.team?.coach,
    sch.batch?.coach,
    sch.coach_name,
    sch.coach_full_name,
    sch.trainer_name,
    sch.pelatih_name,
    sch.nama_pelatih,
  ];

  for (const candidate of candidates) {
    const name = readName(candidate);
    if (name) return name;
  }

  const coachIds = [
    sch.coach_profile_id,
    sch.coach_id,
    sch.employee_id,
    sch.coach_profile?.id,
    sch.coach?.id,
    sch.squad_id,
    sch.squad?.id,
    sch.team_id,
    sch.team?.id,
  ];

  for (const coachId of coachIds) {
    if (coachId == null || typeof coachId === "object") continue;
    const mappedName = coachNamesById?.get(String(coachId));
    if (mappedName) return mappedName;
  }

  const teamCoachName = coachNamesById?.get("__default__");
  if (teamCoachName) return teamCoachName;

  return "-";
}

function parseMateriText(val: unknown): string | null {
  if (val == null) return null;

  // 1. String handling
  if (typeof val === "string") {
    let trimmed = val.trim();
    if (!trimmed || trimmed === "-" || isUuid(trimmed)) return null;

    // Check if it's stringified JSON array or object
    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        const parsedResult = parseMateriText(parsed);
        if (parsedResult) return parsedResult;
      } catch {
        // Continue with normal string processing
      }
    }

    // Strip HTML tags if present (e.g. from CKEditor or WYSIWYG)
    if (looksLikeHtml(trimmed) || /<\/?[a-z][\s\S]*>/i.test(trimmed)) {
      trimmed = stripHtml(trimmed);
      if (!trimmed || trimmed === "-" || isUuid(trimmed)) return null;
    }

    return trimmed;
  }

  // 2. Array handling (e.g. ['Passing', 'Dribbling'] or [{ focus: 'Passing' }])
  if (Array.isArray(val)) {
    const validItems: string[] = [];
    for (const item of val) {
      const itemText = parseMateriText(item);
      if (itemText && !validItems.includes(itemText)) {
        validItems.push(itemText);
      }
    }
    if (validItems.length > 0) {
      return validItems.join(", ");
    }
    return null;
  }

  // 3. Object handling
  if (typeof val === "object") {
    const obj = val as Record<string, any>;

    // Priority 1: training focus fields
    const directFocus =
      parseMateriText(obj.training_focus) ||
      parseMateriText(obj.trainingFocus) ||
      parseMateriText(obj.training_focus_name) ||
      parseMateriText(obj.training_focus_title) ||
      parseMateriText(obj.training_focus_label) ||
      parseMateriText(obj.focus) ||
      parseMateriText(obj.theme);
    if (directFocus) return directFocus;

    // Priority 2: title / name / topic / description
    const candidates = [
      obj.title,
      obj.name,
      obj.nama,
      obj.topic,
      obj.topic_title,
      obj.label,
      obj.materi,
      obj.materi_latihan,
      obj.material_title,
      obj.text,
      obj.value,
      obj.training_focus_description,
      obj.trainingFocusDescription,
      obj.description,
      obj.deskripsi,
      obj.notes,
      obj.catatan,
    ];
    for (const cand of candidates) {
      const parsed = parseMateriText(cand);
      if (parsed) return parsed;
    }

    // Check localized text (e.g. { id: 'Passing', en: 'Passing' }).
    // Lewat parseMateriText agar HTML dari editor (mis. "<p></p>") ikut dibersihkan.
    const localized = parseMateriText(obj.id) || parseMateriText(obj.en);
    if (localized) return localized;
  }

  return null;
}

function resolveSessionMateri(sch: any): string {
  if (!sch || typeof sch !== "object") return "-";

  // Sources to inspect in order of priority (direct object, nested session, material, etc.)
  const sources = [
    sch,
    sch.session,
    sch.training_session,
    sch.training_material,
    sch.material,
    sch.materi,
    sch.materi_detail,
    sch.schedule,
    sch.detail,
    sch.batch,
    sch.squad,
  ];

  // 1. PRIORITAS UTAMA: training_focus (sesuai spesifikasi backend & permintaan user)
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    const focus =
      parseMateriText(src.training_focus) ||
      parseMateriText(src.trainingFocus) ||
      parseMateriText(src.training_focus_name) ||
      parseMateriText(src.training_focus_title) ||
      parseMateriText(src.training_focus_label) ||
      parseMateriText(src.focus) ||
      parseMateriText(src.training_focus_description) ||
      parseMateriText(src.trainingFocusDescription);
    if (focus) return focus;
  }

  // 2. Field materi / topic / title lainnya
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    const otherCandidates = [
      src.material_title,
      src.materi,
      src.materi_latihan,
      src.topic,
      src.topic_title,
      src.title,
      src.name,
      src.theme,
      src.notes,
      src.catatan,
      src.description,
      src.deskripsi,
    ];
    for (const cand of otherCandidates) {
      const val = parseMateriText(cand);
      if (val) return val;
    }
  }

  return "-";
}

function resolveSessionStatus(sch: any): "scheduled" | "opened" | "completed" | "cancelled" {
  const rawStatus = String(sch.status || "").toLowerCase().trim();
  const isCancelled =
    rawStatus === "cancelled" ||
    rawStatus === "canceled" ||
    rawStatus === "batal" ||
    rawStatus === "dibatalkan" ||
    Boolean(sch.is_cancelled || sch.is_canceled || sch.cancelled_at || sch.canceled_at);

  if (isCancelled) return "cancelled";

  const isCompleted =
    rawStatus === "completed" ||
    rawStatus === "selesai" ||
    Boolean(sch.attendance_closed_at || sch.is_completed);

  if (isCompleted) return "completed";

  const isOpened =
    rawStatus === "opened" ||
    rawStatus === "open" ||
    rawStatus === "in_progress" ||
    rawStatus === "ongoing" ||
    rawStatus === "dibuka" ||
    (Boolean(sch.attendance_opened_at) && !sch.attendance_closed_at) ||
    Boolean(sch.is_opened);

  if (isOpened) return "opened";

  return "scheduled";
}

// =========================================================
// REUSABLE SUB-COMPONENTS
// =========================================================

function StatusLegend() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center flex-wrap gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-500 pt-2.5 mt-1 border-t border-slate-200/50">
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-sky-500" />
        <span>{t("student_schedule_status_material")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        <span>{t("student_schedule_status_opened")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>{t("student_schedule_status_completed")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-rose-500" />
        <span>{t("student_schedule_status_cancelled")}</span>
      </div>
    </div>
  );
}

interface MonthCalendarProps {
  currentMonthDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  selectedDay: string | null;
  onSelectDay: (iso: string | null, dayNum?: number) => void;
  allSessions: TrainingSession[];
  monthTitle: string;
  headerBanner?: React.ReactNode;
}

function MonthCalendarView({
  onPrevMonth,
  onNextMonth,
  selectedDay,
  onSelectDay,
  allSessions,
  monthTitle,
  currentMonthDate,
  headerBanner,
}: MonthCalendarProps) {
  const gridCells = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Min, 1 = Sen
    const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells: { dateNum: number | null; dateIso: string | null; dayStatus: DayStatus }[] = [];

    for (let i = 0; i < mondayOffset; i++) {
      cells.push({ dateNum: null, dateIso: null, dayStatus: "none" });
    }

    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      const iso = formatToIsoDate(d);
      const matching = allSessions.filter((s) => s.sessionDate === iso);

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      cells.push({ dateNum: day, dateIso: iso, dayStatus });
    }

    return cells;
  }, [currentMonthDate, allSessions]);

  return (
    <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs space-y-3">
      {headerBanner}

      <div className="flex items-center justify-between px-1">
        <button
          onClick={onPrevMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
          {monthTitle}
        </h2>

        <button
          onClick={onNextMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="pt-1">
        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {gridCells.map((cell, idx) => {
            if (cell.dateNum === null) {
              return <div key={`empty-${idx}`} className="h-9 w-full" />;
            }

            const isSelected = selectedDay === cell.dateIso;

            return (
              <button
                key={cell.dateIso}
                onClick={() => onSelectDay(isSelected ? null : cell.dateIso, cell.dateNum!)}
                className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                  isSelected
                    ? "bg-slate-950 text-white shadow-xs font-bold scale-105"
                    : "text-slate-700 hover:bg-slate-200/60"
                }`}
              >
                <span>{cell.dateNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-all ${
                    cell.dayStatus === "opened"
                      ? "bg-amber-500"
                      : cell.dayStatus === "completed"
                      ? "bg-emerald-500"
                      : cell.dayStatus === "cancelled"
                      ? "bg-rose-500"
                      : cell.dayStatus === "material"
                      ? "bg-sky-500"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <StatusLegend />
    </div>
  );
}

function sessionStatusLabel(status: TrainingSession["status"], t: (key: DictionaryKey) => string) {
  if (status === "cancelled") return t("student_schedule_status_cancelled");
  if (status === "opened") return t("student_schedule_status_opened");
  if (status === "completed") return t("student_schedule_status_completed");
  return t("student_schedule_status_material");
}

function SessionCardItem({
  item,
  isSelected,
  onOpenMateri,
}: {
  item: TrainingSession;
  isSelected: boolean;
  onOpenMateri: (item: TrainingSession) => void;
}) {
  const { t } = useTranslation();
  const hasMateri = Boolean(item.materi && item.materi !== "-");

  return (
    <div
      className={`bg-white border p-5 rounded-3xl transition-all ${
        item.status === "cancelled"
          ? "border-rose-200 bg-gradient-to-br from-white via-white to-rose-50/25 shadow-xs"
          : isSelected || item.isToday
          ? "border-sky-500 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/20"
          : "border-slate-100 hover:border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
      }`}
    >
      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
        <div className="flex items-center space-x-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              item.status === "cancelled"
                ? "bg-rose-500 ring-2 ring-rose-200"
                : item.status === "opened"
                ? "bg-amber-500 ring-2 ring-amber-200 animate-pulse"
                : item.status === "completed"
                ? "bg-emerald-500 ring-2 ring-emerald-200"
                : "bg-sky-500 ring-2 ring-sky-200"
            }`}
          />
          <span className="text-sm font-semibold text-slate-800">
            {item.dayName}, {item.fullDate}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <span
            className={`font-semibold text-[10px] px-2 py-0.5 rounded-full border ${
              item.status === "cancelled"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : item.status === "opened"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : item.status === "completed"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-sky-50 text-sky-700 border-sky-200"
            }`}
          >
            {sessionStatusLabel(item.status, t)}
          </span>
          {item.isToday && (
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
              {t("student_schedule_today")}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs text-slate-600 font-medium">
        <div className="flex items-center">
          <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
          <span>{item.time}</span>
        </div>

        <div className="flex items-center">
          <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
          <span>{item.location}</span>
        </div>

        <div className="flex items-center text-slate-700 font-semibold pt-1">
          <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
          <span>
            {t("student_schedule_coach_label")}: <strong className="text-slate-900">{item.coach}</strong>
          </span>
        </div>

        {hasMateri ? (
          <button
            type="button"
            onClick={() => onOpenMateri(item)}
            className="flex items-center w-full text-left text-slate-700 font-semibold pt-1 rounded-xl hover:bg-sky-50/80 active:scale-[0.99] transition-all cursor-pointer -mx-1 px-1 py-1"
            aria-label={t("student_schedule_materi_open")}
          >
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span className="flex-1 min-w-0">
              {t("student_schedule_materi_label")}:{" "}
              <strong className="text-sky-700 underline decoration-sky-300 underline-offset-2">
                {item.materi}
              </strong>
            </span>
            <ChevronRight className="w-4 h-4 text-sky-500 flex-shrink-0 ml-1" />
          </button>
        ) : (
          <div className="flex items-center text-slate-700 font-semibold pt-1">
            <BookOpen className="w-4 h-4 text-slate-300 mr-2 flex-shrink-0" />
            <span>
              {t("student_schedule_materi_label")}:{" "}
              <span className="font-medium text-slate-400 italic">{t("student_schedule_materi_empty")}</span>
            </span>
          </div>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center">
        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          {item.ku}
        </span>
      </div>
    </div>
  );
}

const MATERI_HTML_TAGS = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "UL",
  "OL",
  "LI",
  "H1",
  "H2",
  "H3",
  "H4",
  "BLOCKQUOTE",
  "A",
  "SPAN",
  "DIV",
  "FIGURE",
  "FIGCAPTION",
  "IMG",
  "TABLE",
  "THEAD",
  "TBODY",
  "TR",
  "TH",
  "TD",
  "HR",
  "SUB",
  "SUP",
]);

function sanitizeMateriHtml(dirty: string): string {
  if (typeof window === "undefined") return stripHtml(dirty);
  const doc = new DOMParser().parseFromString(dirty, "text/html");

  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      if (!MATERI_HTML_TAGS.has(el.tagName)) {
        const text = doc.createTextNode(el.textContent || "");
        node.replaceChild(text, el);
        continue;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith("on") || name === "style" || name === "class") {
          el.removeAttribute(attr.name);
          continue;
        }
        if (el.tagName === "A" && name === "href") {
          const href = attr.value.trim();
          if (!/^(https?:|mailto:|#|\/)/i.test(href)) {
            el.removeAttribute("href");
          } else {
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
          }
          continue;
        }
        if (el.tagName === "IMG" && (name === "src" || name === "alt")) {
          if (name === "src" && !/^(https?:|\/)/i.test(attr.value.trim())) {
            el.removeAttribute("src");
          }
          continue;
        }
        if (!["href", "src", "alt", "target", "rel"].includes(name)) {
          el.removeAttribute(attr.name);
        }
      }
      walk(el);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

// HTML kosong dari editor (mis. "<p></p>", "<p><br></p>") bukan isi materi.
// Gambar tanpa teks tetap dihitung sebagai isi.
function hasVisibleContent(value?: string | null): value is string {
  if (!value?.trim()) return false;
  if (!looksLikeHtml(value)) return true;
  return stripHtml(value).length > 0 || /<img\b/i.test(value);
}

function MateriRichText({ content }: { content: string }) {
  const html = looksLikeHtml(content) ? sanitizeMateriHtml(content) : "";

  if (!looksLikeHtml(content)) {
    return (
      <p className="text-sm font-medium text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
        {content}
      </p>
    );
  }

  return (
    <div
      className="materi-richtext text-sm text-slate-700 leading-relaxed break-words"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function MateriDetailView({
  session,
  material,
  isLoading,
}: {
  session: TrainingSession;
  material: TrainingMaterial | null | undefined;
  isLoading: boolean;
}) {
  const { t } = useTranslation();
  const title = material?.title || session.materi;
  const body = [material?.objective, material?.description, material?.notes].find((value) => {
    if (!hasVisibleContent(value)) return false;
    if (looksLikeHtml(value)) return true;
    return value.trim() !== title.trim();
  });
  const steps = (material?.steps ?? []).filter(hasVisibleContent);
  const equipment = (material?.equipment ?? []).filter(hasVisibleContent);
  const hasBody = Boolean(body?.trim() || steps.length > 0 || equipment.length > 0);

  return (
    <div className="p-5 max-w-lg mx-auto w-full space-y-4 animate-in slide-in-from-right-4 fade-in duration-200">
      <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
        <div className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-sky-100 uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" />
          {t("student_schedule_detail_label")}
        </div>
        <h2 className="text-lg font-bold text-slate-900 leading-tight">{title}</h2>
        <div className="space-y-2 text-xs text-slate-600 font-medium pt-1">
          <div className="flex items-center">
            <Calendar className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span>
              {session.dayName}, {session.fullDate}
            </span>
          </div>
          <div className="flex items-center">
            <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span>{session.time}</span>
          </div>
          <div className="flex items-center">
            <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
            <span>{session.location}</span>
          </div>
          <div className="flex items-center">
            <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
            <span>
              {t("student_schedule_coach_label")}: <strong className="text-slate-900">{session.coach}</strong>
            </span>
          </div>
        </div>
        <div className="pt-1">
          <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            {session.ku}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 space-y-3">
          <p className="sr-only">{t("student_schedule_detail_loading")}</p>
          <div className="h-4 w-28 bg-slate-200/80 rounded-md animate-pulse" />
          <div className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-2xl animate-pulse" />
        </div>
      ) : !hasBody ? (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-2 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto border border-sky-100">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500">{t("student_schedule_detail_empty")}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
          {body?.trim() && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                {t("student_schedule_detail_objective")}
              </span>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 min-h-0">
                <MateriRichText content={body} />
              </div>
            </div>
          )}

          {steps.length > 0 && (
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                {t("student_schedule_detail_steps")}
              </span>
              {steps.map((step, idx) => (
                <div
                  key={`${idx}-${step.slice(0, 24)}`}
                  className="flex items-start space-x-3 bg-white border border-slate-200 p-3.5 rounded-2xl text-xs sm:text-sm text-slate-700 font-medium leading-relaxed"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-100 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <MateriRichText content={step} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {equipment.length > 0 && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                {t("student_schedule_detail_equipment")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {equipment.map((item) => (
                  <span
                    key={item}
                    className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2.5 py-1 rounded-xl"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================
// MAIN PAGE COMPONENT
// =========================================================
export default function StudentSchedulePage() {
  const router = useRouter();
  const { t } = useTranslation();

  const [filterScope, setFilterScope] = useState<FilterScope>("weekly");
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [selectedMateriSession, setSelectedMateriSession] = useState<TrainingSession | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMateriSession?.id,
    { title: selectedMateriSession?.materi }
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const todayIso = useMemo(() => formatToIsoDate(new Date()), []);
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Auto-focus tanggal dari query parameter (?date=YYYY-MM-DD)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get("date");
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const parts = dateParam.split("-").map(Number);
      const parsedDate = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(parsedDate.getTime())) {
        setSelectedDay(dateParam);
        setCurrentWeekMonday(getMondayOfWeek(parsedDate));
        const mDate = new Date(parsedDate);
        mDate.setDate(1);
        setCurrentMonthDate(mDate);
      }
    }
  }, []);

  // PROFIL SISWA AKTIF UNTUK RESOLVE KELAS SISWA
  const { data: studentProfile } = useStudentProfile();
  const { data: studentTeam } = useStudentTeam({
    id: undefined,
    name: undefined,
  });
  const coachNamesById = useMemo(
    () => createStudentCoachNameMap(studentTeam),
    [studentTeam],
  );

  const studentClassName = useMemo(() => {
    let p = studentProfile as any;
    if (!p && typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("pwa-user-storage");
        if (saved) {
          p = JSON.parse(saved);
        }
      } catch {
        // ignore
      }
    }
    if (!p) return null;

    const candidates = [
      p.groupClass,
      p.group_class,
      p.kelas,
      p.class_name,
      p.class_code,
      p.squad_name,
      p.batch_name,
      p.squad?.age_class?.name,
      p.squad?.age_class?.code,
      p.squad?.ageClass?.name,
      p.squad?.ageClass?.code,
      typeof p.squad === "string" ? p.squad : p.squad?.name,
      typeof p.batch === "string" ? p.batch : p.batch?.name,
    ];

    for (const cand of candidates) {
      if (typeof cand === "string" && cand.trim() && !isUuid(cand)) {
        return cand.trim();
      }
    }

    if (p.age !== undefined && p.age !== null) {
      return `U ${p.age}`;
    }

    return null;
  }, [studentProfile]);

  // QUERY PARAMS UNTUK BACKEND API
  const apiQueryParams = useMemo(() => {
    if (filterScope === "weekly") {
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      return {
        date_from: formatToIsoDate(currentWeekMonday),
        date_to: formatToIsoDate(endOfWeek),
        scope: "week",
      };
    } else if (filterScope === "monthly") {
      const y = currentMonthDate.getFullYear();
      const m = currentMonthDate.getMonth();
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);
      return {
        date_from: formatToIsoDate(firstDay),
        date_to: formatToIsoDate(lastDay),
        month: m + 1,
        year: y,
        scope: "month",
      };
    } else {
      return {
        period: "active",
        scope: "period",
      };
    }
  }, [filterScope, currentWeekMonday, currentMonthDate]);

  const { data: apiSessionsData } = useStudentSessions(apiQueryParams);

  // UNPACK DATA ARRAY
  const rawSessionsList = useMemo(() => {
    if (!apiSessionsData) return null;
    if (Array.isArray(apiSessionsData)) return apiSessionsData;
    const obj = apiSessionsData as any;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.sessions)) return obj.sessions;
    if (Array.isArray(obj.schedules)) return obj.schedules;
    if (Array.isArray(obj.items)) return obj.items;
    if (obj.data && typeof obj.data === "object") {
      if (Array.isArray(obj.data.data)) return obj.data.data;
      if (Array.isArray(obj.data.sessions)) return obj.data.sessions;
      if (Array.isArray(obj.data.schedules)) return obj.data.schedules;
      if (Array.isArray(obj.data.items)) return obj.data.items;
    }
    return null;
  }, [apiSessionsData]);

  // NORMALISASI MODEL SESI
  const allSessions: TrainingSession[] = useMemo(() => {
    if (!rawSessionsList || rawSessionsList.length === 0) {
      return [];
    }

    const parsed = rawSessionsList.map((sch: any, idx: number) => {
      const dateVal = sch.session_date || sch.date || sch.tanggal || sch.start_date || sch.created_at;
      let schDate = new Date();
      if (dateVal) {
        const parsed = new Date(dateVal);
        if (!isNaN(parsed.getTime())) {
          schDate = parsed;
        }
      }

      const sessionDate = formatToIsoDate(schDate);
      const isToday = Boolean(sch.is_today || sch.isToday || sessionDate === todayIso);
      const time = resolveSessionTime(sch);

      const rawLoc = sch.location || sch.lokasi || sch.venue || sch.field;
      const location = typeof rawLoc === "string" && rawLoc.trim() && !isUuid(rawLoc) ? rawLoc.trim() : "-";

      // RESOLVE NAMA KELAS TANPA RAW UUID / ID
      let kuName = "";
      const getClean = (val: any): string => {
        if (typeof val === "string" && val.trim() && !isUuid(val)) {
          return val.trim();
        }
        return "";
      };

      if (sch.squad && typeof sch.squad === "object") {
        const ageCls = sch.squad.age_class || sch.squad.ageClass;
        if (ageCls && typeof ageCls === "object") {
          kuName = getClean(ageCls.name) || getClean(ageCls.code);
        }
        if (!kuName && sch.squad.name) {
          kuName = getClean(sch.squad.name);
        }
      } else if (typeof sch.squad === "string") {
        kuName = getClean(sch.squad);
      }

      if (!kuName && sch.tournament_team && typeof sch.tournament_team === "object") {
        const tSquad = sch.tournament_team.squad;
        const tAgeCls = tSquad?.age_class || tSquad?.ageClass;
        kuName =
          getClean(tAgeCls?.name) ||
          getClean(tAgeCls?.code) ||
          getClean(tSquad?.name) ||
          getClean(sch.tournament_team.name);
      }

      if (!kuName) {
        kuName =
          getClean(sch.class_name) ||
          getClean(sch.kelas_name) ||
          getClean(sch.squad_name) ||
          getClean(sch.batch_name) ||
          getClean(sch.age_class_name) ||
          getClean(sch.ku) ||
          getClean(sch.age_group) ||
          getClean(sch.age_class);
      }

      if (!kuName && studentClassName && !isUuid(studentClassName)) {
        kuName = studentClassName.trim();
      }

      if (!kuName || isUuid(kuName)) {
        kuName = "-";
      } else {
        kuName = kuName.replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim() || "-";
      }

      const coach = resolveSessionCoach(sch, coachNamesById);
      const materi = resolveSessionMateri(sch);

      let periodName = "-";
      if (sch.training_period && typeof sch.training_period === "object") {
        periodName = sch.training_period.name || periodName;
      } else if (sch.period && typeof sch.period === "object") {
        periodName = sch.period.name || periodName;
      }

      const status = resolveSessionStatus(sch);

      return {
        id: String(sch.id || `ses-${idx}`),
        sessionDate,
        rawDate: schDate,
        dateStr: schDate.getDate().toString(),
        dayName: DAY_NAMES[schDate.getDay()],
        fullDate: `${schDate.getDate()} ${MONTH_NAMES[schDate.getMonth()]} ${schDate.getFullYear()}`,
        time,
        location,
        ku: kuName,
        coach,
        materi,
        isToday,
        periodName,
        status,
      };
    });
    return sortSessionsMondayToSaturday(parsed);
  }, [rawSessionsList, todayIso, studentClassName, coachNamesById]);

  // AKTIF PERIODE INFO (DARI DATA API NYATA, TIDAK ADA DUMMY)
  const activePeriodInfo = useMemo(() => {
    const firstWithPeriod = allSessions.find((s) => s.periodName && s.periodName !== "-");
    const currentYear = new Date().getFullYear();
    return {
      name: firstWithPeriod?.periodName || `Tahun Ajaran ${currentYear}`,
    };
  }, [allSessions]);

  // STRIP 7 HARI MINGGUAN
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekMonday);
      d.setDate(currentWeekMonday.getDate() + i);
      const dateIso = formatToIsoDate(d);
      const dateNum = d.getDate().toString();
      const matching = allSessions.filter((s) => s.sessionDate === dateIso);
      const isToday = dateIso === todayIso;

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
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
        isToday,
      });
    }
    return days;
  }, [currentWeekMonday, allSessions, todayIso]);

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

  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  // FILTER SESI SESUAI MODE (URUTKAN SENIN - SABTU)
  const filteredSessions = useMemo(() => {
    const list = allSessions.filter((session) => {
      const sDate = session.sessionDate;

      if (filterScope === "weekly") {
        const startWeek = formatToIsoDate(currentWeekMonday);
        const endOfWeekDate = new Date(currentWeekMonday);
        endOfWeekDate.setDate(currentWeekMonday.getDate() + 6);
        const endWeek = formatToIsoDate(endOfWeekDate);

        if (sDate < startWeek || sDate > endWeek) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      if (filterScope === "monthly" || filterScope === "period") {
        const y = currentMonthDate.getFullYear();
        const m = currentMonthDate.getMonth();
        if (session.rawDate.getFullYear() !== y || session.rawDate.getMonth() !== m) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      return true;
    });

    return sortSessionsMondayToSaturday(list);
  }, [allSessions, filterScope, currentWeekMonday, currentMonthDate, selectedDay]);

  const handlePrevWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "weekly") return "Mingguan";
    if (filterScope === "monthly") return "Bulanan";
    return "Periode";
  }, [filterScope]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* HEADER UTAMA */}
      <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
            <button
              onClick={() => {
                if (selectedMateriSession) {
                  setSelectedMateriSession(null);
                  return;
                }
                router.push("/siswa/dashboard");
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                {selectedMateriSession ? t("student_schedule_detail_title") : t("student_schedule_title")}
              </h1>
            </div>
          </div>

          {/* DROPDOWN FILTERING */}
          {!selectedMateriSession && (
          <div className="relative flex-shrink-0" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl bg-sky-50 hover:bg-sky-100/80 active:scale-95 text-sky-600 border border-sky-100 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              aria-label="Pilih Mode Filter Kalender"
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              <span className="whitespace-nowrap font-bold">{currentScopeLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                  Filter Kalender
                </div>

                <button
                  onClick={() => {
                    setFilterScope("weekly");
                    setSelectedDay(null);
                    setIsDropdownOpen(false);
                    toast.info("Mode kalender: Mingguan", { duration: 800 });
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "weekly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Calendar className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Mingguan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">Per rentang 7 hari</span>
                    </div>
                  </div>
                  {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("monthly");
                    setSelectedDay(null);
                    setIsDropdownOpen(false);
                    toast.info("Mode kalender: Bulanan", { duration: 800 });
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "monthly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <CalendarDays className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Bulanan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">Sesi dalam satu bulan</span>
                    </div>
                  </div>
                  {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("period");
                    setSelectedDay(null);
                    setIsDropdownOpen(false);
                    toast.info("Mode kalender: Periode Aktif", { duration: 800 });
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "period" ? "text-emerald-600 font-bold bg-emerald-50/50" : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Trophy className="w-4 h-4 text-emerald-500" />
                    <div>
                      <span>Per Periode</span>
                      <span className="block text-[10px] text-slate-400 font-normal">Semester & musim aktif</span>
                    </div>
                  </div>
                  {filterScope === "period" && <Check className="w-4 h-4 text-emerald-600" />}
                </button>
              </div>
            )}
          </div>
          )}
        </div>

        {/* KALENDER INTERAKTIF */}
        {!selectedMateriSession && (
        <div className="mt-4 animate-in fade-in duration-200">
          {filterScope === "weekly" && (
            <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs">
              <div className="flex items-center justify-between mb-3 px-1">
                <button
                  onClick={handlePrevWeek}
                  className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
                  aria-label="Minggu Sebelumnya"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  {weekRangeTitle}
                </h2>

                <button
                  onClick={handleNextWeek}
                  className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
                  aria-label="Minggu Berikutnya"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {weekDays.map((item) => {
                  const isSelected = selectedDay === item.dateIso;
                  return (
                    <button
                      key={item.dateIso}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedDay(null);
                          toast.info("Menampilkan semua sesi minggu ini", { duration: 1000 });
                        } else {
                          setSelectedDay(item.dateIso);
                          toast.info(`Memilih ${item.dayFull}, ${item.dateNum} ${MONTH_SHORT_NAMES[item.dateObj.getMonth()]}`, {
                            duration: 1000,
                          });
                        }
                      }}
                      className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl transition-all cursor-pointer relative ${
                        isSelected
                          ? "bg-slate-950 text-white shadow-md scale-[1.03]"
                          : "hover:bg-slate-200/50"
                      }`}
                    >
                      <span
                        className={`text-[11px] font-semibold mb-1 ${
                          isSelected ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {item.dayShort}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-extrabold ${
                          isSelected ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {item.dateNum}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-2 transition-all ${
                          item.dayStatus === "opened"
                            ? "bg-amber-500 shadow-xs ring-1 ring-amber-300/60"
                            : item.dayStatus === "completed"
                            ? "bg-emerald-500 shadow-xs ring-1 ring-emerald-300/60"
                            : item.dayStatus === "cancelled"
                            ? "bg-rose-500 shadow-xs ring-1 ring-rose-300/60"
                            : item.dayStatus === "material"
                            ? "bg-sky-500 shadow-xs ring-1 ring-sky-300/60"
                            : isSelected
                            ? "bg-slate-400"
                            : "bg-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <StatusLegend />
            </div>
          )}

          {filterScope === "monthly" && (
            <MonthCalendarView
              currentMonthDate={currentMonthDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              selectedDay={selectedDay}
              onSelectDay={(iso, dayNum) => {
                setSelectedDay(iso);
                if (iso && dayNum) {
                  toast.info(`Memfilter tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                } else {
                  toast.info(`Menampilkan seluruh sesi ${monthTitle}`, { duration: 1000 });
                }
              }}
              allSessions={allSessions}
              monthTitle={monthTitle}
            />
          )}

          {filterScope === "period" && (
            <MonthCalendarView
              currentMonthDate={currentMonthDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              selectedDay={selectedDay}
              onSelectDay={(iso, dayNum) => {
                setSelectedDay(iso);
                if (iso && dayNum) {
                  toast.info(`Memfilter tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                } else {
                  toast.info(`Menampilkan seluruh sesi ${monthTitle}`, { duration: 1000 });
                }
              }}
              allSessions={allSessions}
              monthTitle={monthTitle}
              headerBanner={
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200/60">
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                        Periode Akademik Aktif
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight mt-0.5">
                      {activePeriodInfo.name}
                    </h2>
                  </div>
                  <div className="bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Aktif
                  </div>
                </div>
              }
            />
          )}
        </div>
        )}
      </div>

      {selectedMateriSession ? (
        <MateriDetailView
          session={selectedMateriSession}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />
      ) : (
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        <div className="space-y-4 animate-in fade-in duration-200">
          {filteredSessions.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                <CalendarDays className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Tidak Ada Jadwal Latihan</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Tidak ada agenda latihan yang ditemukan pada filter kalender yang sedang aktif.
                </p>
              </div>

              {selectedDay && (
                <div className="pt-2 flex justify-center">
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-xs font-bold bg-slate-900 text-white px-3.5 py-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Lihat Semua Hari
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 px-1 pb-1">
                <div className="flex items-center space-x-2 min-w-0">
                  <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                    Agenda Sesi Lapangan
                  </h3>
                  <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                    {filteredSessions.length} Sesi
                  </span>
                </div>

                {selectedDay ? (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="inline-flex items-center space-x-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-sky-200/70 transition-colors cursor-pointer flex-shrink-0"
                    title="Reset filter dan tampilkan semua jadwal"
                  >
                    <span>Filter: {selectedDay}</span>
                    <X className="w-3 h-3 text-sky-500 ml-1" />
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium flex-shrink-0">
                    Semua Jadwal
                  </span>
                )}
              </div>

              {filteredSessions.map((item) => (
                <SessionCardItem
                  key={item.id}
                  item={item}
                  isSelected={item.sessionDate === selectedDay}
                  onOpenMateri={(item) => {
                    setSelectedMateriSession(item);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              ))}
            </>
          )}
        </div>
      </div>
      )}

      <MobileDock />
    </div>
  );
}
