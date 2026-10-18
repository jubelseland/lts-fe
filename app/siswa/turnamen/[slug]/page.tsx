"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  Trophy,
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Building2,
  Medal,
  Activity,
  Flag,
  User,
  Download,
  Expand,
  ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import {
  useAchievementCertificate,
  useStudentAchievement,
} from "@/lib/api/achievements/use-achievements";
import {
  toAchievementCardItem,
  pickCertificateSource,
} from "@/lib/api/achievements/achievements.catalog";
import { getAchievementLabelKey } from "@/lib/api/tournaments/tournaments.catalog";
import { useSquadStudents } from "@/lib/api/squads/use-squads";
import { getSquadStudentPhoto } from "@/lib/api/squads/squads.catalog";
import type { SquadStudent } from "@/lib/api/squads/squads.schemas";
import { BottomSheet } from "@/components/ui/bottom-sheet";

function CertificatePreview({
  src,
  alt,
  loading,
  enlargeLabel,
  unavailableLabel,
  hasCertificate,
  onOpen,
}: {
  src: string | null;
  alt: string;
  loading?: boolean;
  enlargeLabel: string;
  unavailableLabel: string;
  hasCertificate: boolean;
  onOpen: () => void;
}) {
  const [broken, setBroken] = useState(false);

  React.useEffect(() => {
    setBroken(false);
  }, [src]);

  if (!hasCertificate) {
    return (
      <div className="w-20 h-20 bg-linear-to-tr from-amber-400 to-amber-200 rounded-3xl mx-auto flex items-center justify-center mb-4">
        <Trophy className="w-10 h-10 text-slate-900" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mb-4 h-52 w-full rounded-2xl bg-slate-200/70 animate-pulse" />
    );
  }

  if (!src || broken) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="relative mb-4 flex min-h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50 px-4 py-8 text-center"
      >
        <ImageIcon className="h-8 w-8 text-amber-700" aria-hidden />
        <span className="text-sm font-semibold text-slate-800">{alt}</span>
        <span className="max-w-[240px] text-[11px] leading-relaxed text-slate-500">
          {unavailableLabel}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative mb-4 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-left"
    >
      <img
        src={src}
        alt={alt}
        className="mx-auto block max-h-72 w-full object-contain"
        onError={() => setBroken(true)}
      />
      <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">
        <Expand className="h-3 w-3" aria-hidden />
        {enlargeLabel}
      </span>
    </button>
  );
}

async function downloadCertificate(src: string, filename: string) {
  let downloadUrl = src;
  if (/^https?:\/\//i.test(src)) {
    try {
      const parsed = new URL(src);
      if (typeof window !== "undefined" && parsed.origin !== window.location.origin) {
        downloadUrl = `/api/pwa-media?url=${encodeURIComponent(src)}`;
      }
    } catch {}
  }

  try {
    const response = await fetch(downloadUrl);
    if (response.ok) {
      const blob = await response.blob();
      if (blob.size > 0) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return;
      }
    }
  } catch (err) {
    console.warn("Proxy/fetch download failed, attempting fallback download:", err);
  }

  // Fallback 1: try direct fetch if proxy failed
  if (downloadUrl !== src) {
    try {
      const response = await fetch(src);
      if (response.ok) {
        const blob = await response.blob();
        if (blob.size > 0) {
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
          return;
        }
      }
    } catch {}
  }

  // Fallback 2: Direct anchor download
  const link = document.createElement("a");
  link.href = src;
  link.download = filename;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function SquadStudentRow({
  student,
  yearsLabel,
}: {
  student: SquadStudent;
  yearsLabel: string;
}) {
  const photo = getSquadStudentPhoto(student);
  const meta = [
    student.age != null ? `${student.age} ${yearsLabel}` : null,
    student.gender,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="bg-white border border-slate-100 p-3.5 rounded-2xl flex items-center gap-3">
      <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-400">
        {photo ? (
          <img src={photo} alt="" className="w-full h-full object-cover" />
        ) : (
          <User className="w-5 h-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800 truncate">
          {student.name}
        </p>
        {meta ? <p className="text-xs text-slate-500 mt-0.5">{meta}</p> : null}
      </div>
      {student.player_status ? (
        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full shrink-0">
          {student.player_status}
        </span>
      ) : null}
    </div>
  );
}

export default function StudentTournamentDetailPage() {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const { t, lang } = useTranslation();
  const slug = typeof params.slug === "string" ? params.slug : "";

  const {
    data: achievement,
    isLoading,
    isError,
    refetch,
  } = useStudentAchievement(slug);
  const selectedTournament = useMemo(
    () => (achievement ? toAchievementCardItem(achievement, lang) : null),
    [achievement, lang],
  );

  const certificateKey = pickCertificateSource(achievement ?? {});
  const hasCertificate = Boolean(certificateKey);
  const { data: certificateSrc, isLoading: isCertificateLoading } =
    useAchievementCertificate(certificateKey, slug);
  const {
    data: squadStudents = [],
    isLoading: isSquadLoading,
    isError: isSquadError,
    refetch: refetchSquad,
  } = useSquadStudents(Boolean(selectedTournament));
  const [certOpen, setCertOpen] = useState(false);

  const previewSrc =
    certificateSrc ?? selectedTournament?.certificateUrl ?? null;

  const handleDownloadCertificate = async () => {
    if (!previewSrc || !selectedTournament) return;
    try {
      await downloadCertificate(
        previewSrc,
        `${selectedTournament.title.replace(/\s+/g, "-").toLowerCase()}-sertifikat.webp`,
      );
    } catch {
      toast.error(t("student_tourney_cert_download_error"));
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-white font-sans text-slate-800 select-none">
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/siswa/turnamen")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-slate-900">
            {t("student_tourney_title_detail")}
          </h1>
        </div>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col p-5">
        {isLoading && !selectedTournament ? (
          <div className="space-y-4" aria-busy>
            <p className="sr-only">{t("student_tourney_loading")}</p>
            <div className="h-52 rounded-3xl bg-slate-200/70 animate-pulse" />
            <div className="h-16 rounded-2xl bg-slate-200/70 animate-pulse" />
            <div className="h-16 rounded-2xl bg-slate-200/70 animate-pulse" />
          </div>
        ) : isError && !selectedTournament ? (
          <button
            type="button"
            onClick={() => refetch()}
            className="w-full rounded-2xl border border-rose-100 bg-rose-50 px-4 py-5 text-center text-sm font-medium text-rose-700"
          >
            {t("student_tourney_load_error")}
          </button>
        ) : !selectedTournament ? (
          <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {t("student_tourney_not_found")}
          </div>
        ) : (
          <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-200">
            <div className="bg-white border border-slate-100 rounded-3xl p-5 text-center shadow-xs relative overflow-hidden">
              <CertificatePreview
                src={previewSrc}
                alt={t("student_tourney_cert_alt")}
                loading={isCertificateLoading}
                enlargeLabel={t("student_tourney_cert_enlarge")}
                unavailableLabel={t("student_tourney_cert_unavailable")}
                hasCertificate={hasCertificate}
                onOpen={() => setCertOpen(true)}
              />

              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {selectedTournament.title}
              </h2>

              <div className="mt-2">
                <span className="inline-block bg-amber-50 text-amber-800 font-semibold text-xs sm:text-sm px-4 py-1.5 rounded-full border border-amber-200/80">
                  {selectedTournament.rankLabel ||
                    t(
                      getAchievementLabelKey(
                        selectedTournament.achievementType,
                      ),
                    )}
                </span>
              </div>

              <p className="text-xs text-slate-500 font-normal mt-3">
                {t("student_tourney_registered")}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-400 px-1">
                {t("student_tourney_spec_title")}
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                  <Medal className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_cat_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.category}
                  </span>
                </div>
              </div>

              {selectedTournament.level ? (
                <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Flag className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                      {t("student_tourney_level_label")}
                    </span>
                    <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                      {selectedTournament.level}
                      {selectedTournament.typeLabel
                        ? ` · ${selectedTournament.typeLabel}`
                        : ""}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_squad_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.teamName}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_org_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.organizer}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_loc_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.location}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_date_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.date}
                  </span>
                </div>
              </div>

              {selectedTournament.notes ? (
                <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center space-x-3.5">
                  <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5" aria-hidden />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-amber-400 uppercase block tracking-wider">
                      {t("student_tourney_perf_label")}
                    </span>
                    <span className="text-sm font-semibold text-white mt-0.5 block">
                      {selectedTournament.notes}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* <div className="space-y-2.5">
                <div className="text-xs font-medium text-slate-400 px-1">
                  {t("student_tourney_team_list")}
                </div>
                {isSquadLoading ? (
                  <div className="space-y-2" aria-busy>
                    <div className="h-16 rounded-2xl bg-slate-200/70 animate-pulse" />
                    <div className="h-16 rounded-2xl bg-slate-200/70 animate-pulse" />
                  </div>
                ) : isSquadError ? (
                  <button
                    type="button"
                    onClick={() => refetchSquad()}
                    className="w-full rounded-2xl border border-rose-100 bg-rose-50 px-4 py-5 text-center text-sm font-medium text-rose-700"
                  >
                    {t("student_tourney_team_error")}
                  </button>
                ) : squadStudents.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                    {t("student_tourney_team_empty")}
                  </div>
                ) : (
                  squadStudents.map((student) => (
                    <SquadStudentRow
                      key={student.id}
                      student={student}
                      yearsLabel={t("student_tourney_years")}
                    />
                  ))
                )}
              </div>

            <div className="text-[11px] text-center text-slate-400 pt-2">
              {t("student_tourney_back_hint")}
            </div> */}
          </div>
        )}
      </div>

      <MobileDock />

      <BottomSheet
        open={certOpen && hasCertificate}
        onClose={() => setCertOpen(false)}
        labelledBy="achievement-certificate-title"
      >
        <div className="space-y-4 text-black">
          <h2
            id="achievement-certificate-title"
            className="pr-8 text-base font-bold"
          >
            {t("student_tourney_cert_view")}
          </h2>
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={t("student_tourney_cert_alt")}
              className="w-full rounded-2xl bg-white/45 object-contain"
            />
          ) : (
            <p className="text-sm text-white/70">
              {t("student_tourney_cert_unavailable")}
            </p>
          )}
          {previewSrc ? (
            <button
              type="button"
              onClick={handleDownloadCertificate}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-900 active:scale-[0.98]"
            >
              <Download className="h-4 w-4" aria-hidden />
              {t("student_tourney_cert_download")}
            </button>
          ) : null}
        </div>
      </BottomSheet>
    </div>
  );
}
