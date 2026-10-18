import type { ReactNode } from "react";

interface AccountCardProps {
  children: ReactNode;
  className?: string;
}

export function AccountCard({ children, className = "" }: AccountCardProps) {
  return (
    <section className={`rounded-[24px] border border-slate-100 bg-white p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] ${className}`}>
      {children}
    </section>
  );
}

interface CardHeadingProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function CardHeading({ icon, title, description, action }: CardHeadingProps) {
  return (
    <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon}
        <div className="min-w-0">
          <h2 className="truncate text-sm font-black tracking-tight text-slate-800">{title}</h2>
          <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function CardIcon({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "indigo" | "emerald" | "amber" }) {
  const tones = {
    blue: "border-blue-100/80 bg-blue-50 text-blue-600",
    indigo: "border-indigo-100/80 bg-indigo-50 text-indigo-600",
    emerald: "border-emerald-100/80 bg-emerald-50 text-emerald-600",
    amber: "border-amber-100/80 bg-amber-50 text-amber-600",
  };

  return <div className={`flex size-10 shrink-0 items-center justify-center rounded-2xl border shadow-xs ${tones[tone]}`}>{children}</div>;
}

export function DataField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold text-slate-400">{label}</dt>
      <dd className={`mt-1 break-words text-sm font-bold text-slate-800 ${mono ? "font-mono tracking-wide" : ""}`}>{value}</dd>
    </div>
  );
}
