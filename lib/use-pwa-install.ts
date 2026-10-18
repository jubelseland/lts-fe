"use client";

import { useCallback, useEffect, useState } from "react";

const DISMISS_KEY = "pwa-install-dismissed-until";
const SESSION_KEY = "pwa-install-closed";
const DISMISS_DAYS = 7;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;

  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (iosStandalone) return true;

  const installedModes = [
    "standalone",
    "fullscreen",
    "minimal-ui",
    "window-controls-overlay",
  ];
  if (installedModes.some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches)) {
    return true;
  }

  const browserMode = window.matchMedia("(display-mode: browser)");
  return browserMode.media === "(display-mode: browser)" && !browserMode.matches;
}

function isIosDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const iPhone = /iPad|iPhone|iPod/.test(ua);
  const iPadOs = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return iPhone || iPadOs;
}

function isDismissed() {
  const until = window.localStorage.getItem(DISMISS_KEY);
  if (!until) return false;
  return Date.now() < Number(until);
}

function isSessionClosed() {
  return window.sessionStorage.getItem(SESSION_KEY) === "1";
}

export async function isPwaInstalledOnDevice() {
  return isStandaloneDisplay();
}

interface UsePwaInstallOptions {
  autoOpen?: boolean;
  delayMs?: number;
}

export function usePwaInstall({ autoOpen = true, delayMs = 700 }: UsePwaInstallOptions = {}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(true);
  const [isIos, setIsIos] = useState(false);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const boot = async () => {
      const installed = await isPwaInstalledOnDevice();
      if (cancelled) return;

      setIsInstalled(installed);
      setIsIos(isIosDevice());
      setReady(true);

      const forceOpen = new URLSearchParams(window.location.search).has("install");
      if (forceOpen) {
        setOpen(true);
        return;
      }

      const shouldAutoOpen =
        autoOpen && !installed && !isDismissed() && !isSessionClosed();

      if (!shouldAutoOpen) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timer = window.setTimeout(() => {
        if (!cancelled) setOpen(true);
      }, reduceMotion ? 0 : delayMs);
    };

    void boot();

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setOpen(false);
    };

    const onForceOpen = () => setOpen(true);

    const displayModeQuery = window.matchMedia("(display-mode: standalone)");
    const onDisplayMode = () => {
      if (isStandaloneDisplay()) {
        setIsInstalled(true);
        setOpen(false);
      }
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("bb:open-pwa-install", onForceOpen);
    displayModeQuery.addEventListener("change", onDisplayMode);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("bb:open-pwa-install", onForceOpen);
      displayModeQuery.removeEventListener("change", onDisplayMode);
    };
  }, [autoOpen, delayMs]);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return isIos ? "ios" : "manual";

    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === "accepted") {
      setIsInstalled(true);
      setOpen(false);
    }
    return choice.outcome;
  }, [deferredPrompt, isIos]);

  const closeForSession = useCallback(() => {
    window.sessionStorage.setItem(SESSION_KEY, "1");
    setOpen(false);
  }, []);

  const dismissForLater = useCallback(() => {
    const until = Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(DISMISS_KEY, String(until));
    window.sessionStorage.setItem(SESSION_KEY, "1");
    setOpen(false);
  }, []);

  return {
    open,
    ready,
    isInstalled,
    isIos,
    canInstall: ready && !isInstalled,
    hasNativePrompt: Boolean(deferredPrompt),
    promptInstall,
    closeForSession,
    dismissForLater,
  };
}
