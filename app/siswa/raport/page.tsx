"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  FileDown,
  FileText,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { ReportFilterSheet } from "./_components/report-filter-sheet";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import { useStudentProfile } from "@/lib/api/students/use-students";
import {
  getReportPeriodId,
  getReportPeriodLabel,
  getReportPeriodOptions,
  getReportTitle,
} from "@/lib/api/reports/reports.catalog";
import { useStudentReports } from "@/lib/api/reports/use-reports";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}

function nestedValue(source: UnknownRecord, ...path: string[]) {
  let current: unknown = source;
  for (const segment of path) {
    const record = asRecord(current);
    if (!record) return null;
    current = record[segment];
  }
  return current;
}

function studentAgeGroup(profile: UnknownRecord) {
  const raw = firstText(
    profile.kelompok_usia,
    profile.kelompok_umur,
    profile.ku,
    typeof profile.age_class === "string" ? profile.age_class : null,
    typeof profile.age_group === "string" ? profile.age_group : null,
    nestedValue(profile, "age_class", "name"),
    nestedValue(profile, "age_class", "code"),
    nestedValue(profile, "batch", "age_class", "name"),
    nestedValue(profile, "batch", "age_class", "code"),
    nestedValue(profile, "squad", "age_class", "name"),
    nestedValue(profile, "squad", "age_class", "code"),
    nestedValue(profile, "batch", "name"),
    nestedValue(profile, "squad", "name"),
    profile.batch_name,
    profile.class_name,
    profile.kelas,
    profile.squad_name,
  );

  if (!raw) return null;
  if (/^u[\s-]?\d+$/i.test(raw)) return `KU-${raw.replace(/\D/g, "")}`;
  if (/^ku[\s-]?\d+$/i.test(raw)) return `KU-${raw.replace(/\D/g, "")}`;
  return raw;
}

function ReportListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1].map((item) => (
        <div
          key={item}
          className="flex animate-pulse items-center justify-between rounded-[20px] border border-slate-100 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-slate-100" />
            <div className="space-y-2">
              <div className="h-3.5 w-36 rounded-full bg-slate-100" />
              <div className="h-3 w-24 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="h-9 w-24 rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function StudentReportCardPage() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const storedUser = usePwaUserStore((state) => state.user);
  const { data: apiStudentProfile } = useStudentProfile();
  const {
    data: reports = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useStudentReports(storedUser?.id);
  const [filterOpen, setFilterOpen] = useState(false);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const [draftPeriodId, setDraftPeriodId] = useState<string | null>(null);

  const storedProfile = asRecord(storedUser?.profiles?.student);
  const fetchedProfile = asRecord(apiStudentProfile);
  const studentProfile: UnknownRecord = {
    ...(storedProfile ?? {}),
    ...(fetchedProfile ?? {}),
  };

  const studentName =
    firstText(studentProfile.name, studentProfile.nama, studentProfile.full_name) ||
    storedUser?.name ||
    t("student_raport_student_fallback");
  const studentPosition = firstText(
    studentProfile.position,
    studentProfile.posisi,
    studentProfile.player_position,
  );
  const ageGroup = studentAgeGroup(studentProfile);
  const playerMeta = [
    `${t("student_raport_player")}${studentPosition ? ` (${studentPosition})` : ""}`,
    ageGroup,
  ]
    .filter(Boolean)
    .join(" • ");
  const avatarSource = firstText(
    studentProfile.photo_url,
    studentProfile.photo_path,
    studentProfile.photo,
    studentProfile.foto,
    studentProfile.avatar_url,
    storedUser?.avatar_url,
  );
  const avatarUrl = resolveAvatarUrl(avatarSource);
  const periodOptions = useMemo(
    () => getReportPeriodOptions(reports, lang),
    [lang, reports],
  );
  const appliedPeriodId = periodOptions.some((period) => period.id === periodId)
    ? periodId
    : null;
  const visibleReports = useMemo(
    () =>
      appliedPeriodId
        ? reports.filter((report) => getReportPeriodId(report) === appliedPeriodId)
        : reports,
    [appliedPeriodId, reports],
  );
  const filterActive = Boolean(appliedPeriodId);

  const openFilter = () => {
    setDraftPeriodId(appliedPeriodId);
    setFilterOpen(true);
  };

  const closeFilter = () => setFilterOpen(false);

  const resetFilter = () => {
    setDraftPeriodId(null);
    setPeriodId(null);
    setFilterOpen(false);
  };

  const applyFilter = () => {
    setPeriodId(draftPeriodId);
    setFilterOpen(false);
  };

  return (
    <div className="flex min-h-dvh select-none flex-col bg-slate-50 pb-28 font-sans text-slate-800">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-100 bg-white px-5 pt-7 pb-4 shadow-xs">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={() => router.push("/siswa/dashboard")}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <h1 className="ml-3.5 truncate text-lg font-bold text-slate-900">
            {t("student_raport_title")}
          </h1>
        </div>
        <button
          type="button"
          onClick={openFilter}
          aria-label={t("student_raport_filter_open")}
          aria-pressed={filterActive}
          aria-haspopup="dialog"
          className={cn(
            "relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full shadow-xs transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#C91D2E]/30 active:scale-95",
            filterActive
              ? "bg-[#C91D2E] text-white hover:bg-[#b01826]"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200",
          )}
        >
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          {filterActive ? (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full border border-white bg-amber-300" />
          ) : null}
        </button>
      </header>

      <main className="mx-auto w-full max-w-lg space-y-5 p-5">
        <section
          className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#C91D2E] via-[#b01826] to-[#7f111c] p-5 text-white shadow-sm"
          aria-label={studentName}
        >
          <div className="pointer-events-none absolute -right-8 -bottom-8 size-36 rounded-full bg-white/15 blur-xl" />

          <div className="relative z-10 flex items-center gap-3.5">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-[#9B1422] p-0.5 shadow-md flex items-center justify-center text-white font-black text-xl select-none">
              <span className="drop-shadow-xs">{(studentName || "S").charAt(0).toUpperCase()}</span>
              {avatarUrl ? (
                /* Dynamic media URLs come from the authenticated student API. */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={toPwaMediaUrl(avatarUrl)}
                  alt={`Foto ${studentName}`}
                  className="absolute inset-0 size-full rounded-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold leading-snug drop-shadow-xs">
                {studentName}
              </h2>
              <p className="mt-0.5 truncate text-xs font-medium text-rose-100">
                {playerMeta}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="report-list-title">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 id="report-list-title" className="text-sm font-bold text-slate-800">
              {t("student_raport_available")}
            </h2>
            {!isLoading && !isError ? (
              <span className="text-[11px] font-medium text-slate-400">
                {visibleReports.length}
              </span>
            ) : null}
          </div>

          {isLoading ? (
            <div role="status" aria-live="polite">
              <span className="sr-only">{t("student_raport_loading")}</span>
              <ReportListSkeleton />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-8 text-center shadow-xs">
              <AlertCircle className="mb-3 size-9 text-rose-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                {t("student_raport_load_error")}
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {t("student_raport_retry")}
              </button>
            </div>
          ) : reports.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-xs">
              <FileText className="mb-3 size-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                {t("student_raport_empty_title")}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {t("student_raport_empty_desc")}
              </p>
            </div>
          ) : visibleReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-xs">
              <SlidersHorizontal className="mb-3 size-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                {t("student_raport_filter_empty_title")}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {t("student_raport_filter_empty_desc")}
              </p>
              <button
                type="button"
                onClick={resetFilter}
                className="mt-3 inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30"
              >
                {t("student_raport_filter_reset")}
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {visibleReports.map((report) => {
                const reportTitle = getReportTitle(report, lang);

                return (
                  <li key={report.id}>
                    <Link
                      href={`/siswa/raport/${report.id}`}
                      aria-label={`${t("student_raport_open_detail")}: ${reportTitle}`}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-[20px] border border-slate-100 bg-white p-4 text-left shadow-sm transition-all hover:border-rose-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#C91D2E]/30 active:scale-[0.99]"
                    >
                      <span className="flex min-w-0 items-center gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#C91D2E] transition-colors group-hover:bg-rose-100">
                          <FileDown className="size-6" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-slate-800">
                            {reportTitle}
                          </span>
                          <span className="block text-xs font-medium text-slate-500">
                            {getReportPeriodLabel(report, lang)}
                          </span>
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-50 px-2.5 py-2 text-[10px] font-bold text-slate-500 transition-colors group-hover:bg-rose-50 group-hover:text-[#C91D2E]">
                        <span>{t("student_raport_open_detail")}</span>
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <MobileDock />

      <ReportFilterSheet
        open={filterOpen}
        periods={periodOptions}
        value={draftPeriodId}
        onChange={setDraftPeriodId}
        onClose={closeFilter}
        onReset={resetFilter}
        onApply={applyFilter}
      />
    </div>
  );
}
