"use client";

import { AlertCircle, FileText, Loader2, RefreshCw } from "lucide-react";
import type { StudentReport } from "@/lib/api/reports/reports.schemas";
import { PdfPagesPreview } from "@/components/media/pdf-pages-preview";
import { useRemoteBlobUrl } from "@/lib/media/use-remote-blob-url";
import { getReportPreviewKind } from "../_utils/report-preview";

export function ReportFilePreview({
  previewUrl,
  report,
  alt,
  loadingLabel,
  errorLabel,
  retryLabel,
  unsupportedLabel,
  onRetry,
  isRetrying,
}: {
  previewUrl: string;
  report: StudentReport;
  alt: string;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  unsupportedLabel: string;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  const kind = getReportPreviewKind(report);
  const file = useRemoteBlobUrl(kind === "unsupported" ? null : previewUrl);
  const status = file.loading || isRetrying
    ? "loading"
    : file.error || !file.url
      ? "error"
      : "ready";

  const feedback =
    status === "loading" ? (
      <div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100 text-center"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="mb-3 size-8 animate-spin text-sky-500" aria-hidden="true" />
        <p className="text-xs font-semibold text-slate-500">{loadingLabel}</p>
      </div>
    ) : status === "error" ? (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <AlertCircle className="mb-3 size-10 text-rose-300" aria-hidden="true" />
        <p className="text-xs font-semibold text-slate-600">{errorLabel}</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`size-3.5 ${isRetrying ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {retryLabel}
        </button>
      </div>
    ) : null;

  if (kind === "image") {
    return (
      <div className="relative min-h-72 overflow-hidden bg-white">
        {feedback}
        {file.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={file.url}
            alt={alt}
            className={`max-h-[70dvh] min-h-72 w-full bg-white object-contain transition-opacity duration-200 ${
              status === "ready" ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : null}
      </div>
    );
  }

  if (kind === "pdf") {
    return (
      <div className="relative min-h-72 w-full bg-white">
        {feedback}
        {file.blob ? (
          <PdfPagesPreview
            data={file.blob}
            title={alt}
            className={`w-full bg-white transition-opacity duration-200 ${
              status === "ready" ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-h-64 flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <FileText className="mb-3 size-11 text-slate-300" aria-hidden="true" />
      <p className="text-xs font-semibold leading-relaxed text-slate-500">{unsupportedLabel}</p>
    </div>
  );
}
