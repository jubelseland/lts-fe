"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Megaphone,
  Paperclip,
  RefreshCw,
  Share2,
} from "lucide-react";
import { AnnouncementRichText } from "@/components/features/announcements/announcement-rich-text";
import { AnnouncementShareSheet } from "@/components/features/announcements/announcement-share-sheet";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useAnnouncementDetail, useSsbProfile } from "@/lib/api/home/use-home";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import {
  formatAnnouncementDate,
  getAnnouncementAudienceLabel,
  getAnnouncementContent,
  getAnnouncementTitle,
  isAnnouncementVisibleForActor,
} from "@/lib/api/home/home.catalog";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";

interface AnnouncementDetailViewProps {
  announcementId?: string;
}

function DetailLoading() {
  return (
    <div className="min-h-screen bg-[#edf1f5]">
      <div className="mx-auto max-w-lg px-4 pt-5">
        <div className="flex items-center justify-between">
          <div className="h-10 w-10 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
          <div className="h-10 w-10 animate-pulse rounded-2xl bg-slate-200" />
        </div>
        <div className="mt-4 overflow-hidden rounded-[28px] bg-white shadow-sm">
          <div className="h-64 animate-pulse bg-[#0d47a1]" />
          <div className="h-72 animate-pulse bg-white" />
        </div>
      </div>
    </div>
  );
}

function DetailUnavailable({ onBack, onRetry, canRetry }: {
  onBack: () => void;
  onRetry: () => void;
  canRetry: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#edf1f5] px-6 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#092c4d] text-[#f26b3f] shadow-lg shadow-[#092c4d]/15">
        <Megaphone className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-base font-extrabold tracking-tight text-[#092c4d]">Pengumuman tidak tersedia</p>
      <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
        Konten ini mungkin sudah berakhir atau belum ditujukan untuk akunmu.
      </p>
      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#092c4d] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali
        </button>
        {canRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f26b3f] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#f26b3f]/20 transition hover:bg-[#dc5930] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f] focus-visible:ring-offset-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba lagi
          </button>
        )}
      </div>
    </div>
  );
}

export function AnnouncementDetailView({ announcementId }: AnnouncementDetailViewProps) {
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const actor = usePwaUserStore((state) => state.user?.active_actor || state.user?.role);
  const [shareOpen, setShareOpen] = useState(false);
  const { data: announcement, isLoading, isError, refetch } = useAnnouncementDetail(announcementId);
  const { data: ssbProfile } = useSsbProfile();

  if (isLoading) return <DetailLoading />;

  if (
    isError ||
    !announcement ||
    !isAnnouncementVisibleForActor(announcement, actor)
  ) {
    return (
      <DetailUnavailable
        onBack={goBack}
        onRetry={() => void refetch()}
        canRetry={isError}
      />
    );
  }

  const title = getAnnouncementTitle(announcement, lang);
  const content = getAnnouncementContent(announcement, lang);
  const audience = getAnnouncementAudienceLabel(announcement, lang);
  const ssbName = (ssbProfile?.name?.trim() || "Liga Top Skor").replace(/\bSSB\b/g, "Akademi");
  const ssbLogo = ssbProfile?.image?.trim() || "/images/logo-lts-emblem.png";

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-28 text-[#092c4d]">
      <header className="sticky top-0 z-30 mx-auto flex max-w-lg items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4">
        <button
          type="button"
          onClick={goBack}
          aria-label="Kembali"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#0d47a1] transition hover:bg-[#edf3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={toPwaMediaUrl(ssbLogo) || "/images/logo-lts-emblem.png"} alt={ssbName} className="h-8 w-8 rounded-full bg-white object-cover ring-1 ring-slate-200" />
          <p className="truncate text-xs font-extrabold text-[#092c4d]">{ssbName}</p>
        </div>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label={t("announcement_share")}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#0d47a1] transition hover:bg-[#edf3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      <main className="mx-auto max-w-lg bg-white px-5 pb-10 sm:px-7">
        <div className="pt-7">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0ea] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#e45d36]">
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            {t("dash_announcement")}
          </span>
          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-400">
            <span>{ssbName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatAnnouncementDate(announcement.published_at, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#0d47a1]">{audience}</span>
          </p>
          <h1 className="mt-4 text-[clamp(2rem,8vw,3.15rem)] font-black leading-[1.02] tracking-[-0.06em] text-[#102a43]">
            {title}
          </h1>
        </div>

        {announcement.attachment_path && (
          <figure className="mt-7">
            <div className="aspect-[1.65/1] overflow-hidden rounded-[24px] bg-slate-100 ring-1 ring-slate-200">
              <img
                src={announcement.attachment_path}
                alt={`${title} — lampiran`}
                className="block h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 flex items-center gap-2 px-1 text-[10px] font-semibold text-slate-400">
              <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
              Lampiran
            </figcaption>
          </figure>
        )}

        <section className="mt-8 border-t border-slate-200 pt-7">
          <div className="mb-5 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#f26b3f]" aria-hidden="true" />
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#e45d36]">Isi pengumuman</p>
          </div>
          <AnnouncementRichText
            content={content || "Tidak ada isi pengumuman."}
            className="text-[15px] leading-7 text-slate-600"
          />
        </section>

        <footer className="mt-8 flex items-center gap-2 border-t border-slate-100 pt-4 text-[10px] font-semibold text-slate-400">
          <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          <span>Pengumuman resmi {ssbName}</span>
        </footer>
      </main>

      <MobileDock />

      <AnnouncementShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={title}
      />
    </div>
  );
}
