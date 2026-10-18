"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { Trophy, ArrowLeft, Medal, Award } from "lucide-react";
import { AchievementListCard } from "@/components/cards/TurnamenCard";
import { useTranslation } from "@/store/i18n-store";
import { useStudentAchievements } from "@/lib/api/achievements/use-achievements";
import {
  summarizeAchievements,
  toAchievementCardItem,
} from "@/lib/api/achievements/achievements.catalog";

export default function StudentTournamentPage() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const {
    data: achievements = [],
    isLoading,
    isError,
    refetch,
  } = useStudentAchievements();

  const tournaments = useMemo(
    () => achievements.map((item) => toAchievementCardItem(item, lang)),
    [achievements, lang],
  );

  const record = summarizeAchievements(tournaments);

  const handleOpenDetail = (id: string) => {
    router.push(`/siswa/turnamen/${id}`);
  };

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-transparent font-sans text-slate-800 select-none">
      <div className="relative h-[calc(13.125rem+var(--safe-top))] shrink-0 overflow-hidden">
        <Image
          src="/images/maskot/champ.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-cover object-[80%_center]"
        />
        <div className="absolute inset-0 bg-linear-to-r from-[#07153d]/92 via-[#07153d]/48 to-transparent" />

        <button
          onClick={() => router.push("/siswa/dashboard")}
          className="absolute left-4 top-[calc(var(--safe-top)+0.75rem)] z-10 w-10 h-10 rounded-full bg-black/25 hover:bg-black/35 backdrop-blur-sm flex items-center justify-center text-white transition-all cursor-pointer"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="absolute left-5 top-[calc(var(--safe-top)+3.25rem)] right-[36%]">
          <h1 className="text-[22px] font-bold leading-[1.2] tracking-tight text-white">
            {t("student_tourney_title_list")}
          </h1>
          <p className="mt-2 max-w-55 text-[11px] leading-relaxed text-white/80">
            {t("student_tourney_hero_subtitle")}
          </p>
        </div>
      </div>

      <section className="relative z-10 -mt-10 flex min-h-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-4xl mt-4">
          <Image
            src="/images/maskot/bg.webp"
            alt=""
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-b from-white from-0% via-white/80 via-16% to-transparent to-52%" />
        </div>

        <div className="relative z-20 mx-auto w-full shrink-0 px-5">
          <div className="rounded-3xl border border-slate-100 bg-white px-1.5 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
            <div className="grid grid-cols-3 divide-x divide-slate-100">
              <div className="flex items-center justify-center gap-2 px-2">
                <Trophy
                  className="h-5 w-5 shrink-0 text-amber-500"
                  aria-hidden
                />
                <div className="text-center">
                  <p className="text-lg font-bold leading-none tabular-nums text-amber-600">
                    {record.juara1}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_champions")}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 px-2">
                <Medal className="h-5 w-5 shrink-0 text-sky-700" aria-hidden />
                <div className="text-center">
                  <p className="text-lg font-bold leading-none tabular-nums text-slate-900">
                    {record.juara2}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_runners")}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 px-2">
                <Award
                  className="h-5 w-5 shrink-0 text-slate-500"
                  aria-hidden
                />
                <div className="text-center">
                  <p className="text-lg font-bold leading-none tabular-nums text-slate-900">
                    {record.prestasi}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_honours")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-5 pb-10 pt-4">
          {isLoading ? (
            <div className="space-y-3" aria-busy>
              <p className="sr-only">{t("student_tourney_loading")}</p>
              <div className="h-33 rounded-2xl bg-white/80 animate-pulse" />
              <div className="h-24 rounded-2xl bg-white/80 animate-pulse" />
            </div>
          ) : isError ? (
            <button
              type="button"
              onClick={() => refetch()}
              className="w-full rounded-2xl border border-rose-100 bg-rose-50 px-4 py-5 text-center text-sm font-medium text-rose-700"
            >
              {t("student_tourney_load_error")}
            </button>
          ) : tournaments.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center px-2 pb-6 pt-2 text-center">
              <Image
                src="/images/maskot/empty.webp"
                alt=""
                width={420}
                height={420}
                className="h-auto w-[min(100%,320px)] object-contain"
              />
              <p className="mt-2 text-sm font-bold text-slate-800">
                {t("student_tourney_empty")}
              </p>
            </div>
          ) : (
            tournaments.map((item) => (
              <AchievementListCard
                key={item.id}
                item={item}
                onClick={(card) => handleOpenDetail(card.id)}
              />
            ))
          )}
        </div>
      </section>

      <MobileDock />
    </div>
  );
}
