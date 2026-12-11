"use client";

import { ChevronRight, Megaphone } from "lucide-react";
import {
  getAnnouncementContent,
  getAnnouncementTitle,
} from "@/lib/api/home/home.catalog";
import { useAnnouncementCarousel } from "@/lib/api/home/use-announcement-carousel";
import {
  getSwipePanelWidth,
  getSwipeTrackStyle,
} from "@/lib/hooks/use-swipe-tabs";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";

interface DashboardAnnouncementProps {
  onOpen: (announcementId: string) => void;
}

function announcementExcerpt(content: string) {
  return content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function DashboardAnnouncement({ onOpen }: DashboardAnnouncementProps) {
  const { t, lang } = useTranslation();
  const actor = usePwaUserStore(
    (state) => state.user?.active_actor || state.user?.role,
  );
  const {
    announcements,
    activeAnnouncement,
    activeIndex,
    isLoading,
    isError,
    refetch,
    setActiveIndex,
    swipeOffsetX,
    isSwiping,
    containerWidth,
    swipeHandlers,
  } = useAnnouncementCarousel({ actor });

  return (
    <div className="mb-8 px-5">
      {isLoading ? (
        <div
          className="h-44 animate-pulse rounded-3xl bg-slate-100"
          aria-label="Memuat pengumuman"
        />
      ) : isError ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
          <Megaphone
            className="mx-auto mb-2 h-6 w-6 text-slate-300"
            aria-hidden="true"
          />
          <p className="text-xs font-semibold text-slate-500">
            Pengumuman belum dapat dimuat
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 text-[11px] font-bold text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            Coba lagi
          </button>
        </div>
      ) : activeAnnouncement ? (
        <div
          data-allow-tab-swipe
          className="relative touch-pan-y overflow-hidden rounded-3xl shadow-lg shadow-brand-600/20"
          {...swipeHandlers}
        >
          <div
            style={getSwipeTrackStyle(
              activeIndex,
              announcements.length,
              swipeOffsetX,
              isSwiping,
              containerWidth,
            )}
          >
            {announcements.map((announcement) => {
              const title = getAnnouncementTitle(announcement, lang);
              const excerpt = announcementExcerpt(
                getAnnouncementContent(announcement, lang),
              );

              return (
                <div
                  key={announcement.id}
                  className={`relative min-w-full shrink-0 bg-linear-to-br from-brand-600 to-brand-700 p-5 text-white ${
                    announcements.length > 1 ? "pb-10" : ""
                  }`}
                  style={{ width: getSwipePanelWidth(announcements.length) }}
                  aria-hidden={announcement.id === activeAnnouncement.id ? undefined : true}
                >
                  <div className="relative z-10">
                    <div className="mb-2 flex items-center gap-1.5 opacity-90">
                      <Megaphone
                        className="h-4 w-4 text-yellow-300"
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                        {t("dash_announcement")}
                      </span>
                    </div>
                    <h4 className="mb-2 line-clamp-2 text-lg font-bold leading-tight">
                      {title}
                    </h4>
                    <p className="mb-4 line-clamp-2 pr-8 text-xs leading-relaxed text-brand-100 opacity-90">
                      {excerpt || "Buka detail untuk membaca pengumuman lengkap."}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpen(announcement.id)}
                      className="flex w-fit cursor-pointer items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
                    >
                      Lihat Detail <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <Megaphone
                    className="pointer-events-none absolute -bottom-6 -right-4 h-32 w-32 -rotate-12 text-white opacity-10"
                    aria-hidden="true"
                  />
                </div>
              );
            })}
          </div>

          {announcements.length > 1 && (
            <div
              data-no-tab-swipe
              className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5"
              aria-label="Navigasi pengumuman"
            >
              {announcements.map((announcement, index) => (
                <button
                  key={announcement.id}
                  type="button"
                  data-no-tab-swipe
                  onClick={() => setActiveIndex(index)}
                  className={`pointer-events-auto h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    index === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/50"
                  }`}
                  aria-label={`Tampilkan pengumuman ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
          <Megaphone
            className="mx-auto mb-2 h-6 w-6 text-slate-300"
            aria-hidden="true"
          />
          <p className="text-xs font-semibold text-slate-500">
            Belum ada pengumuman
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Info terbaru dari akademi akan tampil di sini.
          </p>
        </div>
      )}
    </div>
  );
}
