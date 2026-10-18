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
        description: "Buka LTS langsung dari ikon di HP kamu.",
        duration: 2200,
      });
    }
  };

  return (
    <GlassBottomSheet open={open} onClose={closeForSession} labelledBy="pwa-install-title" variant="light">
      <div className="flex items-center gap-3 pr-8 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shadow-sm">
          <Image src="/images/logo-lts.png" alt="LTS Logo" width={40} height={40} className="object-contain" />
        </div>
        <div>
          <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold text-[#C91D2E]">
            <Sparkles className="w-3 h-3 text-[#C91D2E]" />
            Portal PWA
          </p>
          <h3
            id="pwa-install-title"
            className="text-lg font-black italic tracking-wide uppercase text-[#C91D2E]"
          >
            Pasang LTS
          </h3>
        </div>
      </div>

      <p className="text-sm text-slate-600 font-normal leading-relaxed mb-5">
        Aplikasi belum ada di layar utama HP ini. Pasang sekali, lalu buka jadwal dan rapor tanpa lewat browser.
      </p>

      <ol className="space-y-2.5 mb-6">
        {isIos ? (
          <>
            <li className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-[#C91D2E]/10 border border-[#C91D2E]/20 flex items-center justify-center">
                <Share className="w-4 h-4 text-[#C91D2E]" />
              </span>
              <p className="text-sm text-slate-700">
                Ketuk <span className="font-bold text-slate-900">Bagikan</span> di Safari
              </p>
            </li>
            <li className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-[#C91D2E]/10 border border-[#C91D2E]/20 flex items-center justify-center">
                <PlusSquare className="w-4 h-4 text-[#C91D2E]" />
              </span>
              <p className="text-sm text-slate-700">
                Pilih <span className="font-bold text-slate-900">Tambah ke Layar Utama</span>
              </p>
            </li>
          </>
        ) : (
          <>
            <li className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-[#C91D2E]/10 border border-[#C91D2E]/20 flex items-center justify-center">
                {hasNativePrompt ? (
                  <Download className="w-4 h-4 text-[#C91D2E]" />
                ) : (
                  <Globe className="w-4 h-4 text-[#C91D2E]" />
                )}
              </span>
              <p className="text-sm text-slate-700">
                {hasNativePrompt
                  ? "Tekan pasang, lalu konfirmasi di dialog Chrome."
                  : "Buka menu Chrome di pojok kanan atas."}
              </p>
            </li>
            <li className="flex items-center gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-3">
              <span className="w-8 h-8 rounded-full bg-[#C91D2E]/10 border border-[#C91D2E]/20 flex items-center justify-center">
                <Download className="w-4 h-4 text-[#C91D2E]" />
              </span>
              <p className="text-sm text-slate-700">
                Pilih <span className="font-bold text-slate-900">Install app</span> atau Add to Home screen
              </p>
            </li>
          </>
        )}
      </ol>

      {!isIos && (
        <button
          type="button"
          onClick={handleInstall}
          className="w-full bg-[#C91D2E] hover:bg-[#b01826] active:scale-[0.98] text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(201,29,46,0.3)] transition-all duration-200 cursor-pointer"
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
        className={`w-full text-[11px] font-semibold text-slate-400 hover:text-slate-600 py-1 ${isIos ? "" : "mt-3"}`}
      >
        Nanti saja
      </button>
    </GlassBottomSheet>
  );
}
