"use client";

import { useSyncExternalStore, useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";
import { requestNotificationPermission } from "@/lib/push-notifications";
import {
  pushTokenService,
  PUSH_REGISTRATION_ID_KEY,
} from "@/lib/api/push-token/push-token.service";
import { toast } from "sonner";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("bbfc-push-status-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("bbfc-push-status-change", callback);
  };
}

function getPermissionSnapshot(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function getRegistrationSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PUSH_REGISTRATION_ID_KEY);
}

export function PushNotificationToggle() {
  const permission = useSyncExternalStore(
    subscribe,
    getPermissionSnapshot,
    () => "unsupported" as const,
  );

  const registrationId = useSyncExternalStore(
    subscribe,
    getRegistrationSnapshot,
    () => null,
  );

  const [loading, setLoading] = useState(false);

  if (permission === "unsupported") {
    return null;
  }

  const hasToken = Boolean(registrationId);
  const isEnabled = permission === "granted" && hasToken;

  const handleToggle = async () => {
    setLoading(true);
    try {
      if (hasToken) {
        await pushTokenService.unregister();
        window.dispatchEvent(new Event("bbfc-push-status-change"));
        toast.info("Notifikasi dinonaktifkan di perangkat ini.");
      } else {
        const token = await requestNotificationPermission();
        window.dispatchEvent(new Event("bbfc-push-status-change"));
        if (token) {
          toast.success("Notifikasi berhasil diaktifkan!");
        } else {
          if (typeof window !== "undefined" && "Notification" in window) {
            if (Notification.permission === "denied") {
              toast.error("Izin notifikasi diblokir di browser. Buka setelan browser untuk mengubahnya.");
            }
          }
        }
      }
    } catch (err) {
      console.error("Error toggling push notification:", err);
      toast.error("Terjadi kesalahan saat mengubah status notifikasi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-left shadow-xs transition-all hover:border-slate-300">
      <div className="flex items-center space-x-3">
        <div className="rounded-lg bg-white p-1.5 shadow-sm">
          <Bell className="size-5 text-slate-500" />
        </div>
        <div className="flex flex-col items-start">
          <span className="text-sm font-extrabold text-slate-800 leading-none mb-1">
            Notifikasi
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {isEnabled ? "Aktif di perangkat ini" : "Terima info jadwal & pengumuman"}
          </span>
        </div>
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={handleToggle}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${
          isEnabled
            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border border-sky-200 bg-sky-50 text-sky-600 hover:bg-sky-100"
        }`}
      >
        {loading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : isEnabled ? (
          <>
            <Check className="size-3.5" />
            Aktif
          </>
        ) : (
          "Aktifkan"
        )}
      </button>
    </div>
  );
}
