"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { CideraReportCard } from "@/components/cards/CideraReportCard";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useStudentInjuries } from "@/lib/api/injuries/use-injuries";
import { sortStudentInjuriesDesc } from "@/lib/api/injuries/injuries.catalog";
import { Button } from "@/components/ui/button";

export default function StudentInjuryHistoryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const studentId = user?.id || "siswa-local";
  const { data: reports = [], isLoading, isError, refetch, isFetching } =
    useStudentInjuries(studentId);
  const sortedReports = useMemo(() => sortStudentInjuriesDesc(reports), [reports]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-28 font-sans text-slate-800 select-none">
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-2xs border-b border-slate-100 flex items-center space-x-3">
        <button
          type="button"
          onClick={() => router.push("/siswa/cidera")}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-2xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            {t("student_injury_history_title")}
          </h1>
          <p className="text-[11px] text-slate-400 font-medium">
            {t("student_injury_history_total")}: {sortedReports.length} {t("student_injury_history_archive")}
          </p>
        </div>
      </div>

      <div className="px-4 sm:px-5 pt-5 space-y-3 animate-in fade-in duration-200 max-w-xl mx-auto w-full">
        {isLoading ? (
          <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs text-xs">
            {t("student_injury_loading")}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-rose-100 bg-white p-7 text-center text-slate-500 shadow-2xs">
            <AlertCircle className="mx-auto mb-2 size-8 text-rose-300" />
            <p className="text-xs font-medium">{t("student_injury_load_error")}</p>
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
        ) : sortedReports.length === 0 ? (
          <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-medium">{t("student_injury_history_empty")}</p>
          </div>
        ) : (
          sortedReports.map((item) => (
            <CideraReportCard
              key={item.id}
              data={item}
              expanded
              onOpen={(id) => router.push(`/siswa/cidera/${encodeURIComponent(id)}`)}
            />
          ))
        )}
      </div>

      <MobileDock />
    </div>
  );
}
