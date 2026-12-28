"use client";

import { Fragment, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface OtpInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Nama untuk pembaca layar, mis. "Kode verifikasi 6 angka". */
  label: string;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  describedBy?: string;
}

/**
 * Kode verifikasi sebagai kotak per angka di atas satu `<input>` asli, jadi tempel ("123 456"),
 * isi otomatis kode dari email (`autocomplete="one-time-code"`), hapus, dan pembaca layar
 * tetap bekerja seperti input biasa. Kotak hanya tampilan dari nilai input itu.
 */
export function OtpInput({
  id,
  value,
  onChange,
  label,
  length = 6,
  invalid = false,
  disabled = false,
  autoFocus = false,
  describedBy,
}: OtpInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);
  const groupBreak = Math.ceil(length / 2);

  /** Angka diisi dan dihapus dari belakang, sama seperti kotak yang terlihat. */
  const moveCaretToEnd = () => {
    const input = inputRef.current;
    if (!input) return;
    const end = input.value.length;
    if (input.selectionStart === input.selectionEnd) input.setSelectionRange(end, end);
  };

  return (
    <div className={cn("relative", invalid && "otp-shake")}>
      <div aria-hidden="true" className="flex items-center gap-2">
        {Array.from({ length }, (_, index) => {
          const digit = value[index] ?? "";
          const active = focused && !disabled && index === activeIndex;
          return (
            <Fragment key={index}>
              {index === groupBreak && (
                <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-slate-300" />
              )}
              <div
                className={cn(
                  "flex h-14 min-w-0 flex-1 items-center justify-center rounded-xl border text-[1.375rem] leading-none font-bold tabular-nums transition-[border-color,background-color,box-shadow] duration-150",
                  invalid
                    ? "border-rose-300 bg-rose-50 text-rose-600"
                    : active
                      ? "border-transparent bg-white text-slate-900 ring-2 ring-[#2B3990]"
                      : digit
                        ? "border-slate-300 bg-white text-slate-900"
                        : "border-slate-200 bg-slate-50 text-slate-900",
                  disabled && "opacity-60",
                )}
              >
                {digit ? (
                  <span
                    key={digit}
                    className="animate-in fade-in zoom-in-75 duration-150 ease-out motion-reduce:animate-none"
                  >
                    {digit}
                  </span>
                ) : (
                  active && (
                    <span className="otp-caret h-6 w-0.5 rounded-full bg-[#2B3990]" />
                  )
                )}
              </div>
            </Fragment>
          );
        })}
      </div>

      <input
        ref={inputRef}
        id={id}
        name="otp"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={`\\d{${length}}`}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        data-1p-ignore
        data-lpignore="true"
        onChange={(event) =>
          onChange(event.target.value.replace(/\D/g, "").slice(0, length))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={moveCaretToEnd}
        className="absolute inset-0 h-full w-full cursor-text rounded-xl border-0 bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent [-webkit-text-fill-color:transparent] disabled:cursor-not-allowed"
      />
    </div>
  );
}
