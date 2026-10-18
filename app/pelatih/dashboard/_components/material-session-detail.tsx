"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import type { TrainingMaterial } from "@/lib/api/materials/materials.schemas";
import type { DashboardRecord } from "../_utils/types";

type MaterialSessionDetailProps = {
  session: DashboardRecord;
  material: TrainingMaterial | null | undefined;
  isLoading: boolean;
  onBack: () => void;
};

const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  return false;
}

export function MaterialSessionDetail({
  session,
  material,
  isLoading,
  onBack,
}: MaterialSessionDetailProps) {
  const { t } = useTranslation();
  const s = session as any;
  const rawDate = s.sessionDate || s.session_date || s.date || s.tanggal;
  const date = rawDate ? new Date(rawDate) : new Date();
  const dayName = s.dayName || (!isNaN(date.getTime()) ? dayNames[date.getDay()] : "Hari");
  const fullDate = s.fullDate || (!isNaN(date.getTime()) ? `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}` : "-");

  const startT = s.start_time || s.startTime || "16:00";
  const endT = s.end_time || s.endTime || "18:00";
  const sessionTime =
    typeof s.time === "string" && s.time.includes("WIB")
      ? s.time
      : `${String(startT).substring(0, 5)} - ${String(endT).substring(0, 5)} WIB`;

  const locationStr =
    (typeof s.location === "string" && s.location.trim() ? s.location : null) ||
    s.location?.name ||
    s.venue ||
    s.field ||
    "Lapangan Akademi";

  const coachStr =
    (typeof s.coach === "string" && s.coach.trim() && !isUuid(s.coach) ? s.coach : null) ||
    s.coach_name ||
    s.coach?.full_name ||
    s.coach?.name ||
    s.instructor ||
    s.employee?.full_name ||
    s.employee?.name ||
    "Pelatih Akademi";

  const kuStr =
    s.ku ||
    s.batch?.name ||
    s.squad?.name ||
    s.age_group ||
    "Skuad Akademi";

  const materiStr =
    s.materi ||
    s.training_focus ||
    s.trainingFocus ||
    s.focus ||
    s.notes ||
    s.material_title ||
    s.title ||
    s.topic ||
    "Materi Latihan Lapangan";

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 px-5 py-3.5 flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">{t("student_schedule_detail_title")}</h1>
            <p className="text-[11px] text-slate-500 font-medium truncate max-w-xs">{materiStr}</p>
          </div>
        </div>
      </div>

      <MateriDetailView
        session={{
          id: String(s.id || ""),
          materi: materiStr,
          dayName,
          fullDate,
          time: sessionTime,
          location: locationStr,
          coach: coachStr,
          ku: kuStr,
          training_focus_description: s.training_focus_description || s.description || s.notes,
          session: s.rawSession || s,
        }}
        material={material}
        isLoading={isLoading}
      />
    </div>
  );
}
