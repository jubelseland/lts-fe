"use client";

import { useState } from "react";
import {
  AlertCircle,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PdfPagesPreview } from "@/components/media/pdf-pages-preview";
import type { StudentDocumentDetailView } from "@/lib/api/students/student-documents.adapter";
import { useRemoteBlobUrl } from "@/lib/media/use-remote-blob-url";
import { useTranslation } from "@/store/i18n-store";

interface DocumentDetailSheetProps {
  detail: StudentDocumentDetailView | null;
  isLoading: boolean;
  error: string | null;
  isDownloading: boolean;
  onClose: () => void;
  onRetry: () => void;
  onDownload: () => void;
}

export function DocumentDetailSheet({
  detail,
  isLoading,
  error,
  isDownloading,
  onClose,
  onRetry,
  onDownload,
}: DocumentDetailSheetProps) {
  const { lang, t } = useTranslation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isImage = detail?.mimeType?.startsWith("image/") ?? false;

  return (
    <BottomSheet
      open
      onClose={onClose}
      labelledBy="student-document-detail-title"
      fullScreen={isFullscreen}
      className={`overflow-hidden transition-[height,border-radius] duration-300 ease-out ${isFullscreen ? "h-dvh rounded-none border-0" : ""}`}
    >
      <div className="pr-10">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
          {t("profile_documents_kicker")}
        </p>
        <h2 id="student-document-detail-title" className="mt-1 text-xl font-black tracking-tight text-slate-900">
          {detail?.label ?? t("profile_documents_detail_title")}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {t("profile_documents_detail_desc")}
        </p>
      </div>

      {isLoading ? (
        <DocumentDetailSkeleton label={t("profile_documents_detail_loading")} />
      ) : error ? (
        <div className="mt-5 rounded-2xl border border-rose-100 bg-rose-50/70 p-4" role="alert">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <strong className="block text-sm font-extrabold text-rose-900">
                {t("profile_documents_detail_error_title")}
              </strong>
              <p className="mt-1 text-xs leading-relaxed text-rose-700">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-rose-700 shadow-sm transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-rose-500/25"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                {t("profile_documents_detail_retry")}
              </button>
            </div>
          </div>
        </div>
      ) : detail ? (
        <div className="mt-5 space-y-4">
          {detail.filePath ? (
            <DocumentPreview
              detail={detail}
              isImage={isImage}
              isFullscreen={isFullscreen}
              previewLabel={t("profile_documents_preview_label")}
              previewHint={t("profile_documents_preview_hint")}
              onToggleFullscreen={() => setIsFullscreen((current) => !current)}
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-100">
                  {isImage ? <ImageIcon className="size-5" aria-hidden="true" /> : <FileText className="size-5" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block text-sm font-extrabold text-slate-800">
                    {t("profile_documents_pdf_preview")}
                  </strong>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {t("profile_documents_pdf_preview_desc")}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!isFullscreen && <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-100 bg-white">
            <DetailField
              className="col-span-2"
              label={t("profile_documents_file_name")}
              value={detail.originalName || "-"}
            />
            <DetailField label={t("profile_documents_file_type")} value={detail.mimeType || "-"} />
            <DetailField label={t("profile_documents_file_size")} value={formatFileSize(detail.fileSize)} />
            <DetailField
              className="col-span-2"
              label={t("profile_documents_uploaded_at")}
              value={formatUploadedAt(detail.createdAt, lang)}
            />
          </dl>}

          <DocumentDownloadButton
            isDownloading={isDownloading}
            label={isDownloading ? t("profile_documents_downloading") : t("profile_documents_download")}
            onDownload={onDownload}
          />
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4" role="alert">
          <strong className="block text-sm font-extrabold text-slate-800">
            {t("profile_documents_detail_error_title")}
          </strong>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{t("profile_documents_detail_error")}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {t("profile_documents_detail_retry")}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}

function DocumentPreview({
  detail,
  isImage,
  isFullscreen,
  previewLabel,
  previewHint,
  onToggleFullscreen,
}: {
  detail: StudentDocumentDetailView;
  isImage: boolean;
  isFullscreen: boolean;
  previewLabel: string;
  previewHint: string;
  onToggleFullscreen: () => void;
}) {
  const file = useRemoteBlobUrl(detail.filePath);
  const status = file.loading
    ? "loading"
    : file.error || !file.url
      ? "error"
      : "ready";

  return (
    <div className="space-y-2">
      <div
        className={`relative overflow-auto overscroll-contain rounded-2xl border border-slate-200 bg-slate-100 p-2 shadow-inner [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${isFullscreen ? "h-[calc(100dvh-205px)]" : "h-[min(44dvh,360px)]"}`}
        aria-label={previewLabel}
      >
        {status === "loading" ? (
          <div className="flex min-h-64 flex-col items-center justify-center" role="status">
            <Loader2 className="mb-2 size-7 animate-spin text-emerald-500" aria-hidden="true" />
          </div>
        ) : null}
        {status === "error" ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <AlertCircle className="mb-2 size-8 text-rose-300" aria-hidden="true" />
            <p className="text-xs font-semibold text-slate-600">Pratinjau tidak dapat dimuat</p>
          </div>
        ) : null}
        {isImage && file.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={file.url}
            alt={detail.originalName || detail.label}
            className="h-auto min-h-full w-full rounded-xl object-contain"
          />
        ) : null}
        {!isImage && file.blob ? (
          <PdfPagesPreview
            data={file.blob}
            title={detail.originalName || detail.label}
            className="w-full rounded-xl bg-white"
          />
        ) : null}

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? "Kembalikan ukuran preview" : "Perbesar preview"}
          aria-pressed={isFullscreen}
          title={isFullscreen ? "Kembalikan ukuran" : "Perbesar preview"}
          className="absolute bottom-4 right-4 flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-slate-950/75 text-white shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-400/50 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
        >
          {isFullscreen ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}
        </button>
      </div>
      {!isFullscreen && (
        <p className="text-center text-[11px] font-medium text-slate-400">{previewHint}</p>
      )}
    </div>
  );
}

function DocumentDownloadButton({
  isDownloading,
  label,
  onDownload,
}: {
  isDownloading: boolean;
  label: string;
  onDownload: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onDownload}
      disabled={isDownloading}
      className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(5,150,105,0.2)] transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/30 disabled:cursor-wait disabled:opacity-70"
    >
      {isDownloading ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
      {label}
    </button>
  );
}

function DocumentDetailSkeleton({ label }: { label: string }) {
  return (
    <div className="mt-5 space-y-4" aria-label={label}>
      <div className="h-28 animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-14 animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
        ))}
      </div>
      <div className="h-12 animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
    </div>
  );
}

function DetailField({
  className = "",
  label,
  value,
}: {
  className?: string;
  label: string;
  value: string;
}) {
  return (
    <div className={`min-w-0 border-b border-slate-100 p-3 last:border-b-0 ${className}`}>
      <dt className="text-[10px] font-semibold text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-xs font-bold text-slate-700">{value}</dd>
    </div>
  );
}

function formatFileSize(fileSize: number | null) {
  if (!fileSize || fileSize < 1) return "-";
  if (fileSize < 1024) return `${fileSize} B`;
  if (fileSize < 1024 * 1024) return `${Math.round(fileSize / 1024)} KB`;
  return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUploadedAt(value: string | null, lang: "id" | "en") {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
