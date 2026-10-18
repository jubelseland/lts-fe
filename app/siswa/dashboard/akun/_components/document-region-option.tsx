import { Flag, Globe2 } from "lucide-react";
import type { StudentDocumentRegion } from "../_utils/documents";

interface DocumentRegionOptionProps {
  region: StudentDocumentRegion;
  selectedRegion: StudentDocumentRegion | null;
  label: string;
  description: string;
  onSelect: (region: StudentDocumentRegion) => void;
}

export function DocumentRegionOption({
  region,
  selectedRegion,
  label,
  description,
  onSelect,
}: DocumentRegionOptionProps) {
  const isSelected = selectedRegion === region;
  const Icon = region === "indonesia" ? Flag : Globe2;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(region)}
      className={`flex min-h-[58px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/20 motion-reduce:transition-none ${isSelected ? "border-sky-400 bg-white shadow-sm" : "border-sky-100 bg-white/60 hover:border-sky-300 hover:bg-white"}`}
    >
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${isSelected ? "bg-sky-50" : "bg-white"} ${region === "indonesia" ? "text-rose-500" : isSelected ? "text-sky-600" : "text-slate-400"}`}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block truncate text-xs font-extrabold text-slate-800">{label}</strong>
        <span className="mt-0.5 block truncate text-[10px] font-medium text-slate-500">{description}</span>
      </span>
    </button>
  );
}
