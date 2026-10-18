"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  CheckCheck,
  Inbox,
  Loader2,
  MailCheck,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { NotificationCard } from "@/components/notifications/notification-card";
import { PushPermissionBanner } from "@/components/notifications/push-permission-banner";
import { Button } from "@/components/ui/button";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { homeService } from "@/lib/api/home/home.service";
import { homeQueryKeys, useAnnouncements } from "@/lib/api/home/use-home";
import {
  getNotificationHref,
  getNotificationKind,
  isNotificationUnread,
} from "@/lib/api/notifications/notifications.catalog";
import type {
  NotificationStatusFilter,
  PwaNotification,
} from "@/lib/api/notifications/notifications.schemas";
import {
  useDeleteAllNotifications,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationUnreadCount,
  useNotifications,
} from "@/lib/api/notifications/use-notifications";
import { rolePathPrefix, shouldShowMobileDock } from "@/lib/nav/role-nav";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";

const HINT_KEY = "bb.notif-swipe-hint";

interface NotificationInboxProps {
  title: string;
  homeHref: string;
  emptyDesc?: string;
  tabsClassName?: string;
  tabsTrackClassName?: string;
  tabsIndicatorClassName?: string;
  tabsItemClassName?: string;
  tabsActiveItemClassName?: string;
  tabsInactiveItemClassName?: string;
  tabsIconClassName?: string;
}

function NotificationSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-[22px] border border-slate-100 bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-5 w-28 rounded-lg bg-slate-100" />
            <div className="h-3 w-16 rounded bg-slate-100" />
          </div>
          <div className="mt-4 flex gap-3">
            <div className="size-11 rounded-2xl bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function NotificationInbox({
  title,
  homeHref,
  emptyDesc,
  tabsClassName,
  tabsTrackClassName,
  tabsIndicatorClassName,
  tabsItemClassName,
  tabsActiveItemClassName,
  tabsInactiveItemClassName,
  tabsIconClassName,
}: NotificationInboxProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { t, lang } = useTranslation();
  const role = usePwaUserStore((state) => state.user?.role);
  const prefix = rolePathPrefix(role);
  const showDock = shouldShowMobileDock(pathname, role ?? "student");

  const [filter, setFilter] = useState<NotificationStatusFilter>("all");
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [exitKinds, setExitKinds] = useState<Record<string, "read" | "delete">>({});
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const hintPlayedRef = useRef(false);

  const {
    notifications,
    isLoading,
    isError,
    refetch,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useNotifications(filter);
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const { data: announcementList } = useAnnouncements({ per_page: 30 });
  const announcements = announcementList?.data ?? [];
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const removeOne = useDeleteNotification();
  const removeAll = useDeleteAllNotifications();

  useEffect(() => {
    if (hintPlayedRef.current) return;
    if (notifications.length === 0) return;
    if (typeof window === "undefined") return;
    if (window.sessionStorage.getItem(HINT_KEY)) return;

    hintPlayedRef.current = true;
    window.sessionStorage.setItem(HINT_KEY, "1");

    const play = window.setTimeout(() => setShowHint(true), 0);
    const hide = window.setTimeout(() => setShowHint(false), 1600);
    return () => {
      window.clearTimeout(play);
      window.clearTimeout(hide);
    };
  }, [notifications.length]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "280px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, notifications.length]);

  const emptyCopy =
    filter === "unread"
      ? t("student_notif_empty_unread")
      : filter === "read"
        ? t("student_notif_empty_read")
        : t("student_notif_empty");

  const handleMarkRead = (id: string, animateOut = false) => {
    if (animateOut) {
      setExitKinds((current) => ({ ...current, [id]: "read" }));
    }
    window.setTimeout(() => {
      markRead.mutate(id, {
        onError: () => toast.error(t("student_notif_toast_error")),
      });
    }, animateOut ? 40 : 0);
  };

  const handleDelete = (id: string) => {
    setExitKinds((current) => ({ ...current, [id]: "delete" }));
    window.setTimeout(() => {
      removeOne.mutate(id, {
        onSuccess: () => toast.success(t("student_notif_toast_deleted")),
        onError: () => toast.error(t("student_notif_toast_error")),
      });
    }, 40);
  };

  const handleOpen = (notification: PwaNotification) => {
    if (isNotificationUnread(notification)) handleMarkRead(notification.id, filter === "unread");

    const openWith = (list = announcements) => {
      const href = getNotificationHref(notification, prefix, {
        announcements: list,
        language: lang,
      });
      if (href) router.push(href);
    };

    const href = getNotificationHref(notification, prefix, { announcements, language: lang });
    if (
      getNotificationKind(notification) === "announcement" &&
      href?.endsWith("/dashboard") &&
      announcements.length === 0
    ) {
      void queryClient
        .fetchQuery({
          queryKey: homeQueryKeys.announcements({ per_page: 30 }),
          queryFn: () => homeService.listAnnouncements({ per_page: 30 }),
        })
        .then((response) => openWith(response.data ?? []))
        .catch(() => openWith([]));
      return;
    }

    openWith();
  };

  const handleMarkAll = () => {
    if (unreadCount === 0) return;
    if (filter === "unread") {
      setExitKinds((current) => ({
        ...current,
        ...Object.fromEntries(notifications.map((item) => [item.id, "read" as const])),
      }));
    }
    window.setTimeout(() => {
      markAllRead.mutate(undefined, {
        onSuccess: () => toast.success(t("student_notif_toast_read_all")),
        onError: () => toast.error(t("student_notif_toast_error")),
      });
    }, filter === "unread" ? 40 : 0);
  };

  const handleDeleteAll = () => {
    setExitKinds((current) => ({
      ...current,
      ...Object.fromEntries(notifications.map((item) => [item.id, "delete" as const])),
    }));
    window.setTimeout(() => {
      removeAll.mutate(undefined, {
        onSuccess: () => {
          setConfirmDeleteAll(false);
          toast.success(t("student_notif_toast_deleted_all"));
        },
        onError: () => toast.error(t("student_notif_toast_error")),
      });
    }, 40);
  };

  const showHeaderActions = notifications.length > 0 || unreadCount > 0;

  return (
    <div
      className={`flex min-h-screen select-none flex-col overflow-x-hidden bg-[#f2f2f7] font-sans text-slate-800 ${
        showDock ? "pb-28" : "pb-8"
      }`}
    >
      <div className="sticky top-0 z-30 border-b border-white/40 bg-white/80 px-5 pb-4 pt-7 shadow-xs backdrop-blur-xl backdrop-saturate-150">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              onClick={() => router.push(homeHref)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="size-5" />
            </button>
            <h1 className="truncate text-lg font-bold text-slate-900">{title}</h1>
          </div>

          {showHeaderActions ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={unreadCount === 0 || markAllRead.isPending}
                className="relative flex size-10 cursor-pointer items-center justify-center rounded-full border border-sky-100 bg-sky-50 text-sky-600 transition-all hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={t("student_notif_mark_read")}
              >
                {markAllRead.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <MailCheck className="size-5" />
                )}
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-sky-500 px-1 text-[9px] font-bold leading-4 text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(true)}
                className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-rose-100 bg-rose-50 text-rose-600 transition-all hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-rose-500/30 active:scale-95"
                aria-label={t("student_notif_delete_all")}
              >
                <Trash2 className="size-5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mx-auto w-full max-w-lg space-y-4 p-5">
        <PushPermissionBanner />

        <SegmentedTabs
          value={filter}
          onValueChange={setFilter}
          aria-label={title}
          className={tabsClassName}
          trackClassName={tabsTrackClassName}
          indicatorClassName={tabsIndicatorClassName}
          itemClassName={tabsItemClassName}
          activeItemClassName={tabsActiveItemClassName}
          inactiveItemClassName={tabsInactiveItemClassName}
          iconClassName={tabsIconClassName}
          items={[
            { value: "all", label: t("student_notif_filter_all"), icon: Inbox },
            { value: "unread", label: t("student_notif_filter_unread"), icon: Bell },
            { value: "read", label: t("student_notif_filter_read"), icon: MailCheck },
          ]}
        />

        <AnimatePresence>
          {confirmDeleteAll ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3"
            >
              <p className="text-sm font-bold text-rose-800">
                {t("student_notif_delete_all_confirm")}
              </p>
              <p className="mt-1 text-[11px] text-rose-600">
                {t("student_notif_delete_all_desc")}
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmDeleteAll(false)}
                  className="rounded-xl text-xs"
                >
                  {t("student_notif_cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={removeAll.isPending}
                  onClick={handleDeleteAll}
                  className="rounded-xl bg-rose-600 text-xs text-white hover:bg-rose-700"
                >
                  {removeAll.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    t("student_notif_delete_all")
                  )}
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {isLoading ? (
          <NotificationSkeleton />
        ) : isError ? (
          <div className="rounded-2xl border border-rose-100 bg-white p-7 text-center text-slate-500 shadow-2xs">
            <AlertCircle className="mx-auto mb-2 size-8 text-rose-300" />
            <p className="text-xs font-medium">{t("student_notif_load_error")}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => refetch()}
              className="mt-3 rounded-xl text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("student_notif_retry")}
            </Button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white px-6 py-10 text-center shadow-2xs">
            {unreadCount === 0 && filter !== "read" ? (
              <CheckCheck className="mx-auto mb-3 size-8 text-emerald-400" />
            ) : (
              <Inbox className="mx-auto mb-3 size-8 text-slate-300" />
            )}
            <p className="text-sm font-bold text-slate-800">{emptyCopy}</p>
            <p className="mt-1 text-xs text-slate-500">
              {emptyDesc ?? t("student_notif_empty_desc")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-1">
            <AnimatePresence initial={false} mode="popLayout">
              {notifications.map((item, index) => (
                <NotificationCard
                  key={item.id}
                  notification={item}
                  rolePrefix={prefix}
                  announcements={announcements}
                  peek={showHint && index === 0}
                  exitKind={exitKinds[item.id] ?? null}
                  onOpen={handleOpen}
                  onMarkRead={(notification) =>
                    handleMarkRead(notification.id, filter === "unread")
                  }
                  onDelete={(notification) => handleDelete(notification.id)}
                />
              ))}
            </AnimatePresence>
            <div ref={loadMoreRef} className="h-4" aria-hidden="true" />
            {isFetchingNextPage ? (
              <div className="flex items-center justify-center gap-2 py-2 text-[11px] text-slate-400">
                <Loader2 className="size-3.5 animate-spin" />
                <span>{t("student_notif_loading_more")}</span>
              </div>
            ) : null}
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-slate-400">
          <Bell className="size-3.5 text-sky-500" />
          <span>{t("student_notif_secure_note")}</span>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
