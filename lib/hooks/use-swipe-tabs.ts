"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";

type SwipeStart = {
  pointerId: number;
  x: number;
  y: number;
  host: HTMLElement;
  axis?: "horizontal" | "vertical";
  captured?: boolean;
};

export interface UseSwipeTabsOptions<T extends string> {
  value: T;
  values: readonly T[];
  onValueChange: (value: T) => void;
  threshold?: number;
}

export interface SwipeTabsHandlers {
  ref: (node: HTMLElement | null) => void;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
}

export interface SwipeTabsState {
  swipeOffsetX: number;
  isSwiping: boolean;
  containerWidth: number;
}

const DEFAULT_THRESHOLD = 56;
const ALLOW_SWIPE_SELECTOR = "[data-allow-tab-swipe]";
const NON_SWIPEABLE_SELECTOR = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "[role=button]",
  "[contenteditable=true]",
  "[data-no-tab-swipe]",
].join(", ");

export function useSwipeTabs<T extends string>({
  value,
  values,
  onValueChange,
  threshold = DEFAULT_THRESHOLD,
}: UseSwipeTabsOptions<T>): SwipeTabsHandlers & SwipeTabsState {
  const startRef = useRef<SwipeStart | null>(null);
  const suppressClickRef = useRef(false);
  const hostRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const valueRef = useRef(value);
  const valuesRef = useRef(values);
  const onValueChangeRef = useRef(onValueChange);
  const thresholdRef = useRef(threshold);
  const listenersRef = useRef<{
    move: (event: globalThis.PointerEvent) => void;
    up: (event: globalThis.PointerEvent) => void;
  } | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);

  valueRef.current = value;
  valuesRef.current = values;
  onValueChangeRef.current = onValueChange;
  thresholdRef.current = threshold;

  const unbindWindow = useCallback(() => {
    const listeners = listenersRef.current;
    if (!listeners) return;
    window.removeEventListener("pointermove", listeners.move);
    window.removeEventListener("pointerup", listeners.up);
    window.removeEventListener("pointercancel", listeners.up);
    listenersRef.current = null;
  }, []);

  useEffect(() => () => {
    observerRef.current?.disconnect();
    unbindWindow();
  }, [unbindWindow]);

  const bindHost = useCallback((node: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    hostRef.current = node;
    if (!node) return;

    node.style.touchAction = "pan-y";
    const measure = () => {
      const width = node.getBoundingClientRect().width;
      if (width > 0) setContainerWidth(width);
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    observerRef.current = new ResizeObserver(measure);
    observerRef.current.observe(node);
  }, []);

  const canStartSwipe = useCallback((event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) return false;

    const target = event.target;
    if (!(target instanceof Element)) return true;
    if (target.closest("[data-no-tab-swipe]")) return false;
    if (target.closest(ALLOW_SWIPE_SELECTOR)) return true;
    return !target.closest(NON_SWIPEABLE_SELECTOR);
  }, []);

  const finishSwipe = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const start = startRef.current;
    startRef.current = null;
    unbindWindow();

    if (!start || pointerId !== start.pointerId) return;

    const deltaX = clientX - start.x;
    const deltaY = clientY - start.y;
    const isHorizontalSwipe =
      Math.abs(deltaX) >= thresholdRef.current && Math.abs(deltaX) > Math.abs(deltaY);
    if (start.captured || isHorizontalSwipe) {
      suppressClickRef.current = true;
    }

    setSwipeOffsetX(0);
    setIsSwiping(false);

    if (!isHorizontalSwipe) return;

    const currentValues = valuesRef.current;
    const currentIndex = currentValues.indexOf(valueRef.current);
    if (currentIndex === -1) return;

    const nextIndex = currentIndex + (deltaX < 0 ? 1 : -1);
    const nextValue = currentValues[nextIndex];
    if (nextValue !== undefined) onValueChangeRef.current(nextValue);
  }, [unbindWindow]);

  const moveSwipe = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const start = startRef.current;
    if (!start || pointerId !== start.pointerId) return false;

    const deltaX = clientX - start.x;
    const deltaY = clientY - start.y;

    if (!start.axis) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) return false;
      start.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
    }

    if (start.axis !== "horizontal") return false;
    start.captured = true;

    const currentValues = valuesRef.current;
    const currentIndex = currentValues.indexOf(valueRef.current);
    if (currentIndex === -1) return true;

    const hasAdjacentTab = deltaX < 0
      ? currentIndex < currentValues.length - 1
      : currentIndex > 0;
    const nextOffset = hasAdjacentTab ? deltaX : deltaX * 0.24;

    setSwipeOffsetX(nextOffset);
    setIsSwiping(true);
    return true;
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    setSwipeOffsetX(0);
    setIsSwiping(false);
    unbindWindow();
    startRef.current = null;
    if (!canStartSwipe(event)) return;

    const host = event.currentTarget;
    const width = host.getBoundingClientRect().width;
    if (width > 0) setContainerWidth(width);

    startRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      host,
    };

    const onWinMove = (moveEvent: globalThis.PointerEvent) => {
      const locked = moveSwipe(moveEvent.clientX, moveEvent.clientY, moveEvent.pointerId);
      if (locked) moveEvent.preventDefault();
    };
    const onWinUp = (upEvent: globalThis.PointerEvent) => {
      finishSwipe(upEvent.clientX, upEvent.clientY, upEvent.pointerId);
    };

    listenersRef.current = { move: onWinMove, up: onWinUp };
    window.addEventListener("pointermove", onWinMove, { passive: false });
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinUp);
  }, [canStartSwipe, finishSwipe, moveSwipe, unbindWindow]);

  const onClickCapture = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  }, []);

  return {
    ref: bindHost,
    onPointerDown,
    onClickCapture,
    swipeOffsetX,
    isSwiping,
    containerWidth,
  };
}

export function getSwipeTrackStyle(
  activeIndex: number,
  count: number,
  offsetX: number,
  isSwiping: boolean,
  containerWidth = 0,
): CSSProperties {
  const gap = count > 1 ? 4 : 0;
  const x = containerWidth > 0
    ? -activeIndex * (containerWidth + gap) + offsetX
    : 0;

  return {
    display: "flex",
    gap,
    width: "100%",
    transform: containerWidth > 0
      ? `translate3d(${x}px, 0, 0)`
      : `translate3d(-${activeIndex * 100}%, 0, 0)`,
    transition: isSwiping ? "none" : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
    willChange: isSwiping ? "transform" : "auto",
  };
}

export function getSwipePanelWidth(_count = 1) {
  return "100%";
}

/** Pixel-only X for tab tracks whose panels are one host-width each. */
export function getSwipeX(
  activeIndex: number,
  offsetX: number,
  containerWidth: number,
) {
  if (containerWidth <= 0) return 0;
  return -activeIndex * containerWidth + offsetX;
}
