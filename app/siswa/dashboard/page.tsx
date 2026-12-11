"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { useSsbProfile } from "@/lib/api/home/use-home";
import {
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  sumOutstandingAmount,
} from "@/lib/api/payments/payments.catalog";
import { useStudentBills, useStudentBillsSummary } from "@/lib/api/payments/use-payments";
import {
  useStudentAttendanceSummary,
  useStudentSessions,
} from "@/lib/api/students/use-students";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import {
  createStudentCoachNameMap,
  getStudentSessionTimestamp,
  unwrapStudentSessions,
} from "@/lib/api/students/student-session.utils";
import { DashboardAnnouncement } from "./_components/dashboard-announcement";
import { DashboardHeader } from "./_components/dashboard-header";
import { DashboardMenu } from "./_components/dashboard-menu";
import { DashboardSchedule } from "./_components/dashboard-schedule";
import { DashboardSummary } from "./_components/dashboard-summary";
import { getStudentAttendanceSummaryView } from "./_utils/attendance-summary";

export default function StudentDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);
  const resetPaymentFlow = usePaymentUiStore((state) => state.resetFlow);
  const setPaymentTab = usePaymentUiStore((state) => state.setTab);
  const [dashboardNow] = useState(() => Date.now());
  const dashboardPeriod = useMemo(() => {
    const date = new Date(dashboardNow);
    return { month: date.getMonth() + 1, year: date.getFullYear() };
  }, [dashboardNow]);
  const { data: ssbProfile } = useSsbProfile();
  const { data: attendanceSummaryResponse } = useStudentAttendanceSummary(dashboardPeriod);
  const { data: billsSummary } = useStudentBillsSummary();
  const { data: studentBills } = useStudentBills();
  const { data: studentSessionsResponse } = useStudentSessions();
  const { data: studentTeam } = useStudentTeam({
    id: user?.id,
    name: user?.name,
  });
  const coachNamesById = useMemo(
    () => createStudentCoachNameMap(studentTeam),
    [studentTeam],
  );
  const attendanceSummary = useMemo(
    () => getStudentAttendanceSummaryView(attendanceSummaryResponse),
    [attendanceSummaryResponse],
  );
  const paymentSummary = useMemo(() => {
    const pendingBills = (studentBills ?? []).filter(isBillOutstanding);
    const fromBills = {
      total: sumOutstandingAmount(pendingBills),
      activeBills: pendingBills.length,
    };

    if (!billsSummary && !studentBills) return { total: null, activeBills: null };

    return {
      total: hasSummaryAmount(billsSummary) ? getSummaryOutstanding(billsSummary) : fromBills.total,
      activeBills: hasSummaryCount(billsSummary)
        ? getSummaryActiveCount(billsSummary)
        : fromBills.activeBills,
    };
  }, [billsSummary, studentBills]);

  const dashboardSessions = useMemo(() => {
    const sessions = unwrapStudentSessions(studentSessionsResponse);
    if (sessions.length === 0) return [];

    const upcoming = sessions
      .filter((session) => getStudentSessionTimestamp(session) >= dashboardNow)
      .sort(
        (left, right) =>
          getStudentSessionTimestamp(left) - getStudentSessionTimestamp(right),
      );

    return (upcoming.length > 0 ? upcoming : sessions).slice(0, 2);
  }, [dashboardNow, studentSessionsResponse]);

  const rawSsbName = ssbProfile?.name?.trim() || "";
  const ssbName =
    !rawSsbName || rawSsbName.toLowerCase().includes("binna") ? "Liga Top Skor" : rawSsbName;
  const ssbImage =
    !ssbProfile?.image || ssbProfile.image.toLowerCase().includes("binna")
      ? "/images/logo-lts-emblem.png"
      : ssbProfile.image;

  const navigate = (path: string) => {
    if (path === "/siswa/pembayaran") {
      resetPaymentFlow();
      setPaymentTab("tagihan");
    }
    router.push(path);
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-slate-800 pb-28">
      <DashboardHeader
        ssbName={ssbName}
        ssbImage={ssbImage}
        userName={user?.name ?? "Pemain"}
        avatarSrc={resolveAvatarUrl(user?.avatar_url)}
        onOpenSsbProfile={() => navigate("/siswa/profil-akademi")}
        onOpenProfile={() => navigate("/siswa/dashboard/akun")}
      >
        <HomeBannerCarousel />
      </DashboardHeader>

      <DashboardSummary
        attendancePercentage={attendanceSummary.percentageLabel}
        paymentTotal={paymentSummary.total}
        activeBills={paymentSummary.activeBills}
        onOpenAttendance={() => navigate("/siswa/absensi")}
        onOpenPayments={() => navigate("/siswa/pembayaran")}
      />
      <DashboardMenu onNavigate={navigate} />
      <DashboardAnnouncement
        onOpen={(announcementId) =>
          navigate(`/siswa/pengumuman/${announcementId}`)
        }
      />
      <DashboardSchedule
        sessions={dashboardSessions}
        coachNamesById={coachNamesById}
        onOpenSchedule={() => navigate("/siswa/jadwal")}
      />
      <MobileDock />
    </div>
  );
}
