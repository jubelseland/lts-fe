import { Trophy } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentAccountView } from "../_utils/student-account-view";
import { AccountCard, CardHeading, CardIcon, DataField } from "./account-card";
import { formatNik } from "@/lib/utils/format-nik";

export function StatsCard({ account }: { account: StudentAccountView }) {
  const { t } = useTranslation();

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon><Trophy className="size-5" /></CardIcon>}
        title={t("profile_stats")}
        description={t("profile_stats_desc")}
      />
      <dl className="grid grid-cols-2 gap-3">
        <DataField label={t("profile_class")} value={account.groupClass} />
        <DataField label={t("profile_nik")} value={formatNik(account.nik)} mono />
      </dl>
    </AccountCard>
  );
}
