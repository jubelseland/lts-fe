"use client";

import type { Variants } from "motion/react";
import { motion, useAnimation } from "motion/react";
import type { HTMLAttributes } from "react";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";

import { cn } from "@/lib/utils";

export interface PersonStandingIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface PersonStandingIconProps extends HTMLAttributes<HTMLDivElement> {
  size?: number;
}

const HEAD_VARIANTS: Variants = {
  normal: { y: 0 },
  animate: {
    y: [0, -1.4, 0, -1.4, 0],
    transition: { duration: 0.5, ease: "easeInOut" },
  },
};

const ARMS_VARIANTS: Variants = {
  normal: { rotate: 0 },
  animate: {
    rotate: [0, 20, -20, 0],
    transition: { duration: 0.5, ease: "easeInOut" },
  },
};

const LEGS_VARIANTS: Variants = {
  normal: { rotate: 0 },
  animate: {
    rotate: [0, -14, 14, 0],
    transition: { duration: 0.5, ease: "easeInOut" },
  },
};

const PersonStandingIcon = forwardRef<PersonStandingIconHandle, PersonStandingIconProps>(
  ({ onMouseEnter, onMouseLeave, className, size = 28, ...props }, ref) => {
    const controls = useAnimation();
    const isControlledRef = useRef(false);

    useImperativeHandle(ref, () => {
      isControlledRef.current = true;
      return {
        startAnimation: () => {
          controls.set("normal");
          void controls.start("animate");
        },
        stopAnimation: () => controls.start("normal"),
      };
    });

    const handleMouseEnter = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) {
          onMouseEnter?.(e);
        } else {
          controls.set("normal");
          void controls.start("animate");
        }
      },
      [controls, onMouseEnter],
    );

    const handleMouseLeave = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if (isControlledRef.current) {
          onMouseLeave?.(e);
        } else {
          void controls.start("normal");
        }
      },
      [controls, onMouseLeave],
    );

    return (
      <div
        className={cn(className)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        <svg
          fill="none"
          height={size}
          overflow="visible"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          width={size}
          xmlns="http://www.w3.org/2000/svg"
        >
          <motion.circle
            animate={controls}
            cx="12"
            cy="5"
            initial="normal"
            r="1"
            variants={HEAD_VARIANTS}
          />
          <motion.path
            animate={controls}
            d="M12 10v4"
            initial="normal"
            variants={HEAD_VARIANTS}
          />
          <motion.path
            animate={controls}
            d="m6 8 6 2 6-2"
            initial="normal"
            style={{ originX: "50%", originY: "35%" }}
            variants={ARMS_VARIANTS}
          />
          <motion.path
            animate={controls}
            d="m9 20 3-6 3 6"
            initial="normal"
            style={{ originX: "50%", originY: "55%" }}
            variants={LEGS_VARIANTS}
          />
        </svg>
      </div>
    );
  },
);

PersonStandingIcon.displayName = "PersonStandingIcon";

export { PersonStandingIcon };
