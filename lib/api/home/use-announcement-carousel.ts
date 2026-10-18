"use client";

import { useEffect, useMemo, useState } from "react";
import { getVisibleAnnouncements } from "./home.catalog";
import { useAnnouncements } from "./use-home";
import type { AnnouncementListParams } from "./home.schemas";
import { useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { useHomeUiStore } from "@/store/home-ui-store";

interface UseAnnouncementCarouselOptions {
  actor?: string | null;
  params?: AnnouncementListParams;
}

export function useAnnouncementCarousel({
  actor,
  params = { per_page: 15 },
}: UseAnnouncementCarouselOptions = {}) {
  const query = useAnnouncements(params);
  const [now, setNow] = useState(() => Date.now());
  const responseAnnouncements = query.data?.data;
  const announcements = useMemo(
    () => getVisibleAnnouncements(responseAnnouncements ?? [], actor, now),
    [actor, now, responseAnnouncements],
  );
  const activeAnnouncementIndex = useHomeUiStore(
    (state) => state.activeAnnouncementIndex,
  );
  const setActiveAnnouncementIndex = useHomeUiStore(
    (state) => state.setActiveAnnouncementIndex,
  );
  const nextAnnouncement = useHomeUiStore((state) => state.nextAnnouncement);
  const previousAnnouncement = useHomeUiStore(
    (state) => state.previousAnnouncement,
  );
  const resetAnnouncement = useHomeUiStore((state) => state.resetAnnouncement);

  const safeIndex = announcements.length
    ? Math.min(activeAnnouncementIndex, announcements.length - 1)
    : 0;
  const activeAnnouncement = announcements[safeIndex];
  const announcementIds = useMemo(
    () => announcements.map((announcement) => announcement.id),
    [announcements],
  );
  const activeAnnouncementId =
    activeAnnouncement?.id ?? announcementIds[0] ?? "__empty__";
  const { swipeOffsetX, isSwiping, containerWidth, ...swipeHandlers } = useSwipeTabs({
    value: activeAnnouncementId,
    values: announcementIds.length > 0 ? announcementIds : ["__empty__"],
    onValueChange: (id) => {
      const nextIndex = announcementIds.indexOf(id);
      if (nextIndex >= 0) setActiveAnnouncementIndex(nextIndex);
    },
  });
  const announcementSignature = useMemo(
    () => announcementIds.join("|"),
    [announcementIds],
  );

  useEffect(() => {
    const boundaries = (responseAnnouncements ?? [])
      .flatMap((announcement) => [announcement.published_at, announcement.expires_at])
      .map((value) => (value ? Date.parse(value) : Number.NaN))
      .filter((value) => Number.isFinite(value) && value > Date.now());

    if (boundaries.length === 0) return;

    const nextBoundary = Math.min(...boundaries);
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(1000, nextBoundary - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [responseAnnouncements]);

  useEffect(() => {
    resetAnnouncement();
  }, [announcementSignature, resetAnnouncement]);

  useEffect(() => {
    if (isSwiping || announcements.length < 2 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(
      () => nextAnnouncement(announcements.length),
      5000,
    );
    return () => window.clearInterval(interval);
  }, [announcements.length, isSwiping, nextAnnouncement]);

  return {
    ...query,
    announcements,
    activeAnnouncement,
    activeIndex: safeIndex,
    setActiveIndex: setActiveAnnouncementIndex,
    next: () => nextAnnouncement(announcements.length),
    previous: () => previousAnnouncement(announcements.length),
    swipeOffsetX,
    isSwiping,
    containerWidth,
    swipeHandlers,
  };
}
