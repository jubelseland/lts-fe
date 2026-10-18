"use client";

import { useEffect } from "react";

let activeModalCount = 0;
let originalOverflow = "";
let originalTouchAction = "";

/**
 * Hook to lock body scrolling and prevent pull-to-refresh / rubberbanding
 * when a modal bottom-sheet or dialog is open on mobile devices.
 */
export function useModalScrollLock(isOpen: boolean) {
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;

    if (activeModalCount === 0) {
      originalOverflow = document.body.style.overflow;
      originalTouchAction = document.body.style.touchAction;

      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    }

    activeModalCount++;

    return () => {
      activeModalCount--;
      if (activeModalCount <= 0) {
        activeModalCount = 0;
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
      }
    };
  }, [isOpen]);
}
