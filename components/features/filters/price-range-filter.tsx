"use client";

import { formatMerchPrice } from "@/lib/api/marketplace/marketplace.catalog";
import { cn } from "@/lib/utils";
import type { LanguageCode } from "@/lib/i18n/dictionaries";

export type PriceRangeValue = {
  min: number;
  max: number;
};

export type PriceRangePreset = {
  id: string;
  label: string;
  value: PriceRangeValue;
};

export function priceStep(min: number, max: number) {
  const span = Math.max(0, max - min);
  if (span <= 0) return 1000;
  if (span <= 50_000) return 5_000;
  if (span <= 250_000) return 10_000;
  return 25_000;
}

export function isFullPriceRange(value: PriceRangeValue, bounds: PriceRangeValue) {
  return value.min === bounds.min && value.max === bounds.max;
}

export function PriceRangeFilter({
  bounds,
  value,
  onChange,
  presets = [],
  lang = "id",
}: {
  bounds: PriceRangeValue;
  value: PriceRangeValue;
  onChange: (next: PriceRangeValue) => void;
  presets?: PriceRangePreset[];
  lang?: LanguageCode;
}) {
  const step = priceStep(bounds.min, bounds.max);
  const span = Math.max(step, bounds.max - bounds.min);
  const minPercent = ((value.min - bounds.min) / span) * 100;
  const maxPercent = ((value.max - bounds.min) / span) * 100;
  const single = bounds.min === bounds.max;

  const clamp = (next: PriceRangeValue): PriceRangeValue => {
    const min = Math.min(Math.max(bounds.min, next.min), bounds.max);
    const max = Math.min(Math.max(bounds.min, next.max), bounds.max);
    if (min <= max) return { min, max };
    return next.min > value.min ? { min, max: min } : { min: max, max };
  };

  const clampAndSet = (next: PriceRangeValue) => {
    onChange(clamp(next));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {lang === "en" ? "From" : "Dari"}
          </p>
          <p className="text-sm font-black text-slate-900">{formatMerchPrice(value.min, lang)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {lang === "en" ? "To" : "Sampai"}
          </p>
          <p className="text-sm font-black text-slate-900">{formatMerchPrice(value.max, lang)}</p>
        </div>
      </div>

      <div className={cn("relative h-8", single && "opacity-50 pointer-events-none")}>
        <div className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-100" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#4f46e5]"
          style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
        />
        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={step}
          value={value.min}
          aria-label={lang === "en" ? "Minimum price" : "Harga minimum"}
          onChange={(event) => clampAndSet({ ...value, min: Number(event.target.value) })}
          className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#4f46e5] [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#4f46e5]"
        />
        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={step}
          value={value.max}
          aria-label={lang === "en" ? "Maximum price" : "Harga maksimum"}
          onChange={(event) => clampAndSet({ ...value, max: Number(event.target.value) })}
          className="absolute inset-0 w-full appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#4f46e5] [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#4f46e5]"
        />
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const active = value.min === preset.value.min && value.max === preset.value.max;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(clamp(preset.value))}
                className={cn(
                  "h-8 px-3 rounded-full text-[11px] font-bold border transition active:scale-95",
                  active
                    ? "bg-[#ede9fe] border-[#4f46e5] text-[#4f46e5]"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
