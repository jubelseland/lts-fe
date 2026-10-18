"use client";

import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquareText,
  User,
  XCircle,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

import { Button } from "@/components/ui/button";
import {
  formatIdDate,
  getInjuryCategory,
  INJURY_SEVERITY_STYLES,
  INJURY_STATUS_STYLES,
} from "@/lib/api/injuries/injuries.catalog";
import {
  useApproveInjury,
  useCoachInjuryDetail,
  useRejectInjury,
} from "@/lib/api/injuries/use-injuries";
import { useEffect } from "react";
import { useTranslation } from "@/store/i18n-store";
import { markSingleInjuryAsSeen } from "@/lib/utils/coach-notification-tracker";

export default function CoachInjuryDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: report, isLoading, isError, refetch, isFetching } = useCoachInjuryDetail(params.id);
  const approveInjury = useApproveInjury();
  const rejectInjury = useRejectInjury();

  useEffect(() => {
    if (report) {
      markSingleInjuryAsSeen(report);
    }
  }, [report]);

  const handleApprove = async () => {
    if (!report) return;
    try {
      await approveInjury.mutateAsync(report.id);
      toast.success("Laporan Cedera Disetujui", { description: report.student_name });
      router.push("/pelatih/cidera");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyetujui laporan cedera.");
    }
  };

  const handleReject = async () => {
    if (!report) return;
    try {
      await rejectInjury.mutateAsync(report.id);
      toast.success("Laporan Cedera Ditolak", { description: report.student_name });
      router.push("/pelatih/cidera");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menolak laporan cedera.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-28 font-sans text-slate-800">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-100 bg-white px-5 pb-4 pt-7 shadow-sm">
        <button
          type="button"
          onClick={() => router.push("/pelatih/cidera")}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-4" />
        </button>
        <h1 className="truncate text-base font-bold tracking-tight text-slate-900">Detail Cedera</h1>
      </header>

      <div className="mx-auto flex max-w-lg flex-col gap-4 p-5">
        {isLoading ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-xs text-slate-400 shadow-sm">
            Memuat detail cedera...
          </div>
        ) : isError || !report ? (
          <div className="rounded-2xl border border-rose-100 bg-white p-8 text-center text-slate-500 shadow-sm">
            <AlertCircle className="mx-auto mb-2 size-9 text-rose-300" />
            <p className="text-xs font-medium">Detail cedera tidak dapat dimuat.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => refetch()}
              className="mt-3 rounded-xl text-xs"
            >
              Coba Lagi
            </Button>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="size-14 rounded-full border-2 border-white shadow-sm bg-blue-50 shrink-0 flex items-center justify-center text-blue-600 font-black text-lg select-none overflow-hidden">
                  {report.student_avatar && !report.student_avatar.includes("agim.png") ? (
                    <img
                      src={toPwaMediaUrl(report.student_avatar)}
                      alt={report.student_name}
                      className="size-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span>{(report.student_name || "S").charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-slate-900">{report.student_name}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1"><User className="size-3" />{report.student_class}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><CalendarDays className="size-3" />{formatIdDate(report.occurred_on)}</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{getInjuryCategory(report.category_id).icon}</span>
                  <h2 className="text-sm font-bold text-slate-900">{t(getInjuryCategory(report.category_id).labelKey)}</h2>
                </div>
                <span className={`rounded-lg border px-2 py-1 text-[9px] font-black uppercase tracking-wider ${INJURY_SEVERITY_STYLES[report.severity]}`}>
                  {t(`student_injury_sev_${report.severity}`)}
                </span>
              </div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-800">
                <MessageSquareText className="size-4 text-sky-600" />
                Kronologi Cedera
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{report.description}</p>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                {report.status === "reviewed" || report.status === "recovered" ? (
                  <CheckCircle2 className="size-4 text-emerald-600" />
                ) : report.status === "rejected" ? (
                  <XCircle className="size-4 text-rose-600" />
                ) : (
                  <Clock3 className="size-4 text-orange-600" />
                )}
                <span className="text-xs font-semibold text-slate-500">Status</span>
                <span className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${INJURY_STATUS_STYLES[report.status]}`}>
                  {report.status === "reviewed" || report.status === "recovered" ? (
                    <CheckCircle2 className="size-3" />
                  ) : report.status === "rejected" ? (
                    <XCircle className="size-3" />
                  ) : (
                    <Clock3 className="size-3" />
                  )}
                  <span>{report.status === "reviewed" ? "Disetujui" : report.status === "rejected" ? "Ditolak" : "Menunggu"}</span>
                </span>
              </div>
              <div className="flex items-center gap-3 p-4">
                <CalendarDays className="size-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-500">Diajukan</span>
                <span className="ml-auto text-xs font-bold text-slate-800">
                  {formatIdDate(report.created_at.slice(0, 10))}
                </span>
              </div>
            </section>

            {report.recommendation?.note ? (
              <section className="rounded-2xl border border-sky-100 bg-sky-50 p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-sky-900">
                  <CheckCircle2 className="size-4 text-sky-600" />
                  Catatan Persetujuan Pelatih
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{report.recommendation.note}</p>
              </section>
            ) : null}

            {report.status === "pending" ? (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  onClick={handleApprove}
                  disabled={approveInjury.isPending || rejectInjury.isPending}
                  className="h-11 rounded-xl bg-[#C91D2E] text-xs font-bold text-white hover:bg-[#b01826]"
                >
                  {approveInjury.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                  Setujui
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReject}
                  disabled={approveInjury.isPending || rejectInjury.isPending}
                  className="h-11 rounded-xl border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  {rejectInjury.isPending ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                  Tolak
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
