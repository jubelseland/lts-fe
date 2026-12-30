"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CircleCheck, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "warning" | "success";

const TONES: Record<Tone, { icon: typeof Clock; badge: string; bar: string; track: string }> = {
  warning: {
    icon: Clock,
    badge: "bg-amber-50 text-amber-600 ring-amber-200/70",
    bar: "bg-amber-500",
    track: "bg-amber-100/70",
  },
  success: {
    icon: CircleCheck,
    badge: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    bar: "bg-emerald-500",
    track: "bg-emerald-100/70",
  },
};

/**
 * Small notice that drops in from the top of the auth screen and can be closed.
 * `progress` (0–1) draws a thin bar along the bottom edge, e.g. time left on a lock.
 */
export function AuthNotice({
  tone,
  title,
  description,
  progress,
  autoCloseMs,
  onClose,
}: {
  tone: Tone;
  title: string;
  description: ReactNode;
  progress?: number;
  autoCloseMs?: number;
  onClose: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const { icon: Icon, badge, bar, track } = TONES[tone];

  useEffect(() => {
    if (!autoCloseMs) return;
    const timer = window.setTimeout(() => setLeaving(true), autoCloseMs);
    return () => window.clearTimeout(timer);
  }, [autoCloseMs]);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--safe-top)+0.25rem)] z-30 flex justify-center px-4">
      <div
        role="status"
        onAnimationEnd={() => {
          if (leaving) onClose();
        }}
        className={cn(
          "pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl bg-white/95 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.45)] ring-1 ring-slate-900/[0.06] backdrop-blur-xl",
          leaving
            ? "animate-out fade-out slide-out-to-top-3 duration-200 ease-in fill-mode-forwards"
            : "animate-in fade-in slide-in-from-top-3 duration-300 ease-out",
          "motion-reduce:animate-none"
        )}
      >
        <div className="flex items-center gap-3 py-3 pr-2 pl-3">
          <span
            className={cn("flex size-9 shrink-0 items-center justify-center rounded-full ring-1", badge)}
            aria-hidden="true"
          >
            <Icon className="size-[18px]" strokeWidth={2.25} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] leading-tight font-semibold text-slate-900">{title}</p>
            <p className="mt-0.5 text-xs leading-snug text-slate-500">{description}</p>
          </div>
          <button
            type="button"
            onClick={() => setLeaving(true)}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-[#2B3990]/40 focus-visible:outline-none active:scale-95"
            aria-label="Tutup notifikasi"
          >
            <X className="size-4" />
          </button>
        </div>
        {progress !== undefined && (
          <div className={cn("absolute inset-x-0 bottom-0 h-[3px]", track)} aria-hidden="true">
            <div
              className={cn("h-full origin-left transition-transform duration-1000 ease-linear", bar)}
              style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
