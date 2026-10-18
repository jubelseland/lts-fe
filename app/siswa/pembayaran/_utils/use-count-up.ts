import { useEffect, useRef, useState } from "react";

const COUNT_UP_DURATION = 900;

export function useCountUp(
  target: number,
  duration = COUNT_UP_DURATION,
  restartKey?: string | null,
) {
  const [value, setValue] = useState(0);
  const valueRef = useRef(0);
  const previousRestartKeyRef = useRef<string | null | undefined>(restartKey);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
    }

    const shouldRestart = previousRestartKeyRef.current !== restartKey;
    previousRestartKeyRef.current = restartKey;
    const from = shouldRestart ? 0 : valueRef.current;

    if (shouldRestart && valueRef.current !== 0) {
      valueRef.current = 0;
      setValue(0);
    }
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion || from === target) {
      frameRef.current = window.requestAnimationFrame(() => {
        valueRef.current = target;
        setValue(target);
      });

      return () => {
        if (frameRef.current !== null) {
          window.cancelAnimationFrame(frameRef.current);
        }
      };
    }

    let startedAt: number | null = null;

    const animate = (timestamp: number) => {
      if (startedAt === null) startedAt = timestamp;

      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextValue = Math.round(from + (target - from) * easedProgress);

      valueRef.current = nextValue;
      setValue(nextValue);

      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(animate);
      }
    };

    frameRef.current = window.requestAnimationFrame(animate);

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
      }
    };
  }, [duration, restartKey, target]);

  return value;
}
