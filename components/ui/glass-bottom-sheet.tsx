"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useTransform,
} from "framer-motion";

interface GlassBottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy?: string;
  showClose?: boolean;
  variant?: "dark" | "light";
  className?: string;
}

const DISMISS_OFFSET = 96;
const DISMISS_VELOCITY = 720;

export function GlassBottomSheet({
  open,
  onClose,
  children,
  labelledBy,
  showClose = true,
  variant = "dark",
  className = "",
}: GlassBottomSheetProps) {
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const overlayOpacity = useTransform(y, [0, 240], [1, 0.12]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) y.set(0);
  }, [open, y]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-center">
          <div className="relative w-full max-w-md h-full flex flex-col justify-end">
            <motion.button
              type="button"
              aria-label="Tutup"
              onClick={onClose}
              style={{ opacity: overlayOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{
                type: "spring",
                damping: 32,
                stiffness: 360,
                mass: 0.85,
              }}
              className="relative z-10"
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                drag="y"
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.04, bottom: 0.72 }}
                dragMomentum={false}
                style={{ y }}
                onDragEnd={(_, info) => {
                  if (
                    info.offset.y > DISMISS_OFFSET ||
                    info.velocity.y > DISMISS_VELOCITY
                  ) {
                    onClose();
                    return;
                  }
                  y.set(0);
                }}
                className={`relative rounded-t-[32px] ${
                  variant === "light"
                    ? "border-t border-slate-200/80 bg-white text-slate-800 shadow-[0_-18px_60px_rgba(0,0,0,0.2)]"
                    : "border border-white/25 border-b-0 bg-slate-950/55 backdrop-blur-2xl shadow-[0_-18px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]"
                } ${className}`}
              >
                <div
                  onPointerDown={(event) => dragControls.start(event)}
                  className="flex items-center justify-center pt-3 pb-3 cursor-grab active:cursor-grabbing select-none touch-none"
                  aria-label="Geser ke bawah untuk menutup"
                >
                  <div
                    className={`w-12 h-1.5 rounded-full ${
                      variant === "light" ? "bg-slate-300" : "bg-white/45"
                    }`}
                  />
                </div>

                {showClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className={`absolute top-4 right-4 p-2 rounded-full transition-all active:scale-95 ${
                      variant === "light"
                        ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600"
                        : "bg-white/10 hover:bg-white/15 border border-white/20 text-white/80"
                    }`}
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <div className="px-7 pt-2 pb-7">{children}</div>
              </motion.section>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
