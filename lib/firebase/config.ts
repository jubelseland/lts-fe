import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getMessaging, isSupported, type Messaging } from "firebase/messaging";

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyBd4xOzqqY9-kmBd2v7lnSM2bb0ZY3KVSU",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "ssb-binna-banua-staging.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "ssb-binna-banua-staging",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "ssb-binna-banua-staging.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    "98651586635",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:98651586635:web:b027178c03a69284898dce",
};

export const FIREBASE_VAPID_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  "BLAjH91xjxXd-FQ7aAySUflNTQhpe_NRNBopjENm1p_afmbUN0Kq-jrN0o2K-JncOBJnQO92NU2ZCcKWHCeYtTM";

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === "undefined") return null;

  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.error("[Firebase] Config missing in environment variables. Check NEXT_PUBLIC_FIREBASE_* variables.");
    return null;
  }

  try {
    return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  } catch (err) {
    console.error("[Firebase] initializeApp failed:", err);
    return null;
  }
}

let messagingPromise: Promise<Messaging | null> | null = null;

export async function getFirebaseMessagingInstance(): Promise<Messaging | null> {
  if (typeof window === "undefined") return null;

  if (messagingPromise) return messagingPromise;

  messagingPromise = (async () => {
    try {
      const supported = await isSupported();
      if (!supported) {
        console.warn("[Firebase] Firebase Messaging is not supported in this browser environment.");
        return null;
      }

      const app = getFirebaseApp();
      if (!app) {
        console.error("[Firebase] Cannot initialize messaging because FirebaseApp is null.");
        return null;
      }

      return getMessaging(app);
    } catch (err) {
      console.error("[Firebase] Error initializing messaging:", err);
      return null;
    }
  })();

  return messagingPromise;
}
