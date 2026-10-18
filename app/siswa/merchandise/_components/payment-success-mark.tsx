"use client";

import { motion, useReducedMotion } from "motion/react";

export function PaymentSuccessMark() {
  const reduce = useReducedMotion();

  return (
    <div className="relative mx-auto h-40 w-40" aria-hidden>
      <motion.div
        className="absolute inset-0"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
      >
        <span className="absolute inset-0 rounded-full border-[1.5px] border-[#4f46e5]/20" />
        <span className="absolute left-1/2 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4f46e5] shadow-[0_0_0_5px_rgba(79,70,229,0.12)]" />
        <span className="absolute right-[4%] top-[30%] h-2.5 w-2.5 rounded-full bg-[#818cf8]" />
        <span className="absolute bottom-[8%] left-[12%] h-2 w-2 rounded-full bg-[#c7d2fe]" />
      </motion.div>

      <motion.div
        className="absolute inset-[22%] flex items-center justify-center rounded-full bg-[#4f46e5] shadow-[0_16px_36px_rgba(79,70,229,0.28)]"
        initial={reduce ? false : { scale: 0.88, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 18 }}
      >
        <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24">
          <motion.path
            d="M6 12.5 10 16.5 18 8"
            initial={reduce ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.4"
            transition={{ delay: 0.22, duration: 0.45, ease: [0.2, 0, 0, 1] }}
          />
        </svg>
      </motion.div>
    </div>
  );
}
