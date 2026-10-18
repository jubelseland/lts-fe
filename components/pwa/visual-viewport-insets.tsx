"use client";

import { useEffect } from "react";

/**
 * Tracks keyboard overlap for auth compact layout only.
 * Never call window.scrollTo here — on iOS PWA, visualViewport "scroll"
 * fires during normal page scroll and would yank every page back to top.
 */
export function VisualViewportInsets() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    let stableHeight = Math.round(
      window.visualViewport?.height ?? window.innerHeight,
    );

    const apply = () => {
      const viewport = window.visualViewport;
      const layoutHeight = Math.round(window.innerHeight);
      const vvHeight = Math.round(viewport?.height ?? layoutHeight);
      const offsetTop = Math.round(viewport?.offsetTop ?? 0);
      const active = document.activeElement;
      const editableFocused =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement ||
        (active instanceof HTMLElement && active.isContentEditable);

      if (!editableFocused) stableHeight = Math.max(stableHeight, vvHeight);

      const overlap = viewport
        ? Math.max(0, layoutHeight - vvHeight - offsetTop)
        : 0;
      const keyboardOpen =
        editableFocused && (overlap > 80 || stableHeight - vvHeight > 80);

      // Only the fixed auth screen consumes these values. No document scroll is
      // changed, so regular dashboard/page scrolling remains untouched.
      root.style.setProperty("--app-height", `${vvHeight}px`);
      root.style.setProperty("--vv-bottom", `${Math.round(overlap)}px`);
      root.style.setProperty("--vv-offset-top", `${offsetTop}px`);
      root.dataset.keyboard = keyboardOpen ? "open" : "closed";
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };

    const onOrientationChange = () => {
      stableHeight = Math.round(
        window.visualViewport?.height ?? window.innerHeight,
      );
      schedule();
    };

    apply();
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", onOrientationChange);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);

    return () => {
      cancelAnimationFrame(raf);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", onOrientationChange);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      delete root.dataset.keyboard;
      root.style.removeProperty("--vv-bottom");
      root.style.removeProperty("--vv-offset-top");
    };
  }, []);

  return null;
}
