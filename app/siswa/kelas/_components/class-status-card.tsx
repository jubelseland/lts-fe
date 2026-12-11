import { AlertCircle, RefreshCw, Users } from "lucide-react";

interface ClassStatusCardProps {
  tone: "empty" | "error";
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  actionPending?: boolean;
  actionDisabled?: boolean;
}

export function ClassStatusCard({
  tone,
  title,
  description,
  actionLabel,
  onAction,
  actionPending = false,
  actionDisabled = false,
}: ClassStatusCardProps) {
  const isError = tone === "error";

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
      <div
        className={`mb-4 flex size-12 items-center justify-center rounded-2xl ${
          isError ? "bg-rose-50 text-rose-500" : "bg-slate-100 text-slate-500"
        }`}
        aria-hidden="true"
      >
        {isError ? <AlertCircle className="size-6" /> : <Users className="size-6" />}
      </div>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onAction}
        disabled={actionDisabled || actionPending}
        className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0D47A1] px-4 py-2.5 text-sm font-bold text-white transition-transform hover:bg-[#0B3D8C] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0D47A1]/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        {isError ? (
          <RefreshCw className={`size-3.5 ${actionPending ? "animate-spin" : ""}`} aria-hidden="true" />
        ) : null}
        {actionLabel}
      </button>
    </div>
  );
}
