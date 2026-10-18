"use client";

import { cn } from "@/lib/utils";

export function ImageSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "h-full w-full animate-pulse bg-[linear-gradient(110deg,#ecebff_8%,#f6f5ff_18%,#ecebff_33%)] bg-[length:200%_100%]",
        className,
      )}
      aria-hidden
    />
  );
}
