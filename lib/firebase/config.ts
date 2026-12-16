import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getMessaging, isSupported, type Messaging } from "firebase/messaging";

export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyAmDwdH5Ljev-_r_-_DlBLv4J7T5S8jwBk",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "lts-dev-ad6ef.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "lts-dev-ad6ef",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "lts-dev-ad6ef.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    "959251544361",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:959251544361:web:bb1347e1189509c04b5f38",
};

export const FIREBASE_VAPID_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  "BLHjH7eqfiMkZhELqIdQ83KCejfHVf0va6H8OR7JzKFYVw3siCIBPSTTx4NMnsceWxeOjVE3rEYOleFF2_Pww4Y";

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
