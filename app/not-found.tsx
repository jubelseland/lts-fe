"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Home } from "lucide-react";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { homePathForUser } from "@/lib/nav/role-nav";

export default function NotFound() {
  const user = usePwaUserStore((state) => state.user);
  const homePath = user ? homePathForUser(user) : "/auth";

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center select-none font-sans">
      <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 mb-4 shadow-xs">
        <AlertCircle className="w-8 h-8" />
      </div>
      <h1 className="text-xl font-black text-slate-800 tracking-tight mb-2">
        Halaman Tidak Ditemukan
      </h1>
      <p className="text-xs text-slate-500 max-w-xs mb-6 font-medium leading-relaxed">
        Halaman yang Anda tuju tidak tersedia atau rute telah dipindahkan.
      </p>

      <Link
        href={homePath}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold shadow-md transition-all"
      >
        <Home className="w-4 h-4" />
        <span>Kembali ke Beranda</span>
      </Link>
    </div>
  );
}
