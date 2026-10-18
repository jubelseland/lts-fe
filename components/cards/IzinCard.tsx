import {
  CalendarDays,
  Clock3,
  FileImage,
  FileText,
  HeartPulse,
} from "lucide-react";
import {
  formatLeaveCreatedAt,
  formatLeaveRange,
  getLeaveAttachmentUrl,
  getLeaveDuration,
  getLeaveKind,
  getLeaveStatus,
} from "@/lib/api/leaves/leaves.catalog";
import type { StudentLeave } from "@/lib/api/leaves/leaves.schemas";
import { useTranslation } from "@/store/i18n-store";

interface IzinCardProps {
  data: StudentLeave;
  onPreviewImage: (leaveId: string) => void;
}

export function IzinCard({ data, onPreviewImage }: IzinCardProps) {
  const { t, lang } = useTranslation();
  const kind = getLeaveKind(data);
  const status = getLeaveStatus(data);
  const duration = getLeaveDuration(data);
  const hasAttachment = Boolean(getLeaveAttachmentUrl(data));

  const isPending = status === "pending";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_5px_18px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-slate-300 hover:shadow-md sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0">
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.1em] ${
            kind === "SAKIT"
              ? "border-rose-200/70 bg-rose-50 text-rose-700"
              : "border-amber-200/70 bg-amber-50 text-amber-700"
          }`}
        >
          {kind === "SAKIT" ? (
            <HeartPulse className="size-3.5 text-rose-500" />
          ) : (
            <FileText className="size-3.5 text-amber-500" />
          )}
          {kind === "SAKIT" ? t("leave_type_sick") : t("leave_type_permit")}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.08em] ${
            isPending
              ? "border-amber-200/80 bg-amber-50 text-amber-700"
              : isApproved
                ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                : "border-rose-200/80 bg-rose-50 text-rose-700"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${isPending ? "animate-pulse bg-amber-500" : isApproved ? "bg-emerald-500" : "bg-rose-500"}`}
          />
          {isApproved
            ? t("leave_status_approved")
            : isRejected
              ? t("student_leave_status_rejected")
              : t("leave_card_status_pending")}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays className="size-3.5 shrink-0 text-slate-400" />
          <span className="truncate text-xs font-semibold text-slate-800">
            {formatLeaveRange(data, lang)}
          </span>
        </div>
        <span className="shrink-0 rounded-lg border border-slate-200/80 bg-white px-2 py-0.5 text-[10px] font-black text-slate-700 shadow-2xs">
          {duration} {t("leave_days")}
        </span>
      </div>

      <div className="mt-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
        <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
          <Clock3 className="size-3" aria-hidden="true" />
          <span>{t("student_leave_submitted_at")}{" "}{formatLeaveCreatedAt(data.created_at, lang)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
            {data.reason || t("student_leave_reason_unavailable")}
          </p>
          {hasAttachment ? (
            <button
              type="button"
              onClick={() => onPreviewImage(data.id)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-sky-100 bg-white px-2 py-1 text-[10px] font-bold text-sky-600 shadow-2xs transition-colors hover:border-sky-200 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
            >
              <FileImage className="size-3.5 text-sky-500" aria-hidden="true" />
              <span>{t("leave_card_view_doc")}</span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
