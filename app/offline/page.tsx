"use client";

import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-slate-950 text-white font-sans select-none">
      <div className="absolute inset-0 bg-[url('/img1.jpeg')] bg-cover bg-center brightness-50" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-slate-900/60" />

      <div className="relative z-10 flex-1 flex flex-col justify-between p-7">
        <div className="pt-12 text-center">
          <span className="text-3xl font-black tracking-wider uppercase italic drop-shadow-md text-[#C91D2E]">
            LIGA TOPSKOR
          </span>
        </div>

        <div className="pb-6 text-center flex flex-col items-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center">
            <WifiOff className="w-6 h-6 text-amber-300" />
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
            className="w-full bg-[#C91D2E] hover:bg-[#b01826] active:scale-[0.98] text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(201,29,46,0.3)] transition-all duration-200"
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
