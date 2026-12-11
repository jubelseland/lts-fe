"use client";

import { useState } from "react";
import { ChevronRight, Loader2, MessageCircle, RotateCw } from "lucide-react";
import { useAdminContacts } from "@/lib/api/home/use-home";
import { refreshSubscription } from "@/lib/subscription/refresh";
import { formatPhoneDisplay, toWhatsAppNumber } from "@/lib/text/phone";
import { useTranslation } from "@/store/i18n-store";

/** Kontak admin (WhatsApp) dan tombol muat ulang status, dipakai di semua tampilan terkunci. */
export function LockedHelp() {
  const { t } = useTranslation();
  const { data: contacts, isLoading } = useAdminContacts();
  const [isChecking, setIsChecking] = useState(false);
  const reachable = (contacts ?? []).filter((contact) => toWhatsAppNumber(contact.number));

  const handleRetry = async () => {
    setIsChecking(true);
    await refreshSubscription();
    setIsChecking(false);
  };

  return (
    <div className="space-y-3 text-left">
      <section className="rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.07)]">
        <h2 className="text-[13px] font-bold text-slate-800">{t("sub_contact_admin")}</h2>
        {isLoading ? (
          <Loader2 className="mx-auto mt-3 size-5 animate-spin text-brand-600" />
        ) : reachable.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">{t("sub_no_contact")}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {reachable.map((contact) => (
              <li key={contact.number}>
                <a
                  href={`https://wa.me/${toWhatsAppNumber(contact.number)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-2.5 active:scale-[0.98]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <MessageCircle className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">
                      {contact.name || t("sub_contact_admin")}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {formatPhoneDisplay(contact.number)}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => void handleRetry()}
        disabled={isChecking}
        className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-70"
      >
        <RotateCw className={`size-4 ${isChecking ? "animate-spin" : ""}`} aria-hidden="true" />
        {isChecking ? t("sub_checking") : t("sub_retry")}
      </button>
    </div>
  );
}
