"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import {
  initForegroundMessageListener,
  playNotificationSound,
  requestNotificationPermission,
  showNotificationToast,
} from "@/lib/push-notifications";
import { notificationQueryKeys } from "@/lib/api/notifications/use-notifications";
import { pushTokenService } from "@/lib/api/push-token/push-token.service";

export function PushNotificationSync() {
  const queryClient = useQueryClient();
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const token = tokenStore.get();
    if (!isAuthenticated || !token) return;

    // 1. Setup listener foreground bawaan
    let unsubscribe: (() => void) | null = null;
    initForegroundMessageListener().then((unsub) => {
      unsubscribe = unsub;
    });

    // 2. Listener event internal ketika ada notifikasi masuk
    const handleNotificationEvent = () => {
      queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.all,
      });
    };

    // 3. Listener pesan dari Service Worker (menjamin Toast & suara selalu aktif)
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === "PLAY_NOTIFICATION_SOUND") {
        playNotificationSound();
      } else if (event.data?.type === "FOREGROUND_NOTIFICATION") {
        const payload = event.data?.payload;
        if (payload) {
          showNotificationToast(
            payload.title || "Notifikasi Baru",
            payload.body || "Ada informasi baru untuk Anda.",
            payload.url,
          );
        }
        window.dispatchEvent(
          new CustomEvent("bbfc-notification-received", {
            detail: payload,
          }),
        );
        queryClient.invalidateQueries({
          queryKey: notificationQueryKeys.all,
        });
      }
    };

    window.addEventListener("bbfc-notification-received", handleNotificationEvent);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", handleServiceWorkerMessage);
    }

    // 4. Pastikan Service Worker Firebase selalu ter-update ke versi terbaru
    if ("Notification" in window && Notification.permission === "granted" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/firebase-messaging-sw.js", { scope: "/" })
        .then((registration) => {
          registration.update().catch(() => {});
        })
        .catch((err) => {
          console.warn("[FCM] SW update check failed:", err);
        });

      const existingRegistrationId = pushTokenService.getSavedRegistrationId();
      if (!existingRegistrationId) {
        requestNotificationPermission().catch((err) => {
          console.warn("[FCM] Auto sync token failed:", err);
        });
      }
    }

    return () => {
      if (unsubscribe) unsubscribe();
      window.removeEventListener("bbfc-notification-received", handleNotificationEvent);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", handleServiceWorkerMessage);
      }
    };
  }, [isAuthenticated, queryClient]);

  return null;
}
