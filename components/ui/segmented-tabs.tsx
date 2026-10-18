"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type SegmentedTabItem<T extends string = string> = {
  value: T;
  label: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
  iconClassName?: string;
  badge?: React.ReactNode;
};

export interface SegmentedTabsProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  items: readonly SegmentedTabItem<T>[];
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
  itemClassName?: string;
  activeItemClassName?: string;
  inactiveItemClassName?: string;
  iconClassName?: string;
  "aria-label"?: string;
}

export function SegmentedTabs<T extends string>({
  value,
  onValueChange,
  items,
  className,
  trackClassName,
  indicatorClassName,
  itemClassName,
  activeItemClassName,
  inactiveItemClassName,
  iconClassName,
  "aria-label": ariaLabel,
}: SegmentedTabsProps<T>) {
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const count = Math.max(items.length, 1);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value),
  );

  const focusItem = (index: number) => {
    const next = items[index];
    if (!next) return;
    onValueChange(next.value);
    buttonsRef.current[index]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative flex w-full rounded-md p-1",
        "bg-slate-200/80",
        trackClassName,
        className,
      )}
    >
      <motion.span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1 bottom-1 z-0 rounded-md bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.06)]",
          indicatorClassName,
        )}
        initial={false}
        animate={{
          left: `calc(${selectedIndex} * ((100% - 0.5rem) / ${count}) + 0.25rem)`,
        }}
        style={{ width: `calc((100% - 0.5rem) / ${count})` }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      />

      {items.map((item, index) => {
        const selected = item.value === value;
        const Icon = item.icon;

        return (
          <button
            key={item.value}
            ref={(node) => {
              buttonsRef.current[index] = node;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                focusItem((index + 1) % items.length);
              }
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                focusItem((index - 1 + items.length) % items.length);
              }
            }}
            className={cn(
              "relative z-10 flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-2 text-[11px] font-semibold tracking-tight transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30",
              selected
                ? (activeItemClassName ?? "text-slate-900")
                : (inactiveItemClassName ?? "text-slate-500"),
              itemClassName,
              item.className,
            )}
          >
            {Icon ? (
              <Icon
                className={cn("size-3.5 shrink-0", iconClassName, item.iconClassName)}
                aria-hidden="true"
              />
            ) : null}
            <span className="truncate">{item.label}</span>
            {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
