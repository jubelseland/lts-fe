"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  FileImage,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PdfPagesPreview } from "@/components/media/pdf-pages-preview";
import {
  formatLeaveCreatedAt,
  getLeaveAttachmentName,
  getLeaveAttachmentPreviewUrl,
  getLeaveKind,
  getLeaveStatus,
  isLeaveAttachmentPdf,
} from "@/lib/api/leaves/leaves.catalog";
import type { StudentLeave } from "@/lib/api/leaves/leaves.schemas";
import { useStudentLeave } from "@/lib/api/leaves/use-leaves";
import { useRemoteBlobUrl } from "@/lib/media/use-remote-blob-url";
import { useTranslation } from "@/store/i18n-store";

interface LeaveAttachmentSheetProps {
  open: boolean;
  leaveId: string | null;
  summary?: StudentLeave;
  onClose: () => void;
}

function mergeLeave(summary?: StudentLeave, detail?: StudentLeave | null) {
  if (!summary) return detail ?? null;
  if (!detail) return summary;
  return {
    ...summary,
    ...detail,
    // Detail responses can omit/null attachment metadata even when the list
    // response already contains a valid signed URL.
    attachment: detail.attachment ?? summary.attachment,
    attachment_url: detail.attachment_url ?? summary.attachment_url,
    attachment_path: detail.attachment_path ?? summary.attachment_path,
    attachment_name: detail.attachment_name ?? summary.attachment_name,
    original_name: detail.original_name ?? summary.original_name,
    mime_type: detail.mime_type ?? summary.mime_type,
  } satisfies StudentLeave;
}

function AttachmentPreview({ leave, url }: { leave: StudentLeave; url: string }) {
  const { t } = useTranslation();
  const file = useRemoteBlobUrl(url);
  const imageReady = !file.loading && !file.error && Boolean(file.url);

  if (isLeaveAttachmentPdf(leave)) {
    return (
      <div className="relative max-h-[48dvh] min-h-80 overflow-auto bg-white rounded-xl">
        {file.loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center" role="status">
            <Loader2 className="mb-2 size-7 animate-spin text-sky-500" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-500">{t("student_leave_attachment_loading")}</span>
          </div>
        ) : null}
        {file.error || (!file.loading && !file.blob) ? (
          <div className="flex min-h-80 flex-col items-center justify-center px-8 text-center">
            <AlertCircle className="mb-2 size-9 text-rose-300" aria-hidden="true" />
            <span className="text-xs font-semibold text-slate-600">{t("student_leave_attachment_preview_error")}</span>
          </div>
        ) : null}
        {file.blob ? (
          <PdfPagesPreview
            data={file.blob}
            title={getLeaveAttachmentName(leave)}
            className="w-full bg-white"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-72 items-center justify-center bg-slate-100">
      {file.loading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center" role="status">
          <Loader2 className="mb-2 size-7 animate-spin text-sky-500" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-500">{t("student_leave_attachment_loading")}</span>
        </div>
      ) : null}
      {file.error || (!file.loading && !file.url) ? (
        <div className="flex flex-col items-center px-8 text-center">
          <AlertCircle className="mb-2 size-9 text-rose-300" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-600">{t("student_leave_attachment_preview_error")}</span>
        </div>
      ) : null}
      {file.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={file.url}
          alt={getLeaveAttachmentName(leave)}
          className={`max-h-[50dvh] min-h-72 w-full object-contain transition-opacity ${
            imageReady ? "opacity-100" : "absolute opacity-0"
          }`}
        />
      ) : null}
    </div>
  );
}

export function LeaveAttachmentSheet({ open, leaveId, summary, onClose }: LeaveAttachmentSheetProps) {
  const { t, lang } = useTranslation();
  const { data: detail, isLoading, isFetching, isError, isPlaceholderData, refetch } =
    useStudentLeave(leaveId);
  const leave = mergeLeave(summary, detail);
  const attachmentPreviewUrl = !isPlaceholderData && leave ? getLeaveAttachmentPreviewUrl(leave) : null;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      labelledBy="leave-attachment-title"
      className="max-h-[88dvh]"
    >
      <div className="max-h-[calc(88dvh-3rem)] overflow-y-auto overscroll-contain pb-[max(0px,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {leave ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 pr-11">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <FileImage className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-sky-600">
                  {getLeaveKind(leave) === "SAKIT" ? t("leave_type_sick") : t("leave_type_permit")}
                </p>
                <h2 id="leave-attachment-title" className="sr-only">
                  {t("student_leave_attachment_title")}
                </h2>
                <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  <span>{t("student_leave_submitted_at")}{" "}{formatLeaveCreatedAt(leave.created_at, lang)}</span>
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-slate-100 shadow-inner">
              {isLoading || isPlaceholderData ? (
                <div className="flex min-h-72 flex-col items-center justify-center" role="status">
                  <Loader2 className="mb-3 size-8 animate-spin text-sky-500" aria-hidden="true" />
                  <p className="text-xs font-semibold text-slate-500">{t("student_leave_attachment_loading")}</p>
                </div>
              ) : isError ? (
                <div className="flex min-h-72 flex-col items-center justify-center px-8 text-center">
                  <AlertCircle className="mb-3 size-10 text-rose-300" aria-hidden="true" />
                  <p className="text-xs font-semibold text-slate-600">{t("student_leave_attachment_load_error")}</p>
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-60"
                  >
                    <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
                    {t("student_leave_retry")}
                  </button>
                </div>
              ) : attachmentPreviewUrl ? (
                <AttachmentPreview leave={leave} url={attachmentPreviewUrl} />
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center px-8 text-center">
                  <FileText className="mb-3 size-10 text-slate-300" aria-hidden="true" />
                  <p className="text-xs font-semibold leading-relaxed text-slate-500">{t("student_leave_attachment_unavailable")}</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3">
              <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                {t("student_leave_form_reason")}
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-700">
                {leave.reason || t("student_leave_reason_unavailable")}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-[11px]">
              <span className="font-medium text-slate-500">{t("student_leave_modal_status")}</span>
              <span className="flex items-center gap-1.5 text-right font-bold text-emerald-700">
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                {getLeaveStatus(leave) === "approved"
                  ? t("student_leave_modal_verified")
                  : t("student_leave_attachment_archived")}
              </span>
            </div>

            {attachmentPreviewUrl ? (
              <a
                href={attachmentPreviewUrl}
                target="_blank"
                rel="noreferrer"
                download={getLeaveAttachmentName(leave)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 text-xs font-bold text-white shadow-lg shadow-slate-950/15 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30"
              >
                <Download className="size-4 text-sky-400" aria-hidden="true" />
                {t("student_leave_modal_download")}
              </a>
            ) : null}
          </div>
        ) : isError ? (
          <div className="py-10 text-center">
            <h2 id="leave-attachment-title" className="text-base font-bold text-slate-900">
              {t("student_leave_attachment_load_error")}
            </h2>
          </div>
        ) : (
          <div className="min-h-72 animate-pulse space-y-4" role="status">
            <h2 id="leave-attachment-title" className="sr-only">{t("student_leave_attachment_loading")}</h2>
            <div className="h-12 w-3/4 rounded-2xl bg-slate-100" />
            <div className="h-64 rounded-3xl bg-slate-100" />
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
