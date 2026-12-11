"use client";

import { CalendarDays, FileText, Loader2 } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { DashboardLeave } from "../_utils/types";
import { extractLeaveStatus } from "@/app/pelatih/izin/_utils";

type LeavePreviewProps = {
  leaves: DashboardLeave[];
  isLoading: boolean;
  onOpenLeaves: () => void;
};

function getStatus(leave: any) {
  const status = extractLeaveStatus(leave);
  const isApproved = status === "disetujui";
  const isRejected = status === "ditolak";
  return {
    isApproved,
    isRejected,
    isPending: !isApproved && !isRejected,
  };
}

function getDateText(leave: DashboardLeave) {
  if (leave.start_date && leave.end_date) {
    return `${new Date(leave.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${new Date(leave.end_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
  }
  if (leave.date) return String(leave.date);
  if (leave.created_at) {
    return new Date(leave.created_at).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return "Hari ini";
}

export function LeavePreview({ leaves, isLoading, onOpenLeaves }: LeavePreviewProps) {
  const { t } = useTranslation();

  return (
    <section>
      <div className="flex items-center justify-between px-1 mb-3">
        <h2 className="text-sm font-bold text-slate-800">{t("coach_dash_leave_history")}</h2>
        <button type="button" className="text-[11px] font-bold text-brand-600 hover:text-brand-800" onClick={onOpenLeaves}>
          {t("dash_see_all")}
        </button>
      </div>
      <div className="space-y-3">
        {isLoading ? (
          <div className="bg-white rounded-[24px] p-5 border border-slate-100 flex items-center justify-center space-x-2 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
            <span className="text-xs font-medium">Memuat pengajuan izin siswa...</span>
          </div>
        ) : leaves.length > 0 ? (
          leaves.slice(0, 2).map((leave) => <LeaveCard key={leave.id} leave={leave} onOpenLeaves={onOpenLeaves} />)
        ) : (
          <button
            type="button"
            className="w-full bg-white rounded-[24px] p-5 border border-dashed border-slate-200 text-center cursor-pointer hover:border-brand-200 transition-all"
            onClick={onOpenLeaves}
          >
            <FileText className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
            <span className="block text-xs font-semibold text-slate-500">Belum ada riwayat izin siswa</span>
            <span className="block text-[10px] text-slate-400 mt-0.5">Ketuk untuk membuka pusat perizinan</span>
          </button>
        )}
      </div>
    </section>
  );
}

function LeaveCard({ leave, onOpenLeaves }: { leave: DashboardLeave; onOpenLeaves: () => void }) {
  const { t } = useTranslation();
  const student = leave.student || leave.user || {};
  const name = student.user?.name || student.name || student.full_name || leave.student_name || leave.name || "Siswa";
  const squad = leave.squad || student.squad || {};
  const squadName = squad.name || squad.nama || student.age_category || leave.squad_name || leave.ku || (leave.squad_id ? `KU-${leave.squad_id}` : "");
  const { isApproved, isPending } = getStatus(leave);

  return (
    <button
      type="button"
      className={`w-full text-left bg-white rounded-[24px] p-4 border shadow-sm relative cursor-pointer transition-all hover:shadow-md ${
        isPending ? "border-amber-200" : isApproved ? "border-emerald-100" : "border-rose-100"
      }`}
      onClick={onOpenLeaves}
    >
      <span
        className={`absolute top-4 right-4 text-white text-[9px] font-bold px-2 py-1 rounded-md uppercase tracking-wider shadow-sm ${
          isPending ? "bg-amber-500" : isApproved ? "bg-emerald-500" : "bg-rose-500"
        }`}
      >
        {isPending ? "Menunggu" : isApproved ? t("coach_dash_approved") || "Disetujui" : "Ditolak"}
      </span>
      <span className="block text-[13px] font-bold text-slate-800 mb-1">
        {name} {squadName ? `(${squadName})` : ""}
      </span>
      <span className="block text-[11px] text-slate-600 mb-2.5 pr-20 leading-relaxed line-clamp-2">
        {leave.reason || leave.notes || leave.keterangan || "Pengajuan izin tidak ada keterangan."}
      </span>
      <span className="flex items-center text-[10px] font-medium text-slate-400">
        <CalendarDays className={`w-3 h-3 mr-1.5 ${isPending ? "text-amber-500" : isApproved ? "text-emerald-500" : "text-rose-500"}`} />
        {getDateText(leave)}
      </span>
    </button>
  );
}
