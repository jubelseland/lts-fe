import { fetchApi } from "@/lib/api/core/api";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { parseSubscription } from "./rules";

let inFlight: Promise<void> | null = null;
let again = false;

async function loadSubscription() {
  const response = await fetchApi<{ data?: { subscription?: unknown } }>("/pwa/me", {
    silent: true,
  });
  const { user, updateUser } = usePwaUserStore.getState();
  if (!user || !response?.data) return;

  const next = parseSubscription(response.data.subscription);
  if (JSON.stringify(next) !== JSON.stringify(user.subscription ?? null)) {
    updateUser({ subscription: next });
  }
}

async function loadUntilCurrent() {
  do {
    again = false;
    // Gagal memuat (offline dsb.) berarti status lama tetap dipakai.
    await loadSubscription().catch(() => undefined);
  } while (again);
}

/**
 * Muat ulang status langganan dari /pwa/me. Panggilan saat masih berjalan digabung, lalu diulang
 * sekali: jawaban yang sedang ditunggu bisa berasal dari sebelum statusnya berubah.
 */
export function refreshSubscription(): Promise<void> {
  if (!tokenStore.get()) return Promise.resolve();

  if (inFlight) again = true;
  inFlight ??= loadUntilCurrent().finally(() => {
    inFlight = null;
  });

  return inFlight;
}
