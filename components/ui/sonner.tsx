"use client";

import type { CSSProperties, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const ICON_TRANSITION = {
  duration: 0.45,
  ease: "easeOut" as const,
};

function ToastSvg({ children }: { children: ReactNode }) {
  return (
    <svg
      fill="none"
      height={18}
      overflow="visible"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width={18}
      xmlns="http://www.w3.org/2000/svg"
    >
      {children}
    </svg>
  );
}

function SuccessIcon() {
  return (
    <ToastSvg>
      <motion.circle
        animate={{ opacity: 1, pathLength: 1 }}
        cx="12"
        cy="12"
        initial={{ opacity: 0, pathLength: 0 }}
        r="10"
        transition={ICON_TRANSITION}
      />
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="m9 12 2 2 4-4"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.15 }}
      />
    </ToastSvg>
  );
}

function ErrorIcon() {
  return (
    <ToastSvg>
      <motion.circle
        animate={{ opacity: 1, pathLength: 1 }}
        cx="12"
        cy="12"
        initial={{ opacity: 0, pathLength: 0 }}
        r="10"
        transition={ICON_TRANSITION}
      />
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="m15 9-6 6"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.12 }}
      />
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="m9 9 6 6"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.2 }}
      />
    </ToastSvg>
  );
}

function InfoIcon() {
  return (
    <ToastSvg>
      <motion.circle
        animate={{ opacity: 1, pathLength: 1 }}
        cx="12"
        cy="12"
        initial={{ opacity: 0, pathLength: 0 }}
        r="10"
        transition={ICON_TRANSITION}
      />
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="M12 16v-4"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.12 }}
      />
      <motion.path
        animate={{ opacity: 1 }}
        d="M12 8h.01"
        initial={{ opacity: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.2 }}
      />
    </ToastSvg>
  );
}

function WarningIcon() {
  return (
    <ToastSvg>
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={ICON_TRANSITION}
      />
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        d="M12 9v4"
        initial={{ opacity: 0, pathLength: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.12 }}
      />
      <motion.path
        animate={{ opacity: 1 }}
        d="M12 17h.01"
        initial={{ opacity: 0 }}
        transition={{ ...ICON_TRANSITION, delay: 0.2 }}
      />
    </ToastSvg>
  );
}

function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      className="toaster group"
      duration={3500}
      closeButton
      icons={{
        success: <SuccessIcon />,
        error: <ErrorIcon />,
        info: <InfoIcon />,
        warning: <WarningIcon />,
        loading: <Loader2 className="h-[18px] w-[18px] animate-spin text-[#C91D2E]" />,
      }}
      position="top-center"
      offset="calc(var(--safe-top) + 20px)"
      mobileOffset="calc(var(--safe-top) + 20px)"
      style={
        {
          "--normal-bg": "#ffffff",
          "--normal-border": "#e2e8f0",
          "--normal-text": "#0f172a",
          "--success-bg": "#ffffff",
          "--success-border": "#e2e8f0",
          "--success-text": "#059669",
          "--error-bg": "#ffffff",
          "--error-border": "#e2e8f0",
          "--error-text": "#e11d48",
          "--info-bg": "#ffffff",
          "--info-border": "#e2e8f0",
          "--info-text": "#0284c7",
          "--warning-bg": "#ffffff",
          "--warning-border": "#e2e8f0",
          "--warning-text": "#d97706",
        } as CSSProperties
      }
      theme="light"
      toastOptions={{
        duration: 3500,
        classNames: {
          toast:
            "group bg-white border border-slate-200/90 shadow-[0_12px_36px_rgba(0,0,0,0.1)] rounded-2xl p-3.5 sm:p-4 text-slate-800 flex items-center gap-3",
          title: "!font-bold !text-xs sm:!text-sm !text-slate-900 leading-snug",
          description: "!text-slate-500 !text-xs leading-tight mt-0.5",
          actionButton:
            "!bg-amber-600 hover:!bg-amber-700 active:!scale-95 !text-white !font-bold !text-xs !px-3 !py-1.5 !rounded-xl !shadow-xs !transition-all !shrink-0 !whitespace-nowrap !h-auto",
          cancelButton:
            "!bg-slate-100 hover:!bg-slate-200 !text-slate-600 !font-semibold !text-xs !px-3 !py-1.5 !rounded-xl",
          closeButton:
            "!left-auto !right-2 !top-2 !bg-slate-100 hover:!bg-slate-200 !border-slate-200 !text-slate-400 hover:!text-slate-600 !w-5 !h-5 !rounded-full !flex !items-center !justify-center !transition-colors !transform-none",
          success: "!text-emerald-600 [&_[data-icon]]:text-emerald-600",
          error: "!text-red-600 [&_[data-icon]]:text-red-600",
          info: "!text-sky-600 [&_[data-icon]]:text-sky-600",
          warning: "!text-amber-600 [&_[data-icon]]:text-amber-600 !bg-[#fffdfa] !border-amber-200",
          loading: "!text-slate-700 [&_[data-icon]]:text-sky-600",
        },
      }}
      {...props}
      richColors={false}
    />
  );
}

export { Toaster };
