"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";
import { PullRefreshHint } from "@/components/pwa/pull-refresh-hint";
import { useTranslation } from "@/store/i18n-store";

const SKIP_PREFIXES = ["/auth", "/scan-qr", "/kamera"];
const HEAVY_SPRING = { stiffness: 78, damping: 13, mass: 1.45 };
const SNAP_SPRING = { stiffness: 240, damping: 26, mass: 0.9 };
const OUT_MS = 520;

function shouldSkip(pathname: string | null) {
  if (!pathname) return false;
  return SKIP_PREFIXES.some((prefix) => pathname.includes(prefix));
}

function RefreshMark({
  progress,
  spinning,
}: {
  progress: number;
  spinning: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const arc = Math.max(0.12, Math.min(1, progress)) * 88;

  return (
    <span className="relative flex size-11 items-center justify-center">
      <motion.span
        className="absolute inset-0 rounded-full border-2 border-white/25 border-t-white/90"
        animate={
          spinning && !reduceMotion
            ? { rotate: 360 }
            : { rotate: progress * 280 }
        }
        transition={
          spinning && !reduceMotion
            ? { duration: 0.85, ease: "linear", repeat: Infinity }
            : { duration: 0 }
        }
      />
      <motion.svg
        viewBox="0 0 40 40"
        className="size-6"
        aria-hidden="true"
        animate={
          spinning && !reduceMotion
            ? { rotate: -360, scale: [1, 1.08, 1] }
            : { rotate: progress * -160, scale: 0.86 + progress * 0.14 }
        }
        transition={
          spinning && !reduceMotion
            ? {
                rotate: { duration: 1.05, ease: "linear", repeat: Infinity },
                scale: { duration: 0.9, ease: "easeInOut", repeat: Infinity },
              }
            : { duration: 0 }
        }
      >
        <circle
          cx="20"
          cy="20"
          r="13"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2.6"
        />
        <circle
          cx="20"
          cy="20"
          r="13"
          fill="none"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray={`${arc} 82`}
          transform="rotate(-90 20 20)"
        />
        <path
          d="M20 9.8c-5.6 0-10.2 4.6-10.2 10.2M20 9.8l-3.1 3M20 9.8l3.1 3M20 30.2c5.6 0 10.2-4.6 10.2-10.2M20 30.2l-3.1-3M20 30.2l3.1-3"
          fill="none"
          stroke="white"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
    </span>
  );
}

export function PullToRefresh() {
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const { t } = useTranslation();
  const disabled = shouldSkip(pathname);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { pull, progress, status, refreshing } = usePullToRefresh({
    disabled,
    onRefresh: async () => {
      setLeaving(true);
      await new Promise((resolve) => {
        window.setTimeout(resolve, reduceMotion ? 60 : OUT_MS);
      });
      queryClient.clear();
      window.location.reload();
      return new Promise<void>(() => {});
    },
  });

  const visible = !disabled && (pull > 4 || refreshing || leaving);
  const targetY = leaving || !visible ? 0 : Math.max(0, pull);
  const ySpring = useSpring(0, leaving ? SNAP_SPRING : HEAVY_SPRING);
  const stemHeight = useTransform(ySpring, (value) => Math.max(0, value + 24));
  const stemWidth = useTransform(ySpring, (value) => (value > 90 ? 2 : 3.5));

  useEffect(() => {
    if (reduceMotion) {
      ySpring.jump(targetY);
      return;
    }
    ySpring.set(targetY);
  }, [reduceMotion, targetY, ySpring]);

  const hint =
    leaving || refreshing
      ? t("ptr_hint_refreshing")
      : status === "armed"
        ? t("ptr_hint_armed")
        : t("ptr_hint");

  if (!mounted) return null;

  return (
    <div
      aria-hidden={!visible}
      className="pointer-events-none fixed top-0 left-1/2 z-70 h-full w-full max-w-md -translate-x-1/2"
    >
      <div className="relative mx-auto h-full w-12">
        <motion.span
          aria-hidden="true"
          className="absolute top-0 left-1/2 origin-top -translate-x-1/2 rounded-full bg-[#C91D2E]"
          style={{ height: stemHeight, width: stemWidth }}
          animate={{ opacity: visible && !leaving ? 0.9 : 0 }}
        />

        <motion.div
          className="absolute top-0 left-1/2"
          style={{ y: ySpring, x: "-50%" }}
          animate={{
            opacity: visible ? 1 : 0,
            scale: leaving ? 0 : 1,
          }}
          transition={
            reduceMotion
              ? { duration: 0.01 }
              : leaving
                ? { duration: 0.48, ease: [0.4, 0, 1, 1] }
                : { duration: 0 }
          }
          role="status"
          aria-live="polite"
          aria-label={hint}
        >
          <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2">
            <PullRefreshHint
              text={hint}
              active={visible && !leaving}
              armed={status === "armed" || refreshing}
            />
          </div>
          <motion.div
            className="flex size-12 items-center justify-center rounded-full bg-[#C91D2E] shadow-[0_10px_28px_rgba(201,29,46,0.38)]"
            animate={{
              scale: leaving ? 0.2 : status === "armed" && !refreshing ? 1.05 : 1,
            }}
            transition={
              reduceMotion
                ? { duration: 0.01 }
                : leaving
                  ? { duration: 0.42, ease: [0.4, 0, 1, 1] }
                  : HEAVY_SPRING
            }
          >
            <RefreshMark progress={refreshing || leaving ? 1 : progress} spinning={refreshing || leaving} />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
