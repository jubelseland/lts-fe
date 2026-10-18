"use client";

import { useState, type ReactNode } from "react";
import { Check, Link2 } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTranslation } from "@/store/i18n-store";
import { cn } from "@/lib/utils";

interface AnnouncementShareSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
}

function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-12" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.44 9.9-9.9 0-2.65-1.03-5.14-2.9-7.01Zm-7.01 15.24h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.14.82.84-3.06-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.42 5.83c0 4.55-3.7 8.25-8.24 8.25Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z"
      />
    </svg>
  );
}

function InstagramMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-12" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 7.2A4.8 4.8 0 1 0 16.8 12 4.81 4.81 0 0 0 12 7.2Zm0 7.92A3.12 3.12 0 1 1 15.12 12 3.12 3.12 0 0 1 12 15.12ZM17.4 6.96a1.12 1.12 0 1 1-1.12-1.12 1.12 1.12 0 0 1 1.12 1.12ZM12 4.56c1.3 0 1.46.01 1.97.03 1.32.06 2.04.28 2.52.46a4.27 4.27 0 0 1 2.46 2.46c.18.48.4 1.2.46 2.52.02.51.03.67.03 1.97s-.01 1.46-.03 1.97c-.06 1.32-.28 2.04-.46 2.52a4.27 4.27 0 0 1-2.46 2.46c-.48.18-1.2.4-2.52.46-.51.02-.67.03-1.97.03s-1.46-.01-1.97-.03c-1.32-.06-2.04-.28-2.52-.46a4.27 4.27 0 0 1-2.46-2.46c-.18-.48-.4-1.2-.46-2.52-.02-.51-.03-.67-.03-1.97s.01-1.46.03-1.97c.06-1.32.28-2.04.46-2.52a4.27 4.27 0 0 1 2.46-2.46c.48-.18 1.2-.4 2.52-.46.51-.02.67-.03 1.97-.03ZM12 3c-1.33 0-1.5.01-2.02.03-1.44.07-2.43.3-3.29.63a5.84 5.84 0 0 0-3.03 3.03c-.33.86-.56 1.85-.63 3.29C3.01 10.5 3 10.67 3 12s.01 1.5.03 2.02c.07 1.44.3 2.43.63 3.29a5.84 5.84 0 0 0 3.03 3.03c.86.33 1.85.56 3.29.63 1.52.02.69.03 2.02.03s1.5-.01 2.02-.03c1.44-.07 2.43-.3 3.29-.63a5.84 5.84 0 0 0 3.03-3.03c.33-.86.56-1.85.63-3.29.02-.52.03-.69.03-2.02s-.01-1.5-.03-2.02c-.07-1.44-.3-2.43-.63-3.29a5.84 5.84 0 0 0-3.03-3.03c-.86-.33-1.85-.56-3.29-.63C13.5 3.01 13.33 3 12 3Z"
      />
    </svg>
  );
}

async function copyToClipboard(value: string) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await Promise.race([
        navigator.clipboard.writeText(value),
        new Promise((_, reject) => {
          window.setTimeout(() => reject(new Error("clipboard-timeout")), 700);
        }),
      ]);
      return;
    }
  } catch {
    // Fall through to the textarea path when permission is denied or delayed.
  }

  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.focus();
  area.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(area);
  if (!copied) {
    throw new Error("copy-failed");
  }
}

function buildShareMessage(lead: string, title: string, url: string) {
  return `${lead}\n${title}\n${url}`;
}

export function AnnouncementShareSheet({
  open,
  onClose,
  title,
}: AnnouncementShareSheetProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const shareUrl = () => window.location.href;
  const shareMessage = () =>
    buildShareMessage(t("announcement_share_lead"), title, shareUrl());

  const handleWhatsApp = () => {
    const href = `https://wa.me/?text=${encodeURIComponent(shareMessage())}`;
    window.open(href, "_blank", "noopener,noreferrer");
    onClose();
  };

  const handleInstagram = async () => {
    const popup = window.open(
      "https://www.instagram.com/",
      "_blank",
      "noopener,noreferrer",
    );

    try {
      await copyToClipboard(shareMessage());
      toast.success(t("announcement_share_instagram_ready"));
      onClose();
    } catch {
      popup?.close();
      toast.error(t("announcement_share_failed"));
    }
  };

  const handleCopy = async () => {
    try {
      await copyToClipboard(shareUrl());
      setCopied(true);
      toast.success(t("announcement_copied"));
      window.setTimeout(() => {
        setCopied(false);
        onClose();
      }, 520);
    } catch {
      toast.error(t("announcement_share_failed"));
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setCopied(false);
        onClose();
      }}
      labelledBy="announcement-share-title"
    >
      <div className="space-y-5 pb-[env(safe-area-inset-bottom)]">
        <div className="pr-8">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            {t("announcement_share")}
          </p>
          <h2
            id="announcement-share-title"
            className="mt-1 text-lg font-bold text-slate-900"
          >
            {t("announcement_share_title")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("announcement_share_hint")}
          </p>
          <p className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-medium leading-relaxed text-slate-600 line-clamp-2">
            {title}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <ShareShortcut
            label={t("announcement_share_whatsapp")}
            onClick={handleWhatsApp}
            className="bg-[#1FAF53] text-white shadow-[0_10px_18px_rgba(31,175,83,0.28)]"
          >
            <WhatsAppMark />
          </ShareShortcut>

          <ShareShortcut
            label={t("announcement_share_instagram")}
            onClick={() => void handleInstagram()}
            className="bg-linear-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white shadow-[0_10px_18px_rgba(221,42,123,0.28)]"
          >
            <InstagramMark />
          </ShareShortcut>

          <ShareShortcut
            label={t("announcement_share_copy")}
            onClick={() => void handleCopy()}
            className="bg-sky-500 text-white shadow-[0_10px_18px_rgba(14,165,233,0.28)]"
          >
            {copied ? (
              <Check className="size-8" />
            ) : (
              <Link2 className="size-8" />
            )}
          </ShareShortcut>
        </div>
      </div>
    </BottomSheet>
  );
}

function ShareShortcut({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-2.5 rounded-2xl px-1 py-1 text-center cursor-pointer"
    >
      <span
        className={cn(
          "flex size-16 items-center justify-center rounded-[22px] transition-transform group-hover:scale-[1.04] group-active:scale-95",
          className,
        )}
      >
        {children}
      </span>
      <span className="text-[11px] font-semibold text-slate-600">{label}</span>
    </button>
  );
}
