"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useTranslation } from "@/store/i18n-store";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import {
  ArrowLeft,
  CheckCircle2,
  CalendarDays,
  User,
  Filter,
  RefreshCw,
  Loader2,
  XCircle,
  Clock3,
  Eye,
} from "lucide-react";
import {
  formatIdDate,
  getInjuryCategory,
  INJURY_SEVERITY_STYLES,
  INJURY_STATUS_STYLES,
  sortStudentInjuriesDesc,
} from "@/lib/api/injuries/injuries.catalog";
import type { InjuryReport } from "@/lib/api/injuries/injuries.schemas";
import {
  useCoachInjuries,
  useApproveInjury,
  useRejectInjury,
} from "@/lib/api/injuries/use-injuries";
import { Button } from "@/components/ui/button";
import {
  isInjuryUnseen,
  markInjuriesAsSeen,
  markSingleInjuryAsSeen,
} from "@/lib/utils/coach-notification-tracker";
import { motion } from "framer-motion";
import { useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { CoachInjuryPagination } from "./_components/coach-injury-pagination";

const INJURY_TAB_VALUES = ["semua", "pending", "reviewed", "rejected"] as const;
type CoachInjuryTab = (typeof INJURY_TAB_VALUES)[number];
const ITEMS_PER_PAGE = 5;

function CoachInjuryCard({ report }: { report: InjuryReport }) {
  const router = useRouter();
  const { t } = useTranslation();
  const approveInjury = useApproveInjury();
  const rejectInjury = useRejectInjury();
  const category = getInjuryCategory(report.category_id);
  const isUnseen = isInjuryUnseen(report);

  const handleApprove = async () => {
    try {
      await approveInjury.mutateAsync(report.id);
      toast.success("Laporan Cedera Disetujui", {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyetujui laporan cedera.");
    }
  };

  const handleReject = async () => {
    try {
      await rejectInjury.mutateAsync(report.id);
      toast.success("Laporan Cedera Ditolak", {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menolak laporan cedera.");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm overflow-hidden relative">
      {isUnseen && (
        <div className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl shadow-sm flex items-center">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse mr-1.5" />
          BARU
        </div>
      )}

      <div className="flex items-start space-x-3 mb-4 mt-1">
        <div className="w-12 h-12 rounded-full bg-blue-50 overflow-hidden border-2 border-white shadow-sm shrink-0 flex items-center justify-center text-blue-600 font-black text-sm select-none">
          {report.student_avatar && !report.student_avatar.includes("agim.png") ? (
            <img
              src={toPwaMediaUrl(report.student_avatar)}
              alt={report.student_name}
              className="w-full h-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <span>{(report.student_name || "S").charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1 pr-10">
          <h3 className="font-bold text-sm text-slate-800">{report.student_name}</h3>
          <div className="flex items-center text-[11px] text-slate-500 font-medium mt-0.5 space-x-2">
            <span className="flex items-center">
              <User className="w-3 h-3 mr-1" /> {report.student_class}
            </span>
            <span>•</span>
            <span className="flex items-center">
              <CalendarDays className="w-3 h-3 mr-1" /> {formatIdDate(report.occurred_on)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center space-x-2">
            <span className="text-lg">{category.icon}</span>
            <span className="text-xs font-bold text-slate-700">{t(category.labelKey)}</span>
          </div>
          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border ${INJURY_SEVERITY_STYLES[report.severity]}`}>
            {t(`student_injury_sev_${report.severity}`)}
          </span>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
          {report.description}
        </p>
        <div className={`mt-2 flex items-center gap-1.5 w-full px-3 py-1.5 rounded-lg text-[11px] font-medium border ${INJURY_STATUS_STYLES[report.status]}`}>
          {report.status === "reviewed" || report.status === "recovered" ? (
            <CheckCircle2 className="size-3.5" />
          ) : report.status === "rejected" ? (
            <XCircle className="size-3.5" />
          ) : (
            <Clock3 className="size-3.5" />
          )}
          <span>{t(`student_injury_status_${report.status}`)}</span>
        </div>
      </div>

      <div className="space-y-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            markSingleInjuryAsSeen(report);
            router.push(`/pelatih/cidera/${report.id}`);
          }}
          className="w-full rounded-xl h-10 text-xs font-bold border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          <Eye className="size-4" />
          Lihat Detail
        </Button>
        {report.status === "pending" && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              onClick={handleApprove}
              disabled={approveInjury.isPending || rejectInjury.isPending}
              className="w-full rounded-xl h-11 text-xs font-bold bg-[#C91D2E] hover:bg-[#b01826] text-white shadow-sm flex items-center justify-center gap-1.5"
            >
              {approveInjury.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              <span>Setujui</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReject}
              disabled={approveInjury.isPending || rejectInjury.isPending}
              className="w-full rounded-xl h-11 text-xs font-bold border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 shadow-sm flex items-center justify-center gap-1.5"
            >
              {rejectInjury.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <XCircle className="size-4" />
              )}
              <span>Tolak</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CoachInjuryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: reports = [], isLoading, refetch, isRefetching } = useCoachInjuries();
  const [activeTab, setActiveTab] = useState<CoachInjuryTab>("semua");
  const [currentPage, setCurrentPage] = useState(1);

  React.useEffect(() => {
    if (reports.length > 0) {
      markInjuriesAsSeen(reports);
    }
  }, [reports]);

  const pendingCount = reports.filter((item) => item.status === "pending").length;
  const approvedCount = reports.filter((item) => item.status === "reviewed").length;
  const rejectedCount = reports.filter((item) => item.status === "rejected").length;

  const filteredReports = useMemo(() => {
    let list = [...reports];
    if (activeTab === "pending") list = list.filter((item) => item.status === "pending");
    else if (activeTab === "reviewed") list = list.filter((item) => item.status === "reviewed");
    else if (activeTab === "rejected") list = list.filter((item) => item.status === "rejected");

    return sortStudentInjuriesDesc(list);
  }, [activeTab, reports]);

  const totalPages = Math.ceil(filteredReports.length / ITEMS_PER_PAGE);
  const paginatedReports = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredReports.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredReports, currentPage]);

  const handleTabChange = (tab: CoachInjuryTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeTabHandlers
  } = useSwipeTabs({
    value: activeTab,
    values: INJURY_TAB_VALUES,
    onValueChange: handleTabChange,
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <div className="relative bg-[#C91D2E] px-5 pt-[calc(var(--safe-top)+1rem)] pb-16 overflow-hidden shadow-md">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">{t("coach_injury_title")}</h1>
              <p className="text-[11px] text-red-100 font-medium">{t("coach_injury_desc")}</p>
            </div>
          </div>

          <button
            onClick={() => {
              refetch();
              toast.info("Memperbarui data laporan cedera...");
            }}
            disabled={isRefetching}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="px-5 -mt-10 relative z-20 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-amber-500">{pendingCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_pending")}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-emerald-500">{approvedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_approved")}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-black text-rose-600">{rejectedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_rejected")}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 mb-4">
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center justify-between relative">
          {(["semua", "pending", "reviewed", "rejected"] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleTabChange(tab)}
                className={`relative flex-1 py-2 rounded-xl text-[11px] font-bold transition-colors duration-200 cursor-pointer z-10 text-center ${
                  isActive
                    ? "text-[#C91D2E]"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="coach-injury-tab-indicator"
                    className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-100/80 -z-10"
                    transition={{
                      type: "spring",
                      stiffness: 480,
                      damping: 34,
                    }}
                  />
                )}
                <span className="relative z-10 truncate block">
                  {t(
                    tab === "semua"
                      ? "coach_injury_tab_all"
                      : tab === "pending"
                      ? "coach_injury_tab_pending"
                      : tab === "reviewed"
                      ? "coach_injury_tab_approved"
                      : "coach_injury_tab_rejected"
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        {...swipeTabHandlers}
        className="px-5 space-y-4 max-w-lg mx-auto w-full touch-pan-y overflow-hidden select-none"
      >
        <div
          style={{
            transform: `translate3d(${swipeOffsetX}px, 0, 0)`,
            transition: isSwiping ? "none" : "transform 250ms cubic-bezier(0.2, 0, 0, 1)",
            willChange: isSwiping ? "transform" : "auto",
          }}
          className="space-y-4"
        >
          {isLoading ? (
            <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-100">
              Memuat pengajuan cedera...
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
              <Filter className="w-10 h-10 text-slate-300 mb-3" />
              <h4 className="text-[13px] font-bold text-slate-600">{t("coach_injury_empty")}</h4>
              <p className="text-[11px] text-slate-400 mt-1">{t("coach_injury_empty_filter")}</p>
            </div>
          ) : (
            <>
              {paginatedReports.map((report) => (
                <CoachInjuryCard key={report.id} report={report} />
              ))}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="pt-2">
                  <CoachInjuryPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={filteredReports.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    onPageChange={(page) => {
                      setCurrentPage(page);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
