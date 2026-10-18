"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { hasPersistentPwaSession } from "@/lib/auth/session-policy";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  IDLE_MS,
  WARN_SEC,
  useIdleSessionStore,
} from "@/store/idle-session-store";

export function useIdleSession(onExpire: () => void) {
  const pathname = usePathname();
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  const persistSession = usePwaUserStore((state) =>
    hasPersistentPwaSession(state.user),
  );
  const enabled =
    isAuthenticated && !persistSession && !pathname.includes("/auth");
  const phase = useIdleSessionStore((state) => state.phase);
  const remaining = useIdleSessionStore((state) => state.remaining);
  const onExpireRef = useRef(onExpire);
  const idleTimerRef = useRef<number>(0);
  const warnTimerRef = useRef<number>(0);
  const lastActivityRef = useRef(Date.now());
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const store = useIdleSessionStore.getState();
    if (!enabled) {
      store.stop();
      window.clearTimeout(idleTimerRef.current);
      window.clearInterval(warnTimerRef.current);
      return;
    }

    store.watch();
    lastActivityRef.current = Date.now();

    const scheduleIdle = (delay = IDLE_MS) => {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        useIdleSessionStore.getState().warn();
      }, Math.max(0, delay));
    };

    const onActivity = () => {
      if (useIdleSessionStore.getState().phase === "warning") return;
      lastActivityRef.current = Date.now();
      scheduleIdle();
    };

    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        window.clearTimeout(idleTimerRef.current);
        return;
      }

      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      const awayMs = hiddenAt ? Date.now() - hiddenAt : 0;
      const idleFor = Date.now() - lastActivityRef.current;
      const current = useIdleSessionStore.getState();

      if (current.phase === "warning") {
        if (awayMs >= current.remaining * 1000) {
          onExpireRef.current();
        }
        return;
      }

      if (idleFor >= IDLE_MS) {
        current.warn();
        return;
      }
      scheduleIdle(IDLE_MS - idleFor);
    };

    scheduleIdle();
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("scroll", onActivity, { capture: true, passive: true });
    window.addEventListener("touchstart", onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(idleTimerRef.current);
      window.clearInterval(warnTimerRef.current);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onActivity, true);
      window.removeEventListener("touchstart", onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || phase !== "warning") {
      window.clearInterval(warnTimerRef.current);
      return;
    }

    warnTimerRef.current = window.setInterval(() => {
      if (document.hidden) return;
      useIdleSessionStore.getState().tick();
    }, 1000);

    return () => window.clearInterval(warnTimerRef.current);
  }, [enabled, phase]);

  useEffect(() => {
    if (enabled && phase === "warning" && remaining <= 0) {
      onExpireRef.current();
    }
  }, [enabled, phase, remaining]);

  return {
    enabled,
    warning: enabled && phase === "warning",
    remaining: phase === "warning" ? remaining : WARN_SEC,
    stay: () => {
      lastActivityRef.current = Date.now();
      useIdleSessionStore.getState().stay();
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        useIdleSessionStore.getState().warn();
      }, IDLE_MS);
    },
  };
}
