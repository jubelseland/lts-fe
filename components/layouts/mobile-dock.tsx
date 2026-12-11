"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getDockTabs, isDockTabActive, shouldShowMobileDock } from "@/lib/nav/role-nav";
import { ScanFace } from "lucide-react";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";
import { useSubscription } from "@/lib/subscription/use-subscription";
import styles from "./mobile-dock.module.css";

function DockNotchPlate() {
  return (
    <div className={styles.plateWrap} aria-hidden="true">
      <div className={styles.plateSide} data-edge="start" />
      <svg className={styles.plateNotch} width="120" height="100%" focusable="false">
        <path
          fill="#fff"
          d="M0 0 C12 0 18 0 18 12 A42 42 0 0 0 102 12 C102 0 108 0 120 0 V400 H0 Z"
        />
      </svg>
      <div className={styles.plateSide} data-edge="end" />
    </div>
  );
}

export function MobileDock() {
  const router = useRouter();
  const pathname = usePathname();
  const user = usePwaUserStore((state) => state.user);
  const role = user?.role ?? "student";
  const { canOpen } = useSubscription();
  const tabs = getDockTabs(role).filter((tab) => canOpen(tab.path));
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();

  if (!shouldShowMobileDock(pathname, role)) {
    return null;
  }

  const isStaffOrCoachRole =
    role === "teacher" ||
    role === "pelatih" ||
    role === "employee" ||
    role === "admin" ||
    user?.active_actor === "coach" ||
    user?.active_actor === "employee";

  const centerPath = role === "student" ? "/siswa/scan-qr" : "/pelatih/absen-masuk";
  const hasCenterAction =
    (role === "student" || isStaffOrCoachRole) && canOpen(centerPath);
  const leftTabs = hasCenterAction ? tabs.slice(0, 2) : tabs;
  const rightTabs = hasCenterAction ? tabs.slice(2) : [];

  const getLabel = (id: string, defaultLabel: string) => {
    if (id === "beranda") return t("dock_home");
    if (id === "jadwal") return t("dock_schedule");
    if (id === "notifikasi") return t("dock_notification");
    if (id === "akun") return t("dock_profile");
    if (id === "kelas") return t("dock_kelas");
    return defaultLabel;
  };

  const renderTab = (tab: (typeof tabs)[number]) => {
    const Icon = tab.icon;
    const isActive = isDockTabActive(tab, pathname);
    const label = getLabel(tab.id, tab.label);

    return (
      <button
        key={tab.id}
        type="button"
        className={styles.tab}
        data-active={isActive}
        aria-current={isActive ? "page" : undefined}
        onClick={() => router.push(tab.path)}
      >
        <span className={styles.iconWrap}>
          <Icon className={styles.icon} aria-hidden="true" />
          {tab.hasBadge && unreadCount > 0 && (
            <span className={styles.badge}>{unreadCount > 9 ? "9+" : unreadCount}</span>
          )}
        </span>
        <span className={styles.label}>{label}</span>
      </button>
    );
  };

  return (
    <nav className={styles.shell} aria-label={t("dock_nav")}>
      <div className={styles.bar}>
        {hasCenterAction ? (
          <DockNotchPlate />
        ) : (
          <div className={styles.plateWrap} aria-hidden="true">
            <div className={styles.plateFlat} />
          </div>
        )}

        <div className={styles.items}>
          {leftTabs.map(renderTab)}
          {hasCenterAction && <div className={styles.fabSlot} />}
          {rightTabs.map(renderTab)}
        </div>

        {hasCenterAction && (
          <button
            type="button"
            className={styles.fab}
            onClick={() => router.push(centerPath)}
            aria-label={
              role === "student"
                ? t("student_attendance_scan_title")
                : t("coach_attendance_title")
            }
          >
            <ScanFace className={styles.fabIcon} aria-hidden="true" />
          </button>
        )}
      </div>
    </nav>
  );
}
