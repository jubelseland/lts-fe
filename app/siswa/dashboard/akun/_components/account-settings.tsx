import { ChevronRight, Globe2, LogOut } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { PushNotificationToggle } from "@/components/notifications/push-notification-toggle";

export function AccountSettings({ onLogout }: { onLogout: () => void }) {
  const { t, lang, toggleLanguage } = useTranslation();

  return (
    <div className="space-y-3 pt-1">
      <PushNotificationToggle />
      <button
        type="button"
        onClick={toggleLanguage}
        className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-left shadow-xs transition-all hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/25 active:scale-[0.98]"
      >
        <span className="flex items-center gap-3">
          <span className="rounded-lg bg-white p-1.5 shadow-sm"><Globe2 className="size-5 text-slate-500" /></span>
          <span><strong className="block text-sm font-extrabold leading-none text-slate-800">{t("profile_app_lang")}</strong><small className="mt-1 block text-[10px] font-medium text-slate-500">{t("profile_switch_lang")}</small></span>
        </span>
        <span className="flex items-center gap-2"><span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold uppercase text-blue-600">{lang}</span><ChevronRight className="size-4 text-slate-400" /></span>
      </button>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 font-extrabold text-rose-600 shadow-xs transition-all hover:border-rose-200 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-rose-500/25 active:scale-[0.98]"
      >
        <LogOut className="size-5 text-rose-500" aria-hidden="true" />
        {t("profile_logout")}
      </button>
    </div>
  );
}
