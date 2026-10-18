import React from "react";
import { User } from "lucide-react";
import type { TeamPlayer } from "@/lib/api/teams/teams.schemas";
import { useTranslation } from "@/store/i18n-store";
import { cn } from "@/lib/utils";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

interface TeamPlayerCardProps {
  player: TeamPlayer;
  isCurrent?: boolean;
  showNumber?: boolean;
  showPosition?: boolean;
  showCaptain?: boolean;
}

function jerseyLabel(number: TeamPlayer["number"]) {
  if (number === null || number === undefined || number === "") return null;
  return String(number);
}

export function TeamPlayerCard({
  player,
  isCurrent = false,
  showNumber = false,
  showPosition = false,
  showCaptain = false,
}: TeamPlayerCardProps) {
  const { t } = useTranslation();
  const number = jerseyLabel(player.number);

  return (
    <div
      className={cn(
        "p-3 rounded-2xl border flex items-center gap-3 shadow-sm transition-colors group",
        isCurrent
          ? "bg-amber-50 border-amber-300 ring-1 ring-amber-200"
          : "bg-white border-slate-100 hover:border-amber-200"
      )}
    >
      <div
        className={cn(
          "w-12 h-12 rounded-full flex items-center justify-center shrink-0 border relative overflow-hidden transition-colors",
          isCurrent
            ? "bg-amber-100 border-amber-200 text-amber-600"
            : "bg-amber-50 border-amber-100 text-amber-500 group-hover:bg-amber-100"
        )}
      >
        {player.photo_url ? (
          <img
            src={toPwaMediaUrl(player.photo_url)}
            alt={player.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <User className="w-5 h-5" />
        )}
        {showNumber && number && (
          <div
            className={cn(
              "absolute -bottom-1 -right-1 text-white text-[9px] font-black w-5 h-5 rounded-md flex items-center justify-center border-2 border-white shadow-sm",
              isCurrent ? "bg-amber-600" : "bg-slate-800"
            )}
          >
            {number}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <h4 className="text-sm font-bold text-slate-800 truncate">{player.name}</h4>
          {showCaptain && player.is_captain && (
            <span className="text-[9px] font-black bg-red-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wider">
              C
            </span>
          )}
          {isCurrent && (
            <span className="text-[9px] font-black bg-amber-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wider">
              {t("student_team_you")}
            </span>
          )}
        </div>
        {showPosition && player.position && (
          <span className="text-xs font-medium text-slate-500">{player.position}</span>
        )}
      </div>
    </div>
  );
}
