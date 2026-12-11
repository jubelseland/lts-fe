"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { onSubscriptionError } from "@/lib/subscription/guard";
import { refreshSubscription } from "@/lib/subscription/refresh";
import { pageAccess } from "@/lib/subscription/rules";
import { useSubscription } from "@/lib/subscription/use-subscription";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { LockedScreen } from "./locked-screen";
import { StudentLockedHome } from "./student-locked-home";

/** Jeda minimal antar muat ulang yang dipicu error 403. */
const ERROR_REFRESH_GAP_MS = 5000;

/** Muat ulang status saat app dibuka, aktif kembali, atau server menjawab 403 langganan. */
function useSubscriptionSync() {
  const queryClient = useQueryClient();
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  const { subscription } = useSubscription();
  const lastErrorRefresh = useRef(0);
  const access = JSON.stringify([subscription?.locked ?? false, subscription?.features ?? null]);
  const previousAccess = useRef(access);

  useEffect(() => {
    if (!isAuthenticated) return;
    void refreshSubscription();

    const onVisible = () => {
      if (!document.hidden) void refreshSubscription();
    };
    document.addEventListener("visibilitychange", onVisible);
    const stopListening = onSubscriptionError(() => {
      if (Date.now() - lastErrorRefresh.current < ERROR_REFRESH_GAP_MS) return;
      lastErrorRefresh.current = Date.now();
      void refreshSubscription();
    });

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      stopListening();
    };
  }, [isAuthenticated]);

  // Akses berubah (dibayar, paket ganti): data yang tadi ditolak diambil ulang.
  useEffect(() => {
    if (previousAccess.current === access) return;
    previousAccess.current = access;
    void queryClient.invalidateQueries();
  }, [access, queryClient]);
}

export function SubscriptionGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { subscription, viewer } = useSubscription();
  const access = pageAccess(pathname, subscription, viewer);

  useSubscriptionSync();

  useEffect(() => {
    if (access !== "hidden") return;
    router.replace(pathname.startsWith("/pelatih") ? "/pelatih/dashboard" : "/siswa/dashboard");
  }, [access, pathname, router]);

  if (access === "hidden") return null;
  if (access === "locked-screen") return <LockedScreen />;
  if (access === "student-home") return <StudentLockedHome />;
  return <>{children}</>;
}
