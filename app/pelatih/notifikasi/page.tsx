"use client";

import { NotificationInbox } from "@/components/notifications/notification-inbox";
import { useTranslation } from "@/store/i18n-store";

export default function CoachNotificationsPage() {
  const { t } = useTranslation();

  return (
    <NotificationInbox
      title={t("coach_notif_title")}
      homeHref="/pelatih/dashboard"
      emptyDesc={t("coach_notif_empty_desc")}
      tabsTrackClassName="bg-slate-200/80"
      tabsIndicatorClassName="bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.06)]"
      tabsActiveItemClassName="text-slate-900"
      tabsInactiveItemClassName="text-slate-500"
    />
  );
}
