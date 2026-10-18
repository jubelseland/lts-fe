"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { FaceGuide } from "../_utils/face-detect";

interface FaceGuideFrameProps {
  guide: FaceGuide;
  progress: number;
}

export function FaceGuideFrame({ guide, progress }: FaceGuideFrameProps) {
  const reduceMotion = useReducedMotion();
  const tone = "border-white";

  return (
    <div
      className="pointer-events-none absolute"
      style={{
        left: guide.x,
        top: guide.y,
        width: guide.width,
        height: guide.height,
      }}
      aria-hidden
    >
      <span
        className={`absolute top-0 left-0 h-12 w-12 rounded-tl-[22px] border-t-[3px] border-l-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${tone}`}
      />
      <span
        className={`absolute top-0 right-0 h-12 w-12 rounded-tr-[22px] border-t-[3px] border-r-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${tone}`}
      />
      <span
        className={`absolute bottom-0 left-0 h-12 w-12 rounded-bl-[22px] border-b-[3px] border-l-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${tone}`}
      />
      <span
        className={`absolute right-0 bottom-0 h-12 w-12 rounded-br-[22px] border-r-[3px] border-b-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${tone}`}
      />

      {!reduceMotion && progress > 6 && progress < 100 && (
        <div className="absolute inset-4 overflow-hidden rounded-[20px]">
          <motion.div
            className="absolute inset-x-6 top-2 h-px bg-white/85 shadow-[0_0_10px_rgba(255,255,255,0.75)]"
            initial={{ y: 0 }}
            animate={{ y: [0, Math.max(guide.height - 28, 40)] }}
            transition={{ duration: 1.05, repeat: Infinity, ease: "linear" }}
          />
        </div>
      )}
    </div>
  );
}
