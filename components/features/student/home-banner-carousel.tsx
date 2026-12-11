"use client";

/* eslint-disable @next/next/no-img-element -- iOS PWA blanks next/image in the dashboard carousel */

import { useEffect, useMemo, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ImageOff, RefreshCw } from "lucide-react";
import { useHomeBanners } from "@/lib/api/home/use-home";
import { useSubscription } from "@/lib/subscription/use-subscription";
import { stripHtml, getLocalizedText } from "@/lib/api/home/home.catalog";
import {
  getSwipePanelWidth,
  getSwipeTrackStyle,
  useSwipeTabs,
} from "@/lib/hooks/use-swipe-tabs";
import { useHomeUiStore } from "@/store/home-ui-store";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import type { HomeBanner } from "@/lib/api/home/home.schemas";

function BannerSkeleton() {
  return (
    <div
      className="aspect-[2.55/1] w-full animate-pulse rounded-2xl bg-white/15"
      aria-label="Memuat banner"
    />
  );
}

function sortBanners(banners: HomeBanner[]) {
  return banners
    .filter((banner) => banner.is_active)
    .slice()
    .sort((left, right) => left.sort_order - right.sort_order);
}

interface HomeBannerCarouselProps {
  detailBasePath?: "/siswa/banner" | "/pelatih/banner";
}

/** Banner termasuk modul public_content: tanpa modul itu endpoint-nya tidak dipanggil. */
export function HomeBannerCarousel(props: HomeBannerCarouselProps) {
  const { has } = useSubscription();
  return has("public_content") ? <HomeBannerSlides {...props} /> : null;
}

function HomeBannerSlides({ detailBasePath = "/siswa/banner" }: HomeBannerCarouselProps) {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useHomeBanners();
  const activeBannerIndex = useHomeUiStore((state) => state.activeBannerIndex);
  const setActiveBannerIndex = useHomeUiStore((state) => state.setActiveBannerIndex);
  const nextBanner = useHomeUiStore((state) => state.nextBanner);
  const resetBanner = useHomeUiStore((state) => state.resetBanner);
  const banners = useMemo(() => sortBanners(data ?? []), [data]);
  const bannerIds = useMemo(() => banners.map((banner) => banner.id), [banners]);

  const safeIndex = banners.length
    ? Math.min(activeBannerIndex, banners.length - 1)
    : 0;
  const activeBanner = banners[safeIndex];
  const activeBannerId = activeBanner?.id ?? bannerIds[0] ?? "__empty__";
  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeHandlers
  } = useSwipeTabs({
    value: activeBannerId,
    values: bannerIds.length > 0 ? bannerIds : ["__empty__"],
    onValueChange: (id) => {
      const nextIndex = bannerIds.indexOf(id);
      if (nextIndex >= 0) setActiveBannerIndex(nextIndex);
    },
  });

  useEffect(() => {
    resetBanner();
  }, [banners.length, resetBanner]);

  useEffect(() => {
    if (isSwiping || banners.length < 2 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => nextBanner(banners.length), 5000);
    return () => window.clearInterval(interval);
  }, [banners.length, isSwiping, nextBanner]);

  if (isLoading) return <BannerSkeleton />;

  if (isError) {
    return (
      <div className="flex aspect-[2.55/1] w-full flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-950/15 px-5 text-center">
        <ImageOff className="mb-2 h-6 w-6 text-white/70" aria-hidden="true" />
        <p className="text-xs font-semibold text-white">Banner belum dapat dimuat</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Coba lagi
        </button>
      </div>
    );
  }

  if (!activeBanner) {
    return (
      <div className="flex aspect-[2.55/1] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/25 bg-white/10 px-5 text-center">
        <ImageOff className="mb-2 h-6 w-6 text-white/70" aria-hidden="true" />
        <p className="text-xs font-semibold text-white">Belum ada banner aktif</p>
        <p className="mt-1 text-[10px] text-brand-100/80">Banner terbaru dari akademi akan tampil di sini.</p>
      </div>
    );
  }

  const openDetail = (bannerId: string) => router.push(`${detailBasePath}/${bannerId}`);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, bannerId: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openDetail(bannerId);
    }
  };

  return (
    <div
      data-allow-tab-swipe
      className="relative touch-pan-y overflow-hidden rounded-2xl"
      {...swipeHandlers}
    >
      <div style={getSwipeTrackStyle(safeIndex, banners.length, swipeOffsetX, isSwiping, containerWidth)}>
        {banners.map((banner) => {
          const description = stripHtml(getLocalizedText(banner.description) || "");

          return (
            <div
              key={banner.id}
              role="button"
              tabIndex={banner.id === activeBanner.id ? 0 : -1}
              onClick={() => openDetail(banner.id)}
              onKeyDown={(event) => handleKeyDown(event, banner.id)}
              className="relative aspect-[2.55/1] min-w-full shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-white/20 bg-slate-900/20 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B3990]"
              style={{ width: getSwipePanelWidth(banners.length) }}
              aria-label="Buka detail banner"
              aria-hidden={banner.id === activeBanner.id ? undefined : true}
            >
              {banner.image_path ? (
                // Native img: Next/Image + SW often blank the dashboard carousel in iOS PWA.
                // Detail page can still use next/image; beranda must paint immediately.
                <img
                  src={toPwaMediaUrl(banner.image_path)}
                  alt={description || "Banner Akademi"}
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-linear-to-br from-brand-700 to-brandred-700 px-6 text-center text-sm font-semibold text-white">
                  {description || "Informasi terbaru akademi"}
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-slate-950/35 to-transparent" />
            </div>
          );
        })}
      </div>

      {banners.length > 1 && (
        <div
          data-no-tab-swipe
          className="pointer-events-none absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-950/25 px-2 py-1 backdrop-blur"
        >
          {banners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              data-no-tab-swipe
              onClick={(event) => {
                event.stopPropagation();
                setActiveBannerIndex(index);
              }}
              className={`pointer-events-auto h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                index === safeIndex ? "w-5 bg-white" : "w-1.5 bg-white/60"
              }`}
              aria-label={`Tampilkan banner ${index + 1}`}
              aria-current={index === safeIndex ? "true" : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
