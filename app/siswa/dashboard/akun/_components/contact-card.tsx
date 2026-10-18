import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentAccountView } from "../_utils/student-account-view";
import { AccountCard, CardHeading, CardIcon } from "./account-card";

export function ContactCard({ account }: { account: StudentAccountView }) {
  const { t } = useTranslation();

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon tone="emerald"><Mail className="size-5" /></CardIcon>}
        title={t("profile_contact_title")}
        description={t("profile_contact_desc")}
      />
      <div className="space-y-3.5">
        <ContactRow icon={<Mail className="size-4" />} label={t("profile_email")} value={account.email} tone="blue" />
        <ContactRow icon={<Phone className="size-4" />} label={t("profile_phone")} value={account.phone} tone="emerald" />
        <ContactRow icon={<MapPin className="size-4" />} label={t("profile_address")} value={account.address} tone="orange" divided />
      </div>
    </AccountCard>
  );
}

function ContactRow({ icon, label, value, tone, divided = false }: { icon: ReactNode; label: string; value: string; tone: "blue" | "emerald" | "orange"; divided?: boolean }) {
  const tones = { blue: "bg-sky-50 text-sky-600", emerald: "bg-emerald-50 text-emerald-600", orange: "bg-orange-50 text-orange-600" };
  return (
    <div className={`flex items-start gap-3 ${divided ? "border-t border-slate-100 pt-3" : ""}`}>
      <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
