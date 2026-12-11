"use client";

import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  DashboardHeader,
  ssbBranding,
} from "@/app/siswa/dashboard/_components/dashboard-header";
import { DashboardMenu } from "@/app/siswa/dashboard/_components/dashboard-menu";
import { DashboardSummary } from "@/app/siswa/dashboard/_components/dashboard-summary";
import { usePaymentSummary } from "@/app/siswa/dashboard/_utils/use-payment-summary";
import { useSsbProfile } from "@/lib/api/home/use-home";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { useTranslation } from "@/store/i18n-store";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { LockedHelp } from "./locked-help";
import { LockedMascot } from "./locked-mascot";

/**
 * Beranda siswa saat SSB terkunci: susunannya sama dengan beranda biasa, tetapi hanya Profil,
 * Notifikasi, dan Tagihan yang bisa dibuka.
 */
export function StudentLockedHome() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const resetPaymentFlow = usePaymentUiStore((state) => state.resetFlow);
  const setPaymentTab = usePaymentUiStore((state) => state.setTab);
  const { data: ssbProfile } = useSsbProfile();
  const paymentSummary = usePaymentSummary();

  const navigate = (path: string) => {
    if (path === "/siswa/pembayaran") {
      resetPaymentFlow();
      setPaymentTab("tagihan");
    }
    router.push(path);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-white pb-28 text-slate-800">
      <DashboardHeader
        {...ssbBranding(ssbProfile)}
        userName={user?.name ?? "Pemain"}
        avatarSrc={resolveAvatarUrl(user?.avatar_url)}
        onOpenProfile={() => navigate("/siswa/dashboard/akun")}
      >
        <section
          role="alert"
          className="flex items-center gap-2 rounded-3xl bg-white p-4 text-slate-800 shadow-lg"
        >
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold leading-tight text-brand-600">
              {t("sub_locked_hero")}
            </h2>
            <p className="mt-1.5 text-xs font-semibold leading-relaxed">{t("sub_locked_message")}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {t("sub_locked_student_hint")}
            </p>
          </div>
          <LockedMascot size={112} />
        </section>
      </DashboardHeader>

      <DashboardSummary
        attendancePercentage="—"
        paymentTotal={paymentSummary.total}
        activeBills={paymentSummary.activeBills}
        onOpenAttendance={() => navigate("/siswa/absensi")}
        onOpenPayments={() => navigate("/siswa/pembayaran")}
      />
      <DashboardMenu onNavigate={navigate} />
      <div className="px-5">
        <LockedHelp />
      </div>

      <MobileDock />
    </div>
  );
}
