"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePwaUserStore, hasAuthSession } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { homePathForUser } from "@/lib/nav/role-nav";
import { IdleSessionHost } from "@/components/auth/idle-session-host";
import { SubscriptionGate } from "@/components/subscription/subscription-gate";

export function AuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthRoute = pathname === "/";
  const isOfflineRoute = pathname.includes("/offline");
  const [hydrated, setHydrated] = useState(false);
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);

  useEffect(() => {
    const finish = () => setHydrated(true);
    if (usePwaUserStore.persist.hasHydrated()) finish();
    const unsub = usePwaUserStore.persist.onFinishHydration(finish);
    return unsub;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isAuthRoute) root.dataset.route = "auth";
    else delete root.dataset.route;
    return () => {
      delete root.dataset.route;
    };
  }, [isAuthRoute]);

  useEffect(() => {
    if (!hydrated) return;

    tokenStore.markOpen();
    if (isAuthenticated && !tokenStore.get()) {
      usePwaUserStore.getState().clearSession();
    }

    const sessionOk = hasAuthSession();
    if (isAuthRoute && sessionOk) {
      const user = usePwaUserStore.getState().user;
      router.replace(user ? homePathForUser(user) : `/siswa/dashboard`);
      return;
    }

    if (!isAuthRoute && !isOfflineRoute && !sessionOk) {
      router.replace("/");
    }
  }, [hydrated, isAuthRoute, isOfflineRoute, isAuthenticated, router]);

  useEffect(() => {
    const onHide = () => tokenStore.markClosed();
    const onShow = () => {
      tokenStore.markOpen();
      if (usePwaUserStore.getState().isAuthenticated && !tokenStore.get()) {
        usePwaUserStore.getState().clearSession();
      }
    };

    const onVisibility = () => {
      if (document.hidden) onHide();
      else onShow();
    };

    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const sessionOk = hydrated && hasAuthSession();

  if (
    !hydrated ||
    (isAuthRoute && sessionOk) ||
    (!isAuthRoute && !isOfflineRoute && !sessionOk)
  ) {
    const label = !hydrated
      ? "Memuat Portal Akademi..."
      : sessionOk
        ? "Masuk ke portal..."
        : "Mengalihkan ke login...";
    return (
      <div
        className="flex flex-col min-h-screen items-center justify-center bg-slate-50"
        suppressHydrationWarning
      >
        <div
          className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"
          suppressHydrationWarning
        />
        <p className="mt-2 text-xs font-medium text-slate-400" suppressHydrationWarning>
          {label}
        </p>
      </div>
    );
  }

  return (
    <>
      <SubscriptionGate>{children}</SubscriptionGate>
      <IdleSessionHost />
    </>
  );
}
