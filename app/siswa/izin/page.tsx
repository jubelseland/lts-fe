"use client";

import { useRef } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  CalendarRange,
  Check,
  CircleX,
  FileCheck2,
  FileText,
  HeartPulse,
  Info,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { IzinCard } from "@/components/cards/IzinCard";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getLeaveDuration, getLeaveKind } from "@/lib/api/leaves/leaves.catalog";
import { createLeaveIdempotencyKey } from "@/lib/api/leaves/leaves.service";
import {
  leaveAttachmentFileSchema,
  leaveFormSchema,
} from "@/lib/api/leaves/leaves.schemas";
import { useCreateLeave, useStudentLeaves } from "@/lib/api/leaves/use-leaves";
import { useLeaveFormStore } from "@/store/leave-form-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";
import { LeaveAttachmentSheet } from "./_components/leave-attachment-sheet";

function HistorySkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="animate-pulse rounded-[22px] border border-slate-100 bg-white p-5">
          <div className="h-5 w-28 rounded-full bg-slate-100" />
          <div className="mt-4 h-4 w-52 rounded bg-slate-100" />
          <div className="mt-2 h-3 w-full rounded bg-slate-100" />
          <div className="mt-5 h-10 rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

const IMAGE_TARGET_BYTES = 1.8 * 1024 * 1024;

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function canvasToBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });
}

async function optimizeAttachment(file: File) {
  if (!file.type.startsWith("image/") || file.size <= IMAGE_TARGET_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  const maxDimension = 1920;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let optimized: Blob | null = null;
  for (const quality of [0.86, 0.76, 0.66, 0.56]) {
    optimized = await canvasToBlob(canvas, quality);
    if (optimized && optimized.size <= IMAGE_TARGET_BYTES) break;
  }

  if (!optimized || optimized.size >= file.size) return file;
  const baseName = file.name.replace(/\.[^.]+$/, "") || "bukti-izin";
  return new File([optimized], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

export default function StudentLeaveRequestPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const {
    view,
    kind,
    startDate,
    endDate,
    reason,
    attachment,
    errors,
    previewLeaveId,
    openForm,
    closeForm,
    setKind,
    setStartDate,
    setEndDate,
    setReason,
    setAttachment,
    setErrors,
    openPreview,
    closePreview,
  } = useLeaveFormStore();
  const {
    data: records = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useStudentLeaves(user?.id);
  const createLeave = useCreateLeave();
  const submitAttemptRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const sakitCount = records
    .filter((record) => getLeaveKind(record) === "SAKIT")
    .reduce((total, record) => total + getLeaveDuration(record), 0);
  const izinCount = records
    .filter((record) => getLeaveKind(record) === "IZIN")
    .reduce((total, record) => total + getLeaveDuration(record), 0);
  const previewSummary = records.find((record) => record.id === previewLeaveId);

  const handleBack = () => {
    if (view === "form") {
      closeForm();
      return;
    }
    router.push("/siswa/dashboard");
  };

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
      const message = t("student_leave_attachment_type_error");
      setErrors({ ...errors, attachment: message });
      event.target.value = "";
      toast.error(t("student_leave_attachment_invalid"), { description: message });
      return;
    }

    let preparedFile = file;
    try {
      preparedFile = await optimizeAttachment(file);
    } catch {
      preparedFile = file;
    }

    const parsed = leaveAttachmentFileSchema.safeParse(preparedFile);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      setErrors({ ...errors, attachment: message });
      event.target.value = "";
      toast.error(t("student_leave_attachment_invalid"), { description: message });
      return;
    }

    setAttachment(parsed.data);
    toast.success(
      preparedFile.size < file.size
        ? t("student_leave_attachment_optimized")
        : t("student_leave_attachment_ready"),
      { description: `${parsed.data.name} · ${formatFileSize(parsed.data.size)}` },
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let submitAttachment = attachment;
    if (attachment?.type.startsWith("image/") && attachment.size > IMAGE_TARGET_BYTES) {
      try {
        submitAttachment = await optimizeAttachment(attachment);
        if (submitAttachment !== attachment) setAttachment(submitAttachment);
      } catch {
        submitAttachment = attachment;
      }
    }

    const parsed = leaveFormSchema.safeParse({
      kind,
      start_date: startDate,
      end_date: endDate,
      reason,
      attachment: submitAttachment,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const nextErrors = {
        start_date: fieldErrors.start_date?.[0],
        end_date: fieldErrors.end_date?.[0],
        reason: fieldErrors.reason?.[0],
        attachment: fieldErrors.attachment?.[0],
      };
      setErrors(nextErrors);
      toast.error(t("student_leave_form_incomplete"), {
        description:
          nextErrors.start_date ||
          nextErrors.end_date ||
          nextErrors.reason ||
          nextErrors.attachment,
      });
      return;
    }

    const submitPayload = {
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      reason: parsed.data.reason,
      attachment: parsed.data.attachment,
    };
    const attachmentFingerprint = submitPayload.attachment
      ? `${submitPayload.attachment.name}:${submitPayload.attachment.size}:${submitPayload.attachment.lastModified}`
      : "none";
    const fingerprint = [
      kind,
      submitPayload.start_date,
      submitPayload.end_date,
      submitPayload.reason,
      attachmentFingerprint,
    ].join("|");
    const previousAttempt = submitAttemptRef.current;
    const idempotencyKey = previousAttempt?.fingerprint === fingerprint
      ? previousAttempt.key
      : createLeaveIdempotencyKey();
    submitAttemptRef.current = { fingerprint, key: idempotencyKey };

    try {
      await createLeave.mutateAsync({ payload: submitPayload, idempotencyKey });
      submitAttemptRef.current = null;
      closeForm();
      toast.success(t("student_leave_toast_success"), {
        description: t("student_leave_submit_success_desc"),
        duration: 3500,
      });
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : "";
      const apiError = error as Error & {
        data?: { error_code?: unknown; message?: unknown };
      };
      const errorCode = typeof apiError.data?.error_code === "string" ? apiError.data.error_code : "";
      const apiMessage = typeof apiError.data?.message === "string" ? apiError.data.message : "";
      const isDailyLimit = errorCode === "LEAVE_DAILY_LIMIT" || /sudah mengajukan izin hari ini/i.test(rawMessage);
      let title = t("student_leave_submit_error");
      let description = rawMessage || undefined;

      if (isDailyLimit) {
        title = t("student_leave_daily_limit_title");
        description = apiMessage || rawMessage || t("student_leave_daily_limit_desc");
      } else if (/idempotency(?:[- ]?key)?|header.*wajib|header.*required/i.test(rawMessage)) {
        description = t("student_leave_submit_retry");
      } else if (/attachment failed to upload/i.test(rawMessage)) {
        description = t("student_leave_upload_rejected");
      } else if (/student\.\s*[0-9a-f]{8,}(?:-[0-9a-f]{4,}){1,}/i.test(rawMessage)) {
        description = t("student_leave_submit_validation_error");
      }

      toast.error(title, { description });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-28 font-sans text-slate-800 select-none">
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/95 px-5 pt-7 pb-4 shadow-2xs backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-xl items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
            aria-label={t("student_leave_back")}
          >
            <ArrowLeft className="size-4.5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-[0.18em] text-sky-600">
              {view === "list" ? t("student_leave_header_eyebrow") : t("student_leave_form_eyebrow")}
            </p>
            <h1 className="truncate text-base font-black tracking-tight text-slate-950 sm:text-lg">
              {view === "list" ? t("student_leave_title_list") : t("student_leave_title_form")}
            </h1>
          </div>
        </div>
      </header>

      {view === "list" ? (
        <main className="mx-auto w-full max-w-xl space-y-5 px-4 pt-5 sm:px-5">
          <section aria-label={t("student_leave_summary_label")} className="grid grid-cols-3 gap-2 sm:gap-2.5">
            {[
              { label: t("leave_type_sick"), value: sakitCount, icon: HeartPulse, style: "bg-rose-50 text-rose-500" },
              { label: t("leave_type_permit"), value: izinCount, icon: FileText, style: "bg-amber-50 text-amber-600" },
              { label: t("leave_type_alpha"), value: 0, icon: CircleX, style: "bg-rose-50 text-rose-500" },
            ].map((stat) => (
              <div key={stat.label} className="flex min-h-[82px] items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_5px_18px_rgba(15,23,42,0.04)] sm:min-h-[88px] sm:gap-2.5 sm:p-3">
                <div className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${stat.style}`}>
                  <stat.icon className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <strong className="flex items-baseline gap-1 text-lg font-black leading-none text-slate-950 sm:text-xl">
                    {stat.value}
                    <span className="text-[9px] font-bold lowercase tracking-normal text-slate-400">{t("student_leave_summary_days")}</span>
                  </strong>
                  <span className="mt-1 block truncate text-[8px] font-black uppercase tracking-[0.12em] text-slate-400 sm:text-[9px]">{stat.label}</span>
                </div>
              </div>
            ))}
          </section>

          <button
            type="button"
            onClick={openForm}
            className="group relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-[24px] border border-slate-800 bg-slate-950 p-5 text-left text-white shadow-[0_16px_36px_rgba(15,23,42,0.18)] transition-transform focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/40 active:scale-[0.99]"
          >
            <div className="relative z-10 pr-4">
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.15em] text-sky-300">
                <ShieldCheck className="size-3" aria-hidden="true" />
                {t("student_leave_apply_badge")}
              </span>
              <h2 className="text-[15px] font-black tracking-tight">{t("student_leave_apply_btn")}</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{t("student_leave_apply_desc")}</p>
            </div>
            <div className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-950 shadow-lg transition-transform group-hover:rotate-3 group-hover:scale-105">
              <Plus className="size-5" aria-hidden="true" />
            </div>
            <CalendarRange className="absolute -right-5 -bottom-7 size-32 rotate-[-12deg] text-white/[0.035]" aria-hidden="true" />
          </button>

          <section>
            <div className="mb-3 flex items-end justify-between px-1">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.16em] text-sky-600">{t("student_leave_history_eyebrow")}</p>
                <h2 className="mt-0.5 text-sm font-black text-slate-900">{t("student_leave_history_title")}</h2>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                {records.length} {t("student_leave_history_archive")}
              </span>
            </div>

            {isLoading ? (
              <HistorySkeleton />
            ) : isError ? (
              <div className="rounded-[22px] border border-rose-100 bg-white p-7 text-center shadow-sm">
                <AlertCircle className="mx-auto mb-3 size-9 text-rose-300" aria-hidden="true" />
                <p className="text-xs font-bold text-slate-700">{t("student_leave_load_error")}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isFetching}
                  onClick={() => void refetch()}
                  className="mt-4 rounded-xl"
                >
                  <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
                  {t("student_leave_retry")}
                </Button>
              </div>
            ) : records.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-slate-200 bg-white px-7 py-10 text-center">
                <FileCheck2 className="mx-auto mb-3 size-10 text-slate-300" aria-hidden="true" />
                <p className="text-xs font-bold text-slate-600">{t("student_leave_history_empty")}</p>
                <p className="mx-auto mt-1 max-w-xs text-[11px] leading-relaxed text-slate-400">{t("student_leave_history_empty_desc")}</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {records.map((record) => (
                  <IzinCard key={record.id} data={record} onPreviewImage={openPreview} />
                ))}
              </div>
            )}
          </section>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-xl space-y-5 px-4 pt-5 sm:px-5">
          <div className="flex gap-3 rounded-[22px] border border-sky-100 bg-sky-50 p-4 shadow-[0_6px_20px_rgba(14,165,233,0.06)]">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
              <Info className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-xs font-black text-sky-950">{t("student_leave_form_broadcast_title")}</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                {t("student_leave_form_broadcast_desc1")} <strong className="font-bold text-slate-800">{t("student_leave_form_broadcast_desc2")}</strong> {t("student_leave_form_broadcast_desc3")}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <fieldset className="space-y-2">
              <legend className="px-1 text-[11px] font-black text-slate-700">{t("student_leave_form_cat_label")}</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {([
                  { value: "SAKIT" as const, title: t("leave_type_sick"), description: t("student_leave_form_cat_sick_desc"), icon: HeartPulse },
                  { value: "IZIN" as const, title: t("leave_type_permit"), description: t("student_leave_form_cat_permit_desc"), icon: FileText },
                ]).map((option) => {
                  const selected = kind === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setKind(option.value);
                        if (option.value === "IZIN") setAttachment(null);
                      }}
                      className={`relative flex min-h-24 cursor-pointer flex-col items-start justify-between overflow-hidden rounded-[20px] border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 ${
                        selected
                          ? "border-slate-950 bg-slate-950 text-white shadow-lg shadow-slate-950/10"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <option.icon className={`size-5 ${option.value === "SAKIT" ? (selected ? "text-rose-300" : "text-rose-400") : (selected ? "text-sky-300" : "text-slate-400")}`} aria-hidden="true" />
                      <span>
                        <strong className="block text-sm font-black">{option.title}</strong>
                        <span className={`mt-0.5 block text-[9px] font-bold uppercase tracking-[0.1em] ${selected ? "text-slate-300" : "text-slate-400"}`}>{option.description}</span>
                      </span>
                      {selected ? <Check className="absolute top-3 right-3 size-4 text-sky-300" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <legend className="px-2 text-[10px] font-black uppercase tracking-[0.14em] text-sky-600">{t("student_leave_date_window")}</legend>
              <div className="grid grid-cols-1 gap-3">
                <div className="min-w-0 space-y-2">
                  <Label htmlFor="leave-start-date">{t("student_leave_form_date_from")}</Label>
                  <DatePicker
                    id="leave-start-date"
                    value={startDate}
                    onChange={setStartDate}
                    invalid={Boolean(errors.start_date)}
                    describedBy={errors.start_date ? "leave-start-error" : undefined}
                  />
                </div>
                <div className="min-w-0 space-y-2">
                  <Label htmlFor="leave-end-date">{t("student_leave_form_date_to")}</Label>
                  <DatePicker
                    id="leave-end-date"
                    value={endDate}
                    min={startDate}
                    onChange={setEndDate}
                    invalid={Boolean(errors.end_date)}
                    describedBy={errors.end_date ? "leave-end-error" : undefined}
                  />
                </div>
              </div>
              {errors.start_date ? <p id="leave-start-error" className="mt-2 text-[11px] font-semibold text-rose-600">{errors.start_date}</p> : null}
              {errors.end_date ? <p id="leave-end-error" className="mt-2 text-[11px] font-semibold text-rose-600">{errors.end_date}</p> : null}
            </fieldset>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <Label htmlFor="leave-reason">{t("student_leave_form_reason")}</Label>
                <span className="text-[10px] font-semibold text-slate-400">{reason.length}/500</span>
              </div>
              <Textarea
                id="leave-reason"
                rows={5}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                aria-invalid={Boolean(errors.reason)}
                aria-describedby={errors.reason ? "leave-reason-error" : undefined}
                placeholder={kind === "SAKIT" ? t("student_leave_form_reason_ph_sick") : t("student_leave_form_reason_ph_permit")}
                className={`min-h-32 rounded-[20px] bg-white p-4 text-xs leading-relaxed shadow-[0_8px_28px_rgba(15,23,42,0.04)] ${errors.reason ? "border-rose-400 ring-3 ring-rose-100" : "border-slate-200"}`}
              />
              {errors.reason ? <p id="leave-reason-error" className="px-1 text-[11px] font-semibold text-rose-600">{errors.reason}</p> : null}
            </div>

            {kind === "SAKIT" ? <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <Label htmlFor="leave-attachment">{t("student_leave_form_doc_label")}</Label>
                <span className="text-[10px] font-semibold text-slate-400">{t("student_leave_attachment_required")} · JPG, PNG, PDF · 2 MB</span>
              </div>
              <input key={kind} id="leave-attachment" type="file" accept="image/jpeg,image/png,application/pdf" onChange={handleFileSelect} className="sr-only" />
              {attachment ? (
                <div className="flex items-center gap-3 rounded-[20px] border border-emerald-200 bg-emerald-50 p-3.5">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                    <Paperclip className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-black text-emerald-950">{attachment.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                      <Check className="size-3" aria-hidden="true" /> {t("student_leave_form_doc_ready")} · {formatFileSize(attachment.size)}
                    </p>
                  </div>
                  <label htmlFor="leave-attachment" className="cursor-pointer rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[10px] font-black text-emerald-800 transition-colors hover:bg-emerald-100">
                    {t("student_leave_form_doc_change")}
                  </label>
                </div>
              ) : (
                <label
                  htmlFor="leave-attachment"
                  className={`group flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed bg-white px-6 text-center transition-colors hover:border-sky-300 hover:bg-sky-50/40 ${errors.attachment ? "border-rose-300 bg-rose-50/30" : "border-slate-200"}`}
                >
                  <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 shadow-sm transition-transform group-hover:-translate-y-1">
                    <UploadCloud className="size-6" aria-hidden="true" />
                  </div>
                  <strong className="text-xs font-black text-slate-800">{t("student_leave_form_doc_tap")}</strong>
                  <span className="mt-1 text-[10px] leading-relaxed text-slate-400">{t("student_leave_form_doc_hint")}</span>
                </label>
              )}
              {errors.attachment ? <p className="px-1 text-[11px] font-semibold text-rose-600">{errors.attachment}</p> : null}
            </div> : null}

            <Button type="submit" disabled={createLeave.isPending} className="h-12 w-full rounded-2xl text-xs font-black shadow-lg shadow-slate-950/15">
              {createLeave.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
              {createLeave.isPending ? t("student_leave_form_submitting") : t("student_leave_form_submit")}
            </Button>
          </form>
        </main>
      )}

      <LeaveAttachmentSheet
        open={Boolean(previewLeaveId)}
        leaveId={previewLeaveId}
        summary={previewSummary}
        onClose={closePreview}
      />
      <MobileDock />
    </div>
  );
}
