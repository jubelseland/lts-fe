import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  apiBlock,
  subscriptionErrorCode,
  viewerFromUser,
  type SubscriptionErrorCode,
} from "./rules";

const MESSAGES: Record<SubscriptionErrorCode, string> = {
  SUBSCRIPTION_LOCKED: "Layanan SSB sedang dinonaktifkan. Hubungi admin SSB Anda.",
  FEATURE_NOT_IN_PLAN: "Fitur ini tidak termasuk dalam paket SSB Anda.",
};

const listeners = new Set<(code: SubscriptionErrorCode) => void>();

export function onSubscriptionError(listener: (code: SubscriptionErrorCode) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Pengganti `fetch` untuk semua panggilan backend. Request yang pasti ditolak karena langganan
 * tidak dikirim (dijawab 403 buatan dengan bentuk yang sama dengan server), dan 403 langganan
 * dari server diteruskan ke pendengar agar sesi dimuat ulang.
 */
export async function guardedFetch(url: string, init?: RequestInit): Promise<Response> {
  const user = usePwaUserStore.getState().user;
  const blocked = apiBlock(url, user?.subscription, viewerFromUser(user));

  if (blocked) {
    return new Response(
      JSON.stringify({ success: false, message: MESSAGES[blocked], error_code: blocked, errors: null }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }

  const response = await fetch(url, init);

  if (response.status === 403) {
    const body = await response.clone().json().catch(() => null);
    const code = subscriptionErrorCode(response.status, body);
    if (code) listeners.forEach((listener) => listener(code));
  }

  return response;
}
