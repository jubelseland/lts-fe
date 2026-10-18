"use client";

import { memo, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { TeamStaff } from "@/lib/api/teams/teams.schemas";
import { useTranslation } from "@/store/i18n-store";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function InitialsMark({ name, size }: { name: string; size: "md" | "lg" }) {
  const dimension = size === "lg" ? "size-20" : "size-14";
  const textClass = size === "lg" ? "text-xl" : "text-sm";

  return (
    <div
      className={`flex ${dimension} shrink-0 items-center justify-center rounded-2xl bg-[#0A2A4A] font-bold tracking-wide text-white ${textClass}`}
      aria-hidden="true"
    >
      {initialsFromName(name)}
    </div>
  );
}

export function CoachPhoto({
  name,
  photoUrl,
  size = "md",
}: {
  name: string;
  photoUrl?: string | null;
  size?: "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const dimension = size === "lg" ? "size-20" : "size-14";

  if (!photoUrl || failed) {
    return <InitialsMark name={name} size={size} />;
  }

  return (
    <div className={`${dimension} shrink-0 overflow-hidden rounded-2xl bg-slate-200`}>
      {/* Coach photos come from the authenticated employee API. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={toPwaMediaUrl(photoUrl)}
        alt=""
        className="size-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

interface StaffCardProps {
  staff: TeamStaff;
  onSelect: (staffId: string) => void;
}

export const StaffCard = memo(function StaffCard({ staff, onSelect }: StaffCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onSelect(staff.id)}
      aria-haspopup="dialog"
      aria-label={`${t("student_class_open_staff")}: ${staff.name}`}
      className="group flex w-full cursor-pointer items-center gap-3 rounded-[22px] border border-slate-100 bg-white p-3.5 text-left shadow-sm transition-transform hover:border-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0A2A4A]/25 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <CoachPhoto name={staff.name} photoUrl={staff.photoUrl} />

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-slate-900">{staff.name}</span>
        <span className="mt-0.5 block truncate text-xs font-medium text-slate-500">{staff.role}</span>
        {staff.licenseNumber ? (
          <span className="mt-1 block truncate text-[11px] text-slate-400">
            {t("student_class_license")} {staff.licenseNumber}
          </span>
        ) : null}
      </span>

      <ChevronRight
        className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-500 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </button>
  );
});
