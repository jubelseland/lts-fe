"use client";

import { ArrowLeft, ImageOff, RefreshCw } from "lucide-react";
import Image from "next/image";
import { AnnouncementRichText } from "@/components/features/announcements/announcement-rich-text";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useHomeBannerDetail, useSsbProfile } from "@/lib/api/home/use-home";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

interface HomeBannerDetailViewProps {
  bannerId?: string;
}

export function HomeBannerDetailView({ bannerId }: HomeBannerDetailViewProps) {
  const { goBack } = useSectionBack();
  const { data: banner, isLoading, isError, refetch } = useHomeBannerDetail(bannerId);
  const { data: ssbProfile } = useSsbProfile();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#edf1f5]">
        <div className="mx-auto max-w-lg px-4 pt-[calc(var(--safe-top)+0.75rem)]">
          <div className="h-10 w-10 animate-pulse rounded-2xl bg-slate-200" />
          <div className="mt-7 h-64 animate-pulse rounded-[28px] bg-slate-200" />
          <div className="mt-4 h-40 animate-pulse rounded-[28px] bg-white" />
        </div>
      </div>
    );
  }

  if (isError || !banner) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#edf1f5] px-6 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#092c4d] text-[#f26b3f]">
          <ImageOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-base font-extrabold tracking-tight text-[#092c4d]">Banner tidak tersedia</p>
        <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
          Banner ini mungkin sudah tidak aktif atau belum bisa diakses.
        </p>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#092c4d] shadow-sm ring-1 ring-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali
          </button>
          {isError && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f26b3f] px-4 py-2.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f] focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  const rawSsbName = ssbProfile?.name?.trim() || "";
  const ssbName =
    !rawSsbName || rawSsbName.toLowerCase().includes("binna")
      ? "Liga TopSkor"
      : rawSsbName.replace(/\bSSB\b/g, "Akademi");
  const ssbLogo =
    !ssbProfile?.image || ssbProfile.image.toLowerCase().includes("binna")
      ? "/images/logo-lts.png"
      : ssbProfile.image;

  return (
    <div className="min-h-screen bg-white pb-28 text-[#092c4d]">
      <header className="sticky top-0 z-30 mx-auto flex max-w-lg items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4">
        <button
          type="button"
          onClick={goBack}
          aria-label="Kembali"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#C91D2E] transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C91D2E]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
            <Image
              fill
              unoptimized
              src={toPwaMediaUrl(ssbLogo) || "/bb.png"}
              alt={ssbName}
              sizes="32px"
              className="object-cover"
            />
          </div>
          <p className="truncate text-xs font-extrabold text-[#092c4d]">{ssbName}</p>
        </div>
        <span className="h-9 w-9" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-lg bg-white px-5 pb-10 sm:px-7">
        <div className="pt-7">
          <span className="inline-flex rounded-full bg-rose-50 border border-rose-200 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#C91D2E]">
            Banner beranda
          </span>
          <p className="mt-4 text-[11px] font-medium text-slate-400">
            {ssbName} <span className="px-1" aria-hidden="true">·</span> Media {String(banner.sort_order + 1).padStart(2, "0")}
          </p>
          <h1 className="mt-4 text-[clamp(2rem,8vw,3.15rem)] font-black leading-[1.02] tracking-[-0.06em] text-[#102a43]">
            Banner beranda
          </h1>
        </div>

        <figure className="mt-7">
          <div className="relative flex aspect-[1.65/1] items-center justify-center overflow-hidden rounded-[24px] bg-[#C91D2E] p-2 ring-1 ring-slate-200">
            {banner.image_path ? (
              <Image
                fill
                unoptimized
                src={toPwaMediaUrl(banner.image_path)}
                alt={`${ssbName} — banner beranda`}
                sizes="(max-width: 640px) 100vw, 512px"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-center text-white/85">
                <ImageOff className="h-7 w-7" aria-hidden="true" />
                <span className="text-xs font-semibold">Media banner belum tersedia</span>
              </div>
            )}
          </div>
          <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 text-[11px] font-semibold text-slate-400">
            <span>Tampil di halaman utama</span>
            <span className={banner.is_active ? "text-emerald-600" : "text-slate-400"}>
              {banner.is_active ? "Aktif" : "Tidak aktif"}
            </span>
          </figcaption>
        </figure>

        {getLocalizedText(banner.description) && (
          <section className="mt-8 border-t border-slate-200 pt-7">
            <p className="mb-5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C91D2E]">Keterangan</p>
            <AnnouncementRichText
              content={getLocalizedText(banner.description)}
              className="text-[15px] leading-7 text-slate-600"
            />
          </section>
        )}

        <p className="border-t border-slate-100 px-1 pb-6 pt-5 text-[10px] font-semibold text-slate-400">
          Liga TopSkor
        </p>
      </main>

      <MobileDock />
    </div>
  );
}
