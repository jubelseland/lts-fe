"use client";

import { useEffect, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";

export function ScrambleText({
  text,
  delay = 0,
  duration = 900,
  className,
  as: Tag = "span",
}: {
  text: string;
  delay?: number;
  duration?: number;
  className?: string;
  as?: React.ElementType;
}) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    setDisplay(text);
    if (!text) return;
    let raf = 0;
    let start: number | null = null;
    const timeout = setTimeout(() => {
      const tick = (now: number) => {
        if (start === null) start = now;
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const revealCount = Math.floor(progress * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          if (text[i] === " ") {
            out += " ";
          } else if (i < revealCount) {
            out += text[i];
          } else {
            out += CHARS[Math.floor(Math.random() * CHARS.length)];
          }
        }
        setDisplay(out);
        if (progress < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          setDisplay(text);
        }
      };
      raf = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(raf);
    };
  }, [text, delay, duration]);

  return (
    <Tag className={className} aria-label={text}>
      {display}
    </Tag>
  );
}
