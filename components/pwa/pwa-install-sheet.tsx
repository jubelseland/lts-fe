"use client";

import Image from "next/image";
import { Download, Share, PlusSquare, Globe, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { GlassBottomSheet } from "@/components/ui/glass-bottom-sheet";
import { usePwaInstall } from "@/lib/use-pwa-install";

interface PwaInstallSheetProps {
  autoOpen?: boolean;
  delayMs?: number;
}

export function PwaInstallSheet({ autoOpen = true, delayMs = 700 }: PwaInstallSheetProps) {
  const { open, isInstalled, isIos, hasNativePrompt, promptInstall, closeForSession, dismissForLater } =
    usePwaInstall({ autoOpen, delayMs });

  if (isInstalled) return null;

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result === "accepted") {
      toast.success("Aplikasi siap di layar utama", {
        description: "Buka Liga Top Skor langsung dari ikon di HP kamu.",
        duration: 2200,
      });
    }
  };

  return (
    <GlassBottomSheet open={open} onClose={closeForSession} labelledBy="pwa-install-title">
      <div className="flex items-center gap-3 pr-8 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-white border border-white/20 overflow-hidden flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
          <Image src="/images/logo-lts-emblem.png" alt="" width={40} height={40} className="object-contain" />
        </div>
        <div>
          <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-semibold text-amber-300">
            <Sparkles className="w-3 h-3" />
            Portal PWA
          </p>
          <h3
            id="pwa-install-title"
            className="text-lg font-black italic tracking-wide uppercase text-white"
          >
            Pasang Liga Top Skor
          </h3>
        </div>
      </div>

      <p className="text-sm text-white/80 font-light leading-relaxed mb-5">
        Aplikasi belum ada di layar utama HP ini. Pasang sekali, lalu buka jadwal dan rapor tanpa lewat browser.
      </p>

      <ol className="space-y-2.5 mb-6">
        {isIos ? (
          <>
            <li className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                <Share className="w-4 h-4 text-amber-300" />
              </span>
              <p className="text-sm text-white/90">
                Ketuk <span className="font-bold text-white">Bagikan</span> di Safari
              </p>
            </li>
            <li className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                <PlusSquare className="w-4 h-4 text-amber-300" />
              </span>
              <p className="text-sm text-white/90">
                Pilih <span className="font-bold text-white">Tambah ke Layar Utama</span>
              </p>
            </li>
          </>
        ) : (
          <>
            <li className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                {hasNativePrompt ? (
                  <Download className="w-4 h-4 text-amber-300" />
                ) : (
                  <Globe className="w-4 h-4 text-amber-300" />
                )}
              </span>
              <p className="text-sm text-white/90">
                {hasNativePrompt
                  ? "Tekan pasang, lalu konfirmasi di dialog Chrome."
                  : "Buka menu Chrome di pojok kanan atas."}
              </p>
            </li>
            <li className="flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                <Download className="w-4 h-4 text-amber-300" />
              </span>
              <p className="text-sm text-white/90">
                Pilih <span className="font-bold text-white">Install app</span> atau Add to Home screen
              </p>
            </li>
          </>
        )}
      </ol>

      {!isIos && (
        <button
          type="button"
          onClick={handleInstall}
          className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(190,30,45,0.35)] transition-all duration-200 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center gap-2 text-sm tracking-wide font-extrabold uppercase">
            <Download className="w-4 h-4" />
            Pasang Sekarang
          </span>
        </button>
      )}

      <button
        type="button"
        onClick={dismissForLater}
        className={`w-full text-[11px] font-semibold text-white/55 hover:text-white py-1 ${isIos ? "" : "mt-3"}`}
      >
        Nanti saja
      </button>
    </GlassBottomSheet>
  );
}
