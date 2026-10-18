"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslation } from "@/store/i18n-store";
import { WARN_SEC } from "@/store/idle-session-store";
import styles from "./session-expiry-overlay.module.css";

const RING = 2 * Math.PI * 22;

export function SessionExpiryOverlay({
  open,
  remaining,
  onStay,
}: {
  open: boolean;
  remaining: number;
  onStay: () => void;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const progress = Math.max(0, remaining / WARN_SEC);

  return (
    <AnimatePresence>
      {open ? (
        <div className={styles.root}>
          <div className={styles.frame}>
            <motion.div
              className={styles.scrim}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0.12 : 0.24 }}
            />
            <motion.section
              className={styles.sheet}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="session-expiry-title"
              aria-describedby="session-expiry-body"
              initial={reduceMotion ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
              transition={
                reduceMotion
                  ? { duration: 0.16 }
                  : { type: "spring", damping: 32, stiffness: 360, mass: 0.85 }
              }
            >
              <div className={styles.mascotWrap}>
                <img
                  src="/images/maskot/waiting.webp"
                  alt=""
                  className={styles.mascot}
                />
              </div>
              <div className={styles.clock} aria-hidden="true">
                <svg viewBox="0 0 56 56" className={styles.ring}>
                  <circle className={styles.track} cx="28" cy="28" r="22" />
                  <circle
                    className={styles.progress}
                    cx="28"
                    cy="28"
                    r="22"
                    strokeDasharray={RING}
                    strokeDashoffset={RING * (1 - progress)}
                  />
                </svg>
                <span className={styles.seconds} aria-live="assertive">
                  {remaining}
                </span>
              </div>

              <p className={styles.kicker}>{t("session_idle_kicker")}</p>
              <h2 id="session-expiry-title" className={styles.title}>
                {t("session_idle_title")}
              </h2>
              <p id="session-expiry-body" className={styles.body}>
                {t("session_idle_body")}
              </p>
              <button type="button" className={styles.stay} onClick={onStay}>
                {t("session_idle_stay")}
              </button>
            </motion.section>
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
