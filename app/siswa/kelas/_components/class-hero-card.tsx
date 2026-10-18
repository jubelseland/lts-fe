import type { StudentTeam } from "@/lib/api/teams/teams.schemas";
import { getAgeClassKit } from "@/lib/api/teams/teams.catalog";
import { useTranslation } from "@/store/i18n-store";

interface ClassHeroCardProps {
  team: StudentTeam;
  staffCount: number;
  studentCount: number | null;
}

export function ClassHeroCard({ team, staffCount, studentCount }: ClassHeroCardProps) {
  const { t } = useTranslation();
  const kit = getAgeClassKit(team.age_class);
  const isActive = team.is_active !== false;
  const ageLabel = kit?.label;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white"
      aria-label={team.name}
    >
      {ageLabel ? (
        <p className="absolute top-0 right-0 rounded-bl-xl bg-[#C91D2E] px-2.5 py-1.5 text-[11px] font-bold tracking-tight text-white">
          {ageLabel}
        </p>
      ) : null}

      <div className="px-5 pt-5 pb-4">
        <p className="pr-14 text-xs font-medium text-slate-500">
          {isActive ? t("student_class_eyebrow") : t("student_class_inactive_badge")}
        </p>

        <h2 className="mt-2 text-[1.7rem] leading-8 font-extrabold tracking-tight text-slate-900">
          {team.name}
        </h2>

        {ageLabel ? null : (
          <p className="mt-1 text-xs text-slate-500">{t("student_class_age_unknown")}</p>
        )}

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3 text-sm text-slate-600">
          <p>
            <span className="font-bold text-slate-900">{staffCount}</span>
            {` ${t("student_class_staff_count")}`}
          </p>
          {studentCount == null ? null : (
            <p>
              <span className="font-bold text-slate-900">{studentCount}</span>
              {` ${t("student_class_teammates_count")}`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
