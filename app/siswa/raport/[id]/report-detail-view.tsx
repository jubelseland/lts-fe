"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { getReportDateRangeLabel, getReportTitle } from "@/lib/api/reports/reports.catalog";
import type { StudentReportDownload } from "@/lib/api/reports/reports.service";
import {
  useDownloadStudentReport,
  useStudentReport,
  useStudentReports,
} from "@/lib/api/reports/use-reports";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";
import { AttendanceSummaryCard } from "../_components/attendance-summary-card";
import { ReportFilePreview } from "../_components/report-file-preview";
import { SummaryPeriodDropdown } from "../_components/summary-period-dropdown";
import {
  DEFAULT_ATTENDANCE_SUMMARY_TYPE,
  getAttendanceRangeFromReport,
  type AttendanceSummaryType,
} from "../_utils/attendance-period";
import { getReportPreviewUrl, mergeReportDetail } from "../_utils/report-preview";
import { useAttendanceRangeSummary } from "../_utils/use-attendance-range-summary";

function saveReportFile(file: StudentReportDownload) {
  const objectUrl = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function ReportDetailView({ reportId }: { reportId: string }) {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const storedUser = usePwaUserStore((state) => state.user);
  const [summaryType, setSummaryType] = useState<AttendanceSummaryType>(
    DEFAULT_ATTENDANCE_SUMMARY_TYPE,
  );
  const { data: reports = [] } = useStudentReports(storedUser?.id);
  const {
    data: detailReport,
    isLoading,
    isFetching,
    isError,
    isPlaceholderData,
    refetch,
  } = useStudentReport(reportId);
  const summaryReport = reports.find((report) => report.id === reportId);
  const report = mergeReportDetail(summaryReport, detailReport);
  const attendanceRange = useMemo(
    () => getAttendanceRangeFromReport(summaryType, report),
    [
      report?.training_period?.end_date,
      report?.training_period?.start_date,
      summaryType,
    ],
  );
  const {
    chart: attendanceChart,
    isPending: isSummaryPending,
    isError: isSummaryError,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useAttendanceRangeSummary(attendanceRange, Boolean(report));
  const downloadReport = useDownloadStudentReport();
  const previewUrl = !isPlaceholderData ? getReportPreviewUrl(detailReport) : null;

  const handleBack = () => router.push("/siswa/raport");

  const handleDownload = async () => {
    if (!report) return;

    try {
      const reportFile = await downloadReport.mutateAsync({
        reportId: report.id,
        originalName: report.original_name,
      });
      saveReportFile(reportFile);
      toast.success(t("student_raport_download_success"), {
        description: reportFile.fileName,
      });
    } catch (error) {
      toast.error(t("student_raport_download_error"), {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <div className="flex min-h-dvh select-none flex-col bg-slate-50 pb-28 font-sans text-slate-800">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 pt-7 pb-4 shadow-xs">
        <div className="flex min-w-0 items-center">
          <button
            type="button"
            onClick={handleBack}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
            aria-label={t("student_raport_back")}
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <h1 className="ml-3.5 truncate text-lg font-bold text-slate-900">
            {t("student_raport_title")}
          </h1>
        </div>
        {report ? (
          <SummaryPeriodDropdown value={summaryType} onChange={setSummaryType} />
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-lg space-y-5 p-5">
        {!report && isLoading ? (
          <div className="space-y-5" aria-hidden="true">
            <div className="h-16 animate-pulse rounded-3xl bg-slate-200/80" />
            <div className="h-80 animate-pulse rounded-[28px] bg-white" />
            <div className="h-96 animate-pulse rounded-[28px] bg-white" />
          </div>
        ) : !report && isError ? (
          <div className="flex flex-col items-center rounded-2xl border border-rose-100 bg-white p-8 text-center shadow-xs">
            <AlertCircle className="mb-3 size-9 text-rose-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">
              {t("student_raport_detail_error")}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {t("student_raport_retry")}
            </button>
          </div>
        ) : report ? (
          <>
            <AttendanceSummaryCard
              chart={attendanceChart}
              isLoading={isSummaryPending}
              isError={isSummaryError}
              isFetching={isSummaryFetching}
              onRetry={() => void refetchSummary()}
            />

            <section aria-labelledby="report-file-title" className="overflow-hidden rounded-[28px] bg-white shadow-sm">
              <div className="px-5 pt-5 pb-3">
                <p className="text-[10px] font-bold tracking-[0.16em] text-sky-600 uppercase">
                  {t("student_raport_detail_title")}
                </p>
                <h2
                  id="report-file-title"
                  className="mt-1 text-xl font-black tracking-tight text-slate-900"
                >
                  {getReportTitle(report, lang)}
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-500">
                  {getReportDateRangeLabel(report, lang)}
                </p>
                {report.original_name ? (
                  <p className="mt-1 truncate text-xs font-semibold text-slate-400">
                    {report.original_name}
                  </p>
                ) : null}
              </div>

              {isError ? (
                <div className="mx-5 mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50 p-3 text-amber-900">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold">{t("student_raport_detail_error")}</p>
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                      className="mt-1 cursor-pointer text-[11px] font-bold text-amber-800 underline underline-offset-2 disabled:opacity-60"
                    >
                      {t("student_raport_retry")}
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="bg-white">
                {(isLoading || isPlaceholderData) && !previewUrl ? (
                  <div
                    className="flex h-[46dvh] min-h-72 flex-col items-center justify-center text-center"
                    role="status"
                    aria-live="polite"
                  >
                    <Loader2 className="mb-3 size-8 animate-spin text-sky-500" aria-hidden="true" />
                    <p className="text-xs font-semibold text-slate-500">
                      {t("student_raport_preview_loading")}
                    </p>
                  </div>
                ) : previewUrl ? (
                  <ReportFilePreview
                    key={previewUrl}
                    previewUrl={previewUrl}
                    report={report}
                    alt={t("student_raport_preview_alt")}
                    loadingLabel={t("student_raport_preview_loading")}
                    errorLabel={t("student_raport_preview_error")}
                    retryLabel={t("student_raport_retry")}
                    unsupportedLabel={t("student_raport_preview_unavailable")}
                    onRetry={() => void refetch()}
                    isRetrying={isFetching}
                  />
                ) : (
                  <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                    <FileText className="mb-3 size-11 text-slate-300" aria-hidden="true" />
                    <p className="text-xs font-semibold leading-relaxed text-slate-500">
                      {t("student_raport_preview_unavailable")}
                    </p>
                  </div>
                )}
              </div>

              <div className="p-4">
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  disabled={downloadReport.isPending}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition-all hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {downloadReport.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="size-4" aria-hidden="true" />
                  )}
                  {downloadReport.isPending
                    ? t("student_raport_downloading")
                    : t("student_raport_download")}
                </button>
              </div>
            </section>
          </>
        ) : null}
      </main>

      <MobileDock />
    </div>
  );
}
