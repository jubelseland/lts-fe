import { getToken, onMessage, type MessagePayload } from "firebase/messaging";
import {
  FIREBASE_VAPID_KEY,
  firebaseConfig,
  getFirebaseMessagingInstance,
} from "./firebase/config";
import { pushTokenService } from "./api/push-token/push-token.service";
import { toast } from "sonner";

/**
 * Register service worker khusus Firebase Messaging dengan config yang sesuai.
 */
async function registerFirebaseServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      {
        scope: "/",
      },
    );

    // Paksa update service worker agar browser mengambil versi terbaru dengan pembersih HTML
    try {
      await registration.update();
    } catch {
      // ignore
    }

    // Tunggu hingga service worker aktif jika sedang dalam proses install
    if (registration.installing) {
      await new Promise<void>((resolve) => {
        registration.installing?.addEventListener("statechange", function () {
          if (this.state === "activated") resolve();
        });
        setTimeout(resolve, 800);
      });
    }

    return registration;
  } catch (err) {
    console.warn("[FCM] Failed to register firebase-messaging-sw:", err);
    try {
      return await navigator.serviceWorker.ready;
    } catch {
      return null;
    }
  }
}

/**
 * Meminta permission notifikasi ke user dan mendaftarkan FCM token ke backend.
 */
export const requestNotificationPermission = async (): Promise<string | null> => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    console.warn("[FCM] Notification not supported in this browser.");
    return null;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.warn("[FCM] Notification permission was denied or dismissed:", permission);
      return null;
    }

    const messaging = await getFirebaseMessagingInstance();
    if (!messaging) {
      console.error("[FCM] Messaging instance could not be initialized. Check browser Push/Notification support or Firebase config.");
      return null;
    }

    const swRegistration = await registerFirebaseServiceWorker();
    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: swRegistration ?? undefined,
    });

    if (!token) {
      console.warn("[FCM] No registration token available.");
      return null;
    }

    // Daftarkan token ke backend via POST /api/v1/pwa/push-tokens
    await pushTokenService.register(token, "web");

    return token;
  } catch (err) {
    console.error("[FCM] Failed to get push token:", err);
    return null;
  }
};

/**
 * Menghapus registrasi push token di backend saat user logout.
 */
export const removeFCMTokenOnLogout = async (): Promise<void> => {
  try {
    await pushTokenService.unregister();
  } catch (err) {
    console.warn("[FCM] Error unregistering token on logout:", err);
  }
};

/**
 * Memainkan suara notifikasi dari public/sounds/notifikasi.wav
 */
export const playNotificationSound = () => {
  if (typeof window === "undefined") return;
  try {
    const audio = new Audio("/sounds/notifikasi.wav");
    audio.volume = 0.8;
    audio.play().catch((err) => {
      console.warn("[FCM] Notification sound autoplay prevented:", err);
    });
  } catch (err) {
    console.warn("[FCM] Failed to play notification sound:", err);
  }
};

let lastToastTime = 0;
let lastToastKey = "";

export function showNotificationToast(title: string, body: string, _url?: string) {
  const now = Date.now();
  const key = `${title}:::${body}`;
  if (lastToastKey === key && now - lastToastTime < 2500) {
    return;
  }
  lastToastKey = key;
  lastToastTime = now;

  playNotificationSound();
  toast.info(title || "Notifikasi Baru", {
    description: body || "Ada informasi baru untuk Anda.",
    duration: 5000,
  });
}

/**
 * Listener untuk pesan foreground (saat aplikasi aktif / tab sedang terbuka).
 */
let foregroundListenerInitialized = false;

export const initForegroundMessageListener = async (
  onReceived?: (payload: MessagePayload) => void,
): Promise<(() => void) | null> => {
  if (typeof window === "undefined") return null;

  try {
    const messaging = await getFirebaseMessagingInstance();
    if (!messaging) return null;

    if (foregroundListenerInitialized && !onReceived) {
      return null;
    }
    foregroundListenerInitialized = true;

    const unsubscribe = onMessage(messaging, (payload) => {
      const rawTitle =
        payload.notification?.title ||
        payload.data?.title;
      const rawBody =
        payload.notification?.body ||
        payload.data?.body;

      const cleanText = (val?: string | null, fallback = "") => {
        if (!val) return fallback;
        let text = String(val).trim();
        text = text
          .replace(/&lt;/gi, "<")
          .replace(/&gt;/gi, ">")
          .replace(/&quot;/gi, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/gi, "&")
          .replace(/&nbsp;/gi, " ");
        text = text.replace(/<[^>]*>/g, " ");
        text = text.replace(/\s+/g, " ").trim();
        return text || fallback;
      };

      const title = cleanText(rawTitle, "Notifikasi Baru");
      const body = cleanText(rawBody, "Ada informasi baru untuk Anda.");

      const targetUrl =
        payload.data?.click_action ||
        payload.data?.url ||
        payload.fcmOptions?.link;

      // Munculkan toast notifikasi di foreground dengan deduplikasi
      showNotificationToast(title, body, targetUrl);

      // Dispatch custom event agar halaman / badge unread otomatis refresh
      window.dispatchEvent(
        new CustomEvent("bbfc-notification-received", {
          detail: payload,
        }),
      );

      if (onReceived) {
        onReceived(payload);
      }
    });

    return unsubscribe;
  } catch (err) {
    console.warn("[FCM] Error setting up foreground message listener:", err);
    return null;
  }
};
