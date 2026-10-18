"use client";

import { useSyncExternalStore, useState } from "react";
import { BellRing } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { requestNotificationPermission } from "@/lib/push-notifications";
import { toast } from "sonner";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("bbfc-push-status-change", callback);
  return () => {
    window.removeEventListener("bbfc-push-status-change", callback);
  };
}

function getPermissionSnapshot(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function PushPermissionBanner({ className }: { className?: string }) {
  const permission = useSyncExternalStore(
    subscribe,
    getPermissionSnapshot,
    () => "unsupported" as const,
  );

  const [isRegistering, setIsRegistering] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (permission === "unsupported" || permission === "granted" || dismissed) {
    return null;
  }

  const handleEnable = async () => {
    setIsRegistering(true);
    try {
      const token = await requestNotificationPermission();
      window.dispatchEvent(new Event("bbfc-push-status-change"));
      if (token) {
        toast.success("Notifikasi berhasil diaktifkan!");
      } else {
        if (typeof window !== "undefined" && "Notification" in window) {
          if (Notification.permission === "denied") {
            toast.error("Izin notifikasi ditolak. Anda dapat mengubahnya di setelan browser.");
          }
        }
      }
    } catch (err) {
      console.error("Error requesting notification permission:", err);
      toast.error("Gagal mengaktifkan notifikasi.");
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        className={`relative overflow-hidden rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-50 via-white to-sky-50/50 p-4 shadow-sm ${className || ""}`}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white shadow-md shadow-sky-500/20">
            <BellRing className="size-5 animate-pulse" />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-800">
              Aktifkan Notifikasi
            </h4>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
              Dapatkan info jadwal latihan, absensi, dan pengumuman penting langsung di perangkat ini.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={isRegistering}
                onClick={handleEnable}
                className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-sky-600 active:scale-95 disabled:opacity-50"
              >
                {isRegistering ? "Memproses..." : "Aktifkan"}
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="inline-flex cursor-pointer items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700"
              >
                Nanti
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
