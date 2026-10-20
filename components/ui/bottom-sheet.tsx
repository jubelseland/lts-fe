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
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy?: string;
  showClose?: boolean;
  fullScreen?: boolean;
  className?: string;
}

const DISMISS_OFFSET = 96;
const DISMISS_VELOCITY = 720;

export function BottomSheet({
  open,
  onClose,
  children,
  labelledBy,
  showClose = true,
  fullScreen = false,
  className,
}: BottomSheetProps) {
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
          <div className="relative h-full w-full flex flex-col justify-end max-w-md">
            <motion.button
              type="button"
              aria-label="Tutup"
              onClick={onClose}
              style={{ opacity: overlayOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 360, mass: 0.85 }}
              className={cn("relative z-10", fullScreen && "h-dvh w-full")}
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                drag={fullScreen ? false : "y"}
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.04, bottom: 0.72 }}
                dragMomentum={false}
                style={{ y }}
                onDragEnd={(_, info) => {
                  if (fullScreen) return;
                  if (info.offset.y > DISMISS_OFFSET || info.velocity.y > DISMISS_VELOCITY) {
                    onClose();
                    return;
                  }
                  y.set(0);
                }}
                className={cn(
                  "relative bg-white shadow-[0_-18px_60px_rgba(15,23,42,0.18)]",
                  fullScreen
                    ? "h-dvh w-full rounded-none border-0 flex flex-col"
                    : "rounded-t-[32px] border border-slate-200 border-b-0",
                  className,
                )}
              >
                {!fullScreen && (
                  <div
                    onPointerDown={(event) => dragControls.start(event)}
                    className="flex items-center justify-center pt-3 pb-3 cursor-grab active:cursor-grabbing select-none touch-none"
                    aria-label="Geser ke bawah untuk menutup"
                  >
                    <div className="w-12 h-1.5 rounded-full bg-slate-200" />
                  </div>
                )}

                {showClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-500 transition-all cursor-pointer shadow-xs"
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <div className={cn("px-5 pt-1 pb-6", fullScreen && "flex-1 overflow-y-auto pt-4 pb-8")}>
                  {children}
                </div>
              </motion.section>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
