import { Pencil, UserRound } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentAccountView } from "../_utils/student-account-view";
import { AccountCard, CardHeading, CardIcon, DataField } from "./account-card";

export function PersonalDataCard({ account, onEdit }: { account: StudentAccountView; onEdit: () => void }) {
  const { t } = useTranslation();

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon tone="indigo"><UserRound className="size-5" /></CardIcon>}
        title={t("profile_personal_bio")}
        description={t("profile_birth_info")}
        action={(
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-600 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/25"
          >
            <Pencil className="size-3" aria-hidden="true" />
            {t("profile_edit")}
          </button>
        )}
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <DataField label={t("profile_name")} value={account.fullName} />
        <DataField label={t("profile_gender")} value={account.gender} />
        <DataField label={t("profile_birthplace")} value={account.birthPlace} />
        <DataField label={t("profile_birthdate")} value={account.birthDate} mono />
        <DataField label={t("profile_age")} value={`${account.age} ${t("profile_years")}`} />
        <DataField label={t("profile_religion")} value={account.religion} />
      </dl>
    </AccountCard>
  );
}
