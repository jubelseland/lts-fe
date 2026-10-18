"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "framer-motion";
import { Check, ChevronRight } from "lucide-react";
import {
  formatNotificationTime,
  getNotificationActionLabel,
  getNotificationBody,
  getNotificationHref,
  getNotificationTitle,
  getNotificationVisual,
  isNotificationUnread,
} from "@/lib/api/notifications/notifications.catalog";
import type { Announcement } from "@/lib/api/home/home.schemas";
import type { PwaNotification } from "@/lib/api/notifications/notifications.schemas";
import type { RolePathPrefix } from "@/lib/nav/role-nav";
import { AnnouncementRichText } from "@/components/features/announcements/announcement-rich-text";
import { CheckIcon, type CheckIconHandle } from "@/components/ui/check";
import { DeleteIcon, type DeleteIconHandle } from "@/components/ui/delete";
import { useTranslation } from "@/store/i18n-store";

type ExitIntent = "read" | "delete" | null;

interface NotificationCardProps {
  notification: PwaNotification;
  rolePrefix?: RolePathPrefix;
  announcements?: Announcement[];
  peek?: boolean;
  exitKind?: ExitIntent;
  onOpen: (notification: PwaNotification) => void;
  onMarkRead: (notification: PwaNotification) => void;
  onDelete: (notification: PwaNotification) => void;
}

const READ_THRESHOLD = 88;
const DELETE_THRESHOLD = -88;
const FLICK_VELOCITY = 680;
const ANIMATE_REVEAL = 24;
const ACTION_MAX = 176;
const CARD_RADIUS = 22;

const ICON_WELL =
  "flex size-10 shrink-0 items-center justify-center rounded-full border border-white/50 bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(255,255,255,0.12)] backdrop-blur-md backdrop-saturate-150";

export function NotificationCard({
  notification,
  rolePrefix = "/siswa",
  announcements = [],
  peek = false,
  exitKind = null,
  onOpen,
  onMarkRead,
  onDelete,
}: NotificationCardProps) {
  const { t, lang } = useTranslation();
  const x = useMotionValue(0);
  const dragRef = useRef(0);
  const checkIconRef = useRef<CheckIconHandle>(null);
  const deleteIconRef = useRef<DeleteIconHandle>(null);
  const checkArmed = useRef(false);
  const deleteArmed = useRef(false);
  const checkCommitted = useRef(false);
  const deleteCommitted = useRef(false);
  const [readFlash, setReadFlash] = useState(false);

  const unread = isNotificationUnread(notification);
  const visual = getNotificationVisual(notification);
  const Icon = visual.icon;
  const href = getNotificationHref(notification, rolePrefix, { announcements, language: lang });
  const title = getNotificationTitle(notification, t("student_notif_untitled"), lang);
  const body = getNotificationBody(notification, lang);
  const actionLabel = href ? getNotificationActionLabel(notification, t("student_notif_open"), lang) : null;

  const leftIconScale = useTransform(x, [0, ANIMATE_REVEAL, READ_THRESHOLD], [0.55, 0.86, 1]);
  const rightIconScale = useTransform(x, [-READ_THRESHOLD, -ANIMATE_REVEAL, 0], [1, 0.86, 0.55]);
  const leftWidth = useTransform(x, (value) => (value > 0.5 ? value + CARD_RADIUS : 0));
  const rightWidth = useTransform(x, (value) => (value < -0.5 ? -value + CARD_RADIUS : 0));
  const leftLabelOpacity = useTransform(x, [0, 52, 96], [0, 0, 1]);
  const rightLabelOpacity = useTransform(x, [-96, -52, 0], [1, 0, 0]);
  const swipeGlass = useTransform(x, (value) => Math.min(1, Math.abs(value) / 28));
  const cardFill = useTransform(swipeGlass, [0, 1], ["rgb(255,255,255)", "rgba(255,255,255,0.28)"]);
  const cardBlur = useTransform(swipeGlass, [0, 1], ["blur(0px)", "blur(28px) saturate(1.85)"]);
  const cardShadow = useTransform(
    swipeGlass,
    [0, 1],
    [
      "0 8px 28px rgba(15,23,42,0.05)",
      "inset 0 1px 0 rgba(255,255,255,0.82), inset 0 -1px 0 rgba(255,255,255,0.2), 0 8px 28px rgba(15,23,42,0.06)",
    ],
  );

  useMotionValueEvent(x, "change", (latest) => {
    if (latest > ANIMATE_REVEAL) {
      if (!checkArmed.current) {
        checkArmed.current = true;
        checkIconRef.current?.startAnimation();
      }
      if (latest > READ_THRESHOLD && !checkCommitted.current) {
        checkCommitted.current = true;
        checkIconRef.current?.startAnimation();
      }
    } else if (checkArmed.current || checkCommitted.current) {
      checkArmed.current = false;
      checkCommitted.current = false;
      checkIconRef.current?.stopAnimation();
    }

    if (latest < -ANIMATE_REVEAL) {
      if (!deleteArmed.current) {
        deleteArmed.current = true;
        deleteIconRef.current?.startAnimation();
      }
      if (latest < DELETE_THRESHOLD && !deleteCommitted.current) {
        deleteCommitted.current = true;
        deleteIconRef.current?.startAnimation();
      }
    } else if (deleteArmed.current || deleteCommitted.current) {
      deleteArmed.current = false;
      deleteCommitted.current = false;
      deleteIconRef.current?.stopAnimation();
    }
  });

  useEffect(() => {
    if (!peek) return;
    const controls = animate(x, [0, 30, 0, -26, 0], {
      duration: 1.35,
      ease: "easeInOut",
      times: [0, 0.28, 0.5, 0.78, 1],
    });
    return () => controls.stop();
  }, [peek, x]);

  const settle = () => {
    animate(x, 0, { type: "spring", stiffness: 420, damping: 34 });
  };

  const flashRead = () => {
    setReadFlash(true);
    window.setTimeout(() => setReadFlash(false), 520);
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    const offsetX = info.offset.x;
    const velocityX = info.velocity.x;

    if (unread && (offsetX > READ_THRESHOLD || velocityX > FLICK_VELOCITY)) {
      flashRead();
      onMarkRead(notification);
      settle();
      return;
    }

    if (offsetX < DELETE_THRESHOLD || velocityX < -FLICK_VELOCITY) {
      onDelete(notification);
      return;
    }

    settle();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        exitKind === "delete"
          ? { opacity: 0, x: -108, scale: 0.96, transition: { duration: 0.28, ease: "easeIn" } }
          : { opacity: 0, x: 84, scale: 0.97, transition: { duration: 0.26, ease: "easeIn" } }
      }
      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
      className="relative"
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px] [clip-path:inset(0_round_22px)]"
        aria-hidden="true"
      >
        <motion.div
          style={{ width: leftWidth }}
          className="absolute inset-y-0 left-0 bg-sky-500"
        >
          <div className="absolute inset-y-0 left-0 flex items-center gap-2.5 pl-5 pr-3 text-white">
            <motion.span style={{ scale: leftIconScale }} className={ICON_WELL}>
              <CheckIcon ref={checkIconRef} size={18} />
            </motion.span>
            <motion.span
              style={{ opacity: leftLabelOpacity }}
              className="whitespace-nowrap text-[11px] font-bold tracking-wide uppercase"
            >
              {unread ? t("student_notif_swipe_read") : t("student_notif_already_read")}
            </motion.span>
          </div>
        </motion.div>
        <motion.div
          style={{ width: rightWidth }}
          className="absolute inset-y-0 right-0 bg-rose-500"
        >
          <div className="absolute inset-y-0 right-0 flex items-center gap-2.5 pr-5 pl-3 text-white">
            <motion.span
              style={{ opacity: rightLabelOpacity }}
              className="whitespace-nowrap text-[11px] font-bold tracking-wide uppercase"
            >
              {t("student_notif_swipe_delete")}
            </motion.span>
            <motion.span style={{ scale: rightIconScale }} className={ICON_WELL}>
              <DeleteIcon ref={deleteIconRef} size={18} />
            </motion.span>
          </div>
        </motion.div>
      </div>

      <motion.article
        drag="x"
        dragDirectionLock
        dragElastic={0.18}
        dragConstraints={{ left: -ACTION_MAX, right: unread ? ACTION_MAX : 36 }}
        dragMomentum={false}
        style={{
          x,
          backgroundColor: cardFill,
          backdropFilter: cardBlur,
          WebkitBackdropFilter: cardBlur,
          boxShadow: cardShadow,
        }}
        onDragStart={() => {
          dragRef.current = 0;
        }}
        onDrag={(_, info) => {
          dragRef.current = Math.max(dragRef.current, Math.abs(info.offset.x));
        }}
        onDragEnd={handleDragEnd}
        onTap={() => {
          if (dragRef.current > 10) return;
          onOpen(notification);
        }}
        onClick={() => {
          if (dragRef.current > 10) return;
          onOpen(notification);
        }}
        role={href ? "link" : "button"}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen(notification);
          }
        }}
        className={`relative z-10 cursor-pointer overflow-hidden rounded-[22px] border p-4 ${
          unread ? "border-sky-300" : "border-slate-200/80"
        }`}
      >
        <span
          className={`absolute inset-y-0 left-0 w-1.5 rounded-l-[22px] ${unread ? "bg-sky-500" : "bg-transparent"}`}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-3 pl-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${visual.badgeClass}`}
          >
            <Icon className="size-3" aria-hidden="true" />
            {t(visual.labelKey)}
          </span>
          <div className="flex items-center gap-2">
            <time className="text-[11px] text-slate-400">
              {formatNotificationTime(notification.created_at, lang)}
            </time>
            <AnimatePresence initial={false}>
              {unread ? (
                <motion.span
                  key="unread-dot"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  className="size-2 shrink-0 rounded-full bg-sky-500 shadow-[0_0_0_3px_rgba(14,165,233,0.18)]"
                  aria-label={t("student_notif_unread_badge")}
                />
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="relative z-10 mt-3 flex items-start gap-3.5 pl-1">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border ${visual.iconClass}`}
          >
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              className={`text-sm leading-snug tracking-tight ${
                unread ? "font-extrabold text-slate-900" : "font-semibold text-slate-600"
              }`}
            >
              {title}
            </h3>
            {body ? (
              <AnnouncementRichText
                content={body}
                className="notif-richtext mt-1 line-clamp-2 overflow-hidden text-xs leading-relaxed text-slate-500"
              />
            ) : null}
            {actionLabel ? (
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-600">
                <span>{actionLabel}</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </span>
            ) : null}
          </div>
        </div>

        <AnimatePresence>
          {readFlash ? (
            <motion.div
              key="read-flash"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex items-center justify-center bg-sky-500/12 backdrop-blur-[1px]"
            >
              <motion.span
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                className="flex items-center gap-2 rounded-full bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg"
              >
                <Check className="size-3.5" aria-hidden="true" />
                {t("student_notif_toast_read")}
              </motion.span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.article>
    </motion.div>
  );
}
