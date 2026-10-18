"use client";

export function PaymentListSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-36 animate-pulse rounded-[28px] bg-slate-200/70" />
      <div className="space-y-3">
        <div className="h-4 w-40 animate-pulse rounded-md bg-slate-200/80" />
        <div className="space-y-1 rounded-[22px] bg-white p-1">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-2xl px-2.5 py-2">
              <div className="size-9 shrink-0 animate-pulse rounded-xl bg-slate-200/80" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-1/2 animate-pulse rounded-md bg-slate-200/80" />
                <div className="h-2.5 w-2/3 animate-pulse rounded-md bg-slate-200/60" />
              </div>
              <div className="h-3.5 w-16 animate-pulse rounded-md bg-slate-200/80" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
