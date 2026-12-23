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
          <div className={cn("relative h-full w-full flex flex-col justify-end", fullScreen ? "max-w-none" : "max-w-md")}>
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
                  if (info.offset.y > DISMISS_OFFSET || info.velocity.y > DISMISS_VELOCITY) {
                    onClose();
                    return;
                  }
                  y.set(0);
                }}
                // Tinggi dibatasi agar sheet dan tombol tutup tidak terdorong keluar layar;
                // isi yang lebih panjang di-scroll di bawah gagang dan tombol tutup.
                className={cn(
                  "relative flex max-h-[calc(100dvh-1.5rem)] flex-col rounded-t-[32px] border border-slate-200 border-b-0 bg-white shadow-[0_-18px_60px_rgba(15,23,42,0.18)]",
                  fullScreen && "max-h-dvh",
                  className,
                )}
              >
                <div
                  onPointerDown={(event) => dragControls.start(event)}
                  className="flex shrink-0 items-center justify-center pt-3 pb-3 cursor-grab active:cursor-grabbing select-none touch-none"
                  aria-label="Geser ke bawah untuk menutup"
                >
                  <div className="w-12 h-1.5 rounded-full bg-slate-200" />
                </div>

                {showClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-slate-500 transition-all"
                    aria-label="Tutup"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <div className="relative z-0 min-h-0 overflow-y-auto overscroll-contain px-5 pt-1 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
