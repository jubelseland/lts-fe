"use client";

import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ImageIcon,
  MessageSquareText,
  UserRound,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { Button } from "@/components/ui/button";
import {
  formatIdDate,
  getInjuryCategoryByValue,
  getInjuryImageUrl,
  INJURY_STATUS_STYLES,
  isMachineInjuryStatus,
  resolveInjuryStatus,
} from "@/lib/api/injuries/injuries.catalog";
import type { StudentInjury } from "@/lib/api/injuries/injuries.schemas";
import { useStudentInjury } from "@/lib/api/injuries/use-injuries";
import { useTranslation } from "@/store/i18n-store";


function getReviewerName(value: StudentInjury["reviewed_by"]) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    if ("name" in value) {
      const name = value.name;
      if (typeof name === "string" || typeof name === "number") return String(name);
    }
    if ("email" in value) {
      const email = value.email;
      if (typeof email === "string" || typeof email === "number") return String(email);
    }
    if ("username" in value) {
      const username = value.username;
      if (typeof username === "string" || typeof username === "number") return String(username);
    }
  }
  return null;
}

function displayDate(value?: string | null) {
  return value ? formatIdDate(value.slice(0, 10)) : null;
}

export function StudentInjuryDetailView({ injuryId }: { injuryId: string }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: injury, isLoading, isError, isFetching, refetch } =
    useStudentInjury(injuryId);

  const handleBack = () => router.push("/siswa/cidera");

  if (isLoading) {
    return (
      <DetailShell title={t("student_injury_detail_title")} onBack={handleBack}>
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-xs text-slate-400 shadow-2xs">
          {t("student_injury_loading")}
        </div>
      </DetailShell>
    );
  }

  if (isError) {
    return (
      <DetailShell title={t("student_injury_detail_title")} onBack={handleBack}>
        <div className="rounded-2xl border border-rose-100 bg-white p-8 text-center text-slate-500 shadow-2xs">
          <AlertCircle className="mx-auto mb-2 size-9 text-rose-300" />
          <p className="text-xs font-medium">{t("student_injury_detail_load_error")}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => refetch()}
            className="mt-3 rounded-xl text-xs"
          >
            {t("student_injury_retry")}
          </Button>
        </div>
      </DetailShell>
    );
  }

  if (!injury) {
    return (
      <DetailShell title={t("student_injury_detail_title")} onBack={handleBack}>
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-400 shadow-2xs">
          <AlertCircle className="mx-auto mb-2 size-9 text-slate-300" />
          <p className="text-xs font-medium">{t("student_injury_detail_not_found")}</p>
        </div>
      </DetailShell>
    );
  }

  const category = getInjuryCategoryByValue(injury.category);
  const resolvedStatus = resolveInjuryStatus(injury.status_code, injury.status);
  const statusLabel =
    injury.status && !isMachineInjuryStatus(injury.status)
      ? injury.status.trim()
      : t(`student_injury_status_${resolvedStatus}`);
  const isApproved = resolvedStatus === "reviewed" || resolvedStatus === "recovered";
  const isRejected = resolvedStatus === "rejected";
  const submittedAt = displayDate(injury.created_at);
  const reviewedAt = displayDate(injury.reviewed_at);
  const reviewerName = getReviewerName(injury.reviewed_by);
  const imageUrl = getInjuryImageUrl(injury);

  return (
    <DetailShell title={t("student_injury_detail_title")} onBack={handleBack}>
      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex size-14 shrink-0 items-center justify-center rounded-full border text-2xl ${category.color}`}
              aria-hidden="true"
            >
              {category.icon}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t("student_injury_type_label")}
              </span>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                {t(category.labelKey)}
              </h2>
            </div>
          </div>

          {statusLabel ? (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[9px] font-black uppercase tracking-wider ${INJURY_STATUS_STYLES[resolvedStatus]}`}
            >
              {isApproved ? (
                <CheckCircle2 className="size-3" />
              ) : isRejected ? (
                <XCircle className="size-3" />
              ) : (
                <Clock3 className="size-3" />
              )}
              {statusLabel}
            </span>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-slate-800">
          <MessageSquareText className="size-4 text-sky-600" />
          <h2 className="text-xs font-bold">{t("student_injury_detail_section")}</h2>
        </div>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
          {injury.detail || t("student_injury_detail_empty")}
        </p>
      </section>

      {imageUrl ? (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xs">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
            <ImageIcon className="size-4 text-sky-600" />
            <h2 className="text-xs font-bold text-slate-800">
              {t("student_injury_detail_photo")}
            </h2>
          </div>
          <a href={imageUrl} target="_blank" rel="noreferrer" className="block bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={t("student_injury_detail_photo")}
              className="max-h-80 w-full object-contain"
            />
          </a>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xs">
        {statusLabel ? (
          <DetailRow
            icon={
              isApproved ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : isRejected ? (
                <XCircle className="size-4 text-rose-600" />
              ) : (
                <Clock3 className="size-4 text-orange-600" />
              )
            }
            label={t("student_injury_detail_status")}
            value={statusLabel}
          />
        ) : null}
        {submittedAt ? (
          <DetailRow
            icon={<CalendarDays className="size-4" />}
            label={t("student_injury_detail_submitted_at")}
            value={submittedAt}
          />
        ) : null}
        {reviewedAt ? (
          <DetailRow
            icon={<CheckCircle2 className="size-4" />}
            label={t("student_injury_detail_reviewed_at")}
            value={reviewedAt}
          />
        ) : null}
        {reviewerName ? (
          <DetailRow
            icon={<UserRound className="size-4" />}
            label={t("student_injury_detail_reviewer")}
            value={reviewerName}
          />
        ) : null}
      </section>

      {injury.review_note?.trim() ? (
        <section className="rounded-2xl border border-sky-100 bg-sky-50 p-4 text-sky-950 shadow-2xs sm:p-5">
          <div className="mb-2 flex items-center gap-2">
            <MessageSquareText className="size-4 text-sky-600" />
            <h2 className="text-xs font-bold text-sky-900">
              {t("student_injury_detail_review_note")}
            </h2>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
            {injury.review_note}
          </p>
        </section>
      ) : null}
    </DetailShell>
  );
}

function DetailShell({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-28 font-sans text-slate-800 select-none">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-100 bg-white px-5 pt-7 pb-4 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-2xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-4.5" />
        </button>
        <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h1>
      </header>

      <main className="mx-auto w-full max-w-xl space-y-4 px-4 pt-5 sm:px-5">{children}</main>
      <MobileDock />
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 last:border-b-0 sm:px-5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
