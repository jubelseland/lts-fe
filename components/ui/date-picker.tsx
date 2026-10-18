"use client";

import * as React from "react";
import { format } from "date-fns";
import { id as dateFnsId } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { id as dayPickerId } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function isoToDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function dateToIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export { isoToDate, dateToIso };

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  id?: string;
  min?: string;
  invalid?: boolean;
  describedBy?: string;
};

export function DatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  className,
  id,
  min,
  invalid,
  describedBy,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = value ? isoToDate(value) : undefined;
  const minDate = min ? isoToDate(min) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          data-empty={!value}
          data-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "flex h-12 w-full min-w-0 shrink justify-start rounded-2xl px-3.5 text-left text-xs font-semibold",
            "data-[empty=true]:text-muted-foreground",
            invalid && "border-rose-400 ring-3 ring-rose-100",
            className
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">
            {selected ? format(selected, "PPP", { locale: dateFnsId }) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] border-0 p-0 shadow-md"
        align="start"
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <Calendar
          mode="single"
          locale={dayPickerId}
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? minDate}
          disabled={minDate ? { before: minDate } : undefined}
          className="w-full"
          classNames={{
            root: "w-full",
            months: "w-full",
            month: "w-full",
          }}
          onSelect={(date) => {
            if (!date) return;
            onChange(dateToIso(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

type DateRangePickerProps = {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
  placeholder?: string;
  className?: string;
};

export function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = "Pilih rentang tanggal",
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const range = {
    from: from ? isoToDate(from) : undefined,
    to: to ? isoToDate(to) : undefined,
  };
  const hasRange = Boolean(range.from);

  const label = range.from
    ? range.to
      ? `${format(range.from, "d MMM yyyy", { locale: dateFnsId })} – ${format(range.to, "d MMM yyyy", { locale: dateFnsId })}`
      : format(range.from, "d MMM yyyy", { locale: dateFnsId })
    : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-empty={!hasRange}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "flex h-12 w-full min-w-0 shrink justify-start rounded-2xl px-3.5 text-left text-xs font-semibold",
            "data-[empty=true]:text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[300px] border-0 p-0 shadow-md"
        align="start"
        side="top"
        collisionPadding={16}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <Calendar
          mode="range"
          locale={dayPickerId}
          captionLayout="dropdown"
          selected={range.from ? range : undefined}
          defaultMonth={range.from}
          className="w-full"
          classNames={{
            root: "w-full",
            months: "w-full",
            month: "w-full",
          }}
          onSelect={(next) => {
            onChange({
              from: next?.from ? dateToIso(next.from) : "",
              to: next?.to ? dateToIso(next.to) : "",
            });
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
