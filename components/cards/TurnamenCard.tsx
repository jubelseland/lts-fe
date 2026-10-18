import React from "react";
import Image from "next/image";
import { ChevronRight, MapPin, Medal, Trophy, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { AchievementCardItem } from "@/lib/api/achievements/achievements.catalog";
import { getAchievementLabelKey } from "@/lib/api/tournaments/tournaments.catalog";

export type TournamentItem = AchievementCardItem;

interface TurnamenCardProps {
  item: TournamentItem;
  onClick?: (item: TournamentItem) => void;
}

export function ChampionCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className="relative h-[132px] w-full overflow-hidden rounded-2xl text-left ring-1 ring-inset ring-amber-400"
    >
      <Image
        src="/images/maskot/header.webp"
        alt=""
        fill
        sizes="(max-width: 448px) 100vw, 448px"
        className="object-cover object-[82%_center]"
      />
      <div className="absolute inset-0 bg-linear-to-r from-[#07070a] from-8% via-[#07070a]/82 via-42% to-transparent" />

      <div className="relative z-10 flex h-full w-[64%] flex-col justify-center py-3 pl-4 pr-2 text-white">
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold">
            {item.ku}
          </span>
          <span className="text-[10px] text-white/70">{item.date}</span>
        </div>

        <h3 className="mt-1 truncate text-sm font-bold tracking-tight">{item.title}</h3>

        <p className="mt-1 flex items-center gap-1 text-[10px] text-white/75">
          <Users className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">
            {t("student_tourney_team")}: {item.teamName}
          </span>
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/75">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">{item.location}</span>
        </p>

        <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full border border-amber-400/70 bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          <Trophy className="h-3 w-3" aria-hidden />
          {item.rankLabel || t(getAchievementLabelKey(item.achievementType))}
        </span>
      </div>

      <span className="absolute right-2.5 bottom-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900">
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export function TurnamenCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className="flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-3 text-left shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
        <Medal className="h-7 w-7 text-slate-400" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
            {item.ku}
          </span>
          <span className="text-[10px] text-slate-400">{item.date}</span>
        </div>
        <h3 className="mt-1 truncate text-sm font-bold text-slate-900">{item.title}</h3>
        <p className="mt-0.5 truncate text-[10px] text-slate-500">
          {t("student_tourney_team")}: {item.teamName}
        </p>
        <span className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
          <Trophy className="h-3 w-3" aria-hidden />
          {item.rankLabel || t(getAchievementLabelKey(item.achievementType))}
        </span>
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <ChevronRight className="h-4 w-4" />
      </span>
    </button>
  );
}

export function AchievementListCard(props: TurnamenCardProps) {
  if (props.item.achievementType === "gold") {
    return <ChampionCard {...props} />;
  }
  return <TurnamenCard {...props} />;
}
