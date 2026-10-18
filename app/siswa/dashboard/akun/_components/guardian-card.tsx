import type { ReactNode } from "react";
import { MapPin, Pencil, Phone, UsersRound } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentAccountView } from "../_utils/student-account-view";
import { AccountCard, CardHeading, CardIcon } from "./account-card";

export function GuardianCard({ account, onEdit }: { account: StudentAccountView; onEdit: () => void }) {
  const { t } = useTranslation();

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon tone="amber"><UsersRound className="size-5" /></CardIcon>}
        title={t("profile_parent_bio")}
        description={t("profile_parent_info")}
        action={(
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-500/25"
          >
            <Pencil className="size-3" aria-hidden="true" />
            {t("profile_edit")}
          </button>
        )}
      />
      <div className="space-y-3">
        <GuardianPerson label={t("profile_father")} name={account.parents.fatherName} job={account.parents.fatherOccupation} />
        <GuardianPerson label={t("profile_mother")} name={account.parents.motherName} job={account.parents.motherOccupation} />
        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
          <InfoRow icon={<Phone className="size-4" />} label={t("profile_emergency_phone")} value={account.parents.emergencyPhone} tone="rose" />
          <InfoRow icon={<MapPin className="size-4" />} label={t("profile_parent_address")} value={account.parents.parentsAddress} tone="sky" />
        </div>
      </div>
    </AccountCard>
  );
}

function GuardianPerson({ label, name, job }: { label: string; name: string; job: string }) {
  const hasName = Boolean(name && name.trim() && name.trim() !== "-");
  const hasJob = Boolean(job && job.trim() && job.trim() !== "-");

  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <p className="text-[11px] font-semibold text-slate-400">{label}</p>
      <p className={`mt-0.5 text-sm font-black ${hasName ? "text-slate-800" : "text-slate-400 font-bold"}`}>
        {hasName ? name : "-"}
      </p>
      {hasJob && (
        <p className="mt-2 border-t border-slate-200/70 pt-2 text-xs font-bold text-slate-600">{job}</p>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string; tone: "rose" | "sky" }) {
  const tones = { rose: "bg-rose-50 text-rose-600", sky: "bg-sky-50 text-sky-600" };
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <div className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-bold text-slate-700">{value}</p>
      </div>
    </div>
  );
}
