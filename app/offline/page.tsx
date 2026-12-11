"use client";

import Image from "next/image";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-slate-950 text-white font-sans select-none">
      <div className="absolute inset-0 bg-[url('/images/bg-liga-top-skor.webp')] bg-cover bg-top" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C1238]/80 via-transparent to-transparent" />

      <div className="relative z-10 flex-1 flex flex-col justify-between p-7">
        <div className="pt-12 text-center">
          <Image
            src="/images/logo-lts.png"
            alt="Logo Liga Top Skor"
            width={855}
            height={492}
            unoptimized
            className="mx-auto h-auto w-52"
          />
        </div>

        <div className="pb-6 text-center flex flex-col items-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-white" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <h1 className="text-2xl font-bold tracking-tight drop-shadow">
              Kamu sedang offline.
            </h1>
            <p className="text-xs text-slate-200/90 font-light leading-relaxed drop-shadow">
              Cek Wi-Fi atau data seluler, lalu buka ulang portal latihan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full bg-[#BE1E2D] hover:bg-[#9E1724] active:scale-[0.98] text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(190,30,45,0.35)] transition-all duration-200"
          >
            <span className="text-sm tracking-wide font-extrabold uppercase">
              Coba Lagi
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
