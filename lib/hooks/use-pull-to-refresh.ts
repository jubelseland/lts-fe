"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const AXIS_SLOP = 8;
const HORIZONTAL_RATIO = 1.15;
const RESISTANCE = 0.82;
const ARM_VISUAL = 100;
const OVERSCROLL_START = 10;
const SKIP_SELECTOR = [
  "input",
  "textarea",
  "select",
  "[role=dialog]",
  "[data-vaul-drawer]",
  "[contenteditable=true]",
  "[data-no-pull-refresh]",
].join(", ");

export type PullToRefreshStatus = "idle" | "pulling" | "armed" | "refreshing";

export interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
}

export interface UsePullToRefreshResult {
  pull: number;
  progress: number;
  status: PullToRefreshStatus;
  refreshing: boolean;
  following: boolean;
}

type Gesture = {
  pointerId: number;
  x: number;
  y: number;
  startScroll: number;
  axis?: "horizontal" | "vertical";
};

function isScrollable(node: HTMLElement) {
  const style = window.getComputedStyle(node);
  const overflowY = style.overflowY;
  if (overflowY !== "auto" && overflowY !== "scroll" && overflowY !== "overlay") {
    return false;
  }
  return node.scrollHeight > node.clientHeight + 1;
}

function pageScrollTop() {
  const scrolling = document.scrollingElement;
  return Math.max(
    window.scrollY,
    document.documentElement.scrollTop,
    document.body.scrollTop,
    scrolling instanceof HTMLElement ? scrolling.scrollTop : 0,
  );
}

function maxScrollTop(target: EventTarget | null) {
  let max = pageScrollTop();
  if (!(target instanceof Element)) return max;
  let node: HTMLElement | null = target instanceof HTMLElement ? target : target.parentElement;
  while (node && node !== document.documentElement) {
    if (isScrollable(node)) max = Math.max(max, node.scrollTop);
    node = node.parentElement;
  }
  return max;
}

function canTrackFrom(target: EventTarget | null) {
  if (!(target instanceof Element)) return true;
  return !target.closest(SKIP_SELECTOR);
}

function maxVisualPull() {
  return Math.round(Math.min(window.innerHeight * 0.48, 328));
}

export function usePullToRefresh({
  onRefresh,
  disabled = false,
}: UsePullToRefreshOptions): UsePullToRefreshResult {
  const [pull, setPull] = useState(0);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<PullToRefreshStatus>("idle");
  const gestureRef = useRef<Gesture | null>(null);
  const pullRef = useRef(0);
  const armedRef = useRef(false);
  const statusRef = useRef<PullToRefreshStatus>("idle");
  const onRefreshRef = useRef(onRefresh);
  const disabledRef = useRef(disabled);
  const reducedMotionRef = useRef(false);
  const pullingRef = useRef(false);
  const rafRef = useRef(0);
  const pendingRef = useRef<{ pull: number; progress: number; status: PullToRefreshStatus } | null>(null);
  const listenersRef = useRef<{
    move: (event: PointerEvent) => void;
    up: (event: PointerEvent) => void;
    touchMove: (event: TouchEvent) => void;
  } | null>(null);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
    disabledRef.current = disabled;
    statusRef.current = status;
  }, [onRefresh, disabled, status]);

  const flush = useCallback(() => {
    rafRef.current = 0;
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    pullRef.current = pending.pull;
    setPull(pending.pull);
    setProgress(pending.progress);
    setStatus(pending.status);
  }, []);

  const schedule = useCallback((next: { pull: number; progress: number; status: PullToRefreshStatus }) => {
    pendingRef.current = next;
    statusRef.current = next.status;
    if (!rafRef.current) rafRef.current = window.requestAnimationFrame(flush);
  }, [flush]);

  const resetPull = useCallback(() => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    pendingRef.current = null;
    pullRef.current = 0;
    armedRef.current = false;
    setPull(0);
    setProgress(0);
  }, []);

  const unbind = useCallback(() => {
    const listeners = listenersRef.current;
    if (!listeners) return;
    window.removeEventListener("pointermove", listeners.move);
    window.removeEventListener("pointerup", listeners.up);
    window.removeEventListener("pointercancel", listeners.up);
    window.removeEventListener("touchmove", listeners.touchMove);
    listenersRef.current = null;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = media.matches;
    const onChange = () => {
      reducedMotionRef.current = media.matches;
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (disabled) {
      unbind();
      gestureRef.current = null;
      pullingRef.current = false;
      armedRef.current = false;
      pullRef.current = 0;
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      pendingRef.current = null;
      return;
    }

    const onMove = (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      if (statusRef.current === "refreshing") return;
      if (gesture.axis === "horizontal") return;

      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const atTop = gesture.startScroll <= 1;

      if (!gesture.axis) {
        if (Math.max(absX, absY) < AXIS_SLOP) {
          if (atTop && dy > 3 && dy >= absX) event.preventDefault();
          return;
        }
        if (absX > absY * HORIZONTAL_RATIO) {
          gesture.axis = "horizontal";
          pullingRef.current = false;
          resetPull();
          setStatus("idle");
          return;
        }
        if (dy <= 0 || dy < absX) return;
        gesture.axis = "vertical";
      }

      const ptrDy = dy - gesture.startScroll;
      if (ptrDy <= OVERSCROLL_START) {
        pullingRef.current = false;
        armedRef.current = false;
        if (pullRef.current > 0) {
          schedule({ pull: 0, progress: 0, status: "pulling" });
        }
        return;
      }

      event.preventDefault();
      pullingRef.current = true;
      const maxVisual = maxVisualPull();
      const visual = Math.min(maxVisual, ptrDy * RESISTANCE);
      const armed = visual >= ARM_VISUAL;
      armedRef.current = armed;
      pullRef.current = visual;
      schedule({
        pull: visual,
        progress: Math.min(1, visual / ARM_VISUAL),
        status: armed ? "armed" : "pulling",
      });
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!pullingRef.current) return;
      if (event.cancelable) event.preventDefault();
    };

    const finish = async (event: PointerEvent) => {
      const gesture = gestureRef.current;
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      gestureRef.current = null;
      pullingRef.current = false;
      unbind();

      if (statusRef.current === "refreshing") return;
      if (gesture.axis !== "vertical") {
        resetPull();
        setStatus("idle");
        return;
      }

      const shouldRefresh = armedRef.current || pullRef.current >= ARM_VISUAL;
      if (!shouldRefresh) {
        resetPull();
        setStatus("idle");
        return;
      }

      setStatus("refreshing");
      setProgress(1);
      setPull(reducedMotionRef.current ? 64 : 80);
      try {
        await onRefreshRef.current();
      } finally {
        resetPull();
        setStatus("idle");
      }
    };

    const onDown = (event: PointerEvent) => {
      if (disabledRef.current) return;
      if (!event.isPrimary || event.button !== 0) return;
      if (statusRef.current === "refreshing") return;
      if (!canTrackFrom(event.target)) return;

      unbind();
      gestureRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startScroll: maxScrollTop(event.target),
      };
      pullingRef.current = false;
      armedRef.current = false;

      listenersRef.current = { move: onMove, up: finish, touchMove: onTouchMove };
      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      window.addEventListener("touchmove", onTouchMove, { passive: false });
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      unbind();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [disabled, resetPull, schedule, unbind]);

  return {
    pull: disabled ? 0 : pull,
    progress: disabled ? 0 : progress,
    status: disabled ? "idle" : status,
    refreshing: !disabled && status === "refreshing",
    following: !disabled && (status === "pulling" || status === "armed"),
  };
}
