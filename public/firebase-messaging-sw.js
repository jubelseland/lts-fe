/* eslint-disable no-undef */
// Service Worker Version: 1.0.7 - Production clean logs, requireInteraction, and HTML cleaner

// 1. Helper untuk membersihkan tag HTML (<p>, <br>, <strong>, dll)
function cleanNotificationText(val, fallback = "") {
  if (!val) return fallback;
  let text = String(val).trim();
  text = text
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ");
  // Hapus semua tag HTML
  text = text.replace(/<[^>]*>/g, " ");
  text = text.replace(/\s+/g, " ").trim();
  return text || fallback;
}

// 2. Intersep Event Push Native
// Push pembayaran tagihan tidak membawa url; id tagihannya ada di source_id.
function billPaymentUrl(data) {
  const isBillPayment =
    /^finance_payment_(settled|rejected)$/.test(data?.type || "") &&
    /FinanceBill$/.test(data?.source_type || "") &&
    data?.source_id;
  return isBillPayment ? "/siswa/pembayaran?bill=" + encodeURIComponent(data.source_id) : "";
}

// Pengingat langganan hanya untuk admin SSB dan tidak punya halaman di PWA: buka daftar notifikasinya.
function subscriptionReminderUrl(data) {
  return data?.type === "subscription_reminder" ? "/pelatih/notifikasi" : "";
}

self.addEventListener("push", (event) => {
  // Hentikan listener bawaan Firebase SDK agar tidak memunculkan notifikasi mentah dengan tag <p>
  event.stopImmediatePropagation();

  const handlePush = async () => {
    let raw = {};
    if (event.data) {
      try {
        raw = event.data.json();
      } catch {
        try {
          raw = { notification: { body: event.data.text() } };
        } catch {
          raw = {};
        }
      }
    }

    const rawTitle =
      raw.notification?.title ||
      raw.data?.title ||
      raw.title;

    const rawBody =
      raw.notification?.body ||
      raw.data?.body ||
      raw.body;

    const title = cleanNotificationText(rawTitle, "Liga Top Skor");
    const body = cleanNotificationText(rawBody, "Ada notifikasi baru untuk Anda.");

    const origin = self.location ? self.location.origin : "";
    const icon =
      raw.notification?.icon ||
      raw.data?.icon ||
      (origin ? `${origin}/icon-192x192.png` : "/icon-192x192.png");

    const badge = origin ? `${origin}/favicon-32x32.png` : "/favicon-32x32.png";

    const url =
      subscriptionReminderUrl(raw.data) ||
      raw.data?.click_action ||
      raw.data?.url ||
      billPaymentUrl(raw.data) ||
      raw.fcmOptions?.link ||
      "/siswa/notifikasi";

    // 1. Teruskan ke tab aplikasi yang aktif (jika ada) agar Toast & refresh state berjalan
    try {
      const windowClients = await clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windowClients) {
        client.postMessage({
          type: "FOREGROUND_NOTIFICATION",
          payload: {
            title,
            body,
            icon,
            url,
            data: raw.data || {},
          },
        });
      }
    } catch (clientErr) {
      console.warn("[firebase-messaging-sw.js] Failed to postMessage to clients:", clientErr);
    }

    const uniqueTag =
      raw.data?.id || raw.messageId
        ? String(raw.data?.id || raw.messageId)
        : "lts-notif-" + Date.now();

    // 2. Munculkan System Notification Popup (OS banner di Windows / Android)
    const options = {
      body,
      icon,
      badge,
      sound: "/sounds/notifikasi.wav",
      silent: false, // Wajib false agar sistem membunyikan suara
      renotify: true, // Wajib true agar browser tidak membungkam notifikasi berturut-turut
      requireInteraction: true, // WAJIB TRUE agar banner popup tetap muncul di layar & tidak langsung hilang
      vibrate: [200, 100, 200],
      tag: uniqueTag,
      data: {
        ...raw.data,
        url,
      },
    };

    try {
      await self.registration.showNotification(title, options);
    } catch (showErr) {
      console.error("[firebase-messaging-sw.js] showNotification failed:", showErr);
    }
  };

  event.waitUntil(handlePush());
});

// 3. Import Firebase SDK
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");

const firebaseConfig = {
  apiKey: "AIzaSyBd4xOzqqY9-kmBd2v7lnSM2bb0ZY3KVSU",
  authDomain: "ssb-binna-banua-staging.firebaseapp.com",
  projectId: "ssb-binna-banua-staging",
  storageBucket: "ssb-binna-banua-staging.firebasestorage.app",
  messagingSenderId: "98651586635",
  appId: "1:98651586635:web:b027178c03a69284898dce",
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const messaging = firebase.messaging();

// Pastikan Service Worker baru langsung aktif
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

// Handler cadangan FCM
messaging.onBackgroundMessage((payload) => {

  const rawTitle =
    payload.notification?.title ||
    payload.data?.title;

  const rawBody =
    payload.notification?.body ||
    payload.data?.body;

  const title = cleanNotificationText(rawTitle, "Liga Top Skor");
  const body = cleanNotificationText(rawBody, "Ada notifikasi baru untuk Anda.");

  const origin = self.location ? self.location.origin : "";
  const icon =
    payload.notification?.icon ||
    payload.data?.icon ||
    (origin ? `${origin}/icon-192x192.png` : "/icon-192x192.png");

  const badge = origin ? `${origin}/favicon-32x32.png` : "/favicon-32x32.png";

  const url =
    subscriptionReminderUrl(payload.data) ||
    payload.data?.click_action ||
    payload.data?.url ||
    billPaymentUrl(payload.data) ||
    payload.fcmOptions?.link ||
    "/siswa/notifikasi";

  clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
    for (const client of windowClients) {
      client.postMessage({
        type: "FOREGROUND_NOTIFICATION",
        payload: {
          title,
          body,
          icon,
          url,
          data: payload.data || {},
        },
      });
    }
  });

  const uniqueTag =
    payload.data?.id || payload.messageId
      ? String(payload.data?.id || payload.messageId)
      : "lts-notif-" + Date.now();

  const notificationOptions = {
    body,
    icon,
    badge,
    sound: "/sounds/notifikasi.wav",
    silent: false,
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200],
    tag: uniqueTag,
    data: {
      ...payload.data,
      url,
    },
  };

  return self.registration.showNotification(title, notificationOptions);
});

// Listener klik notifikasi
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/siswa/notifikasi";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            client.focus();
            if (client.url !== targetUrl && "navigate" in client) {
              client.navigate(targetUrl);
            }
            return;
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
  );
});
