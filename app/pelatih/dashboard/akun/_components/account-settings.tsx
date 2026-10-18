"use client";

import React from "react";
import { Globe, LogOut } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { PushNotificationToggle } from "@/components/notifications/push-notification-toggle";

interface AccountSettingsProps {
  onToggleLanguage: () => void;
  onLogout: () => void;
}

export function AccountSettings({
  onToggleLanguage,
  onLogout,
}: AccountSettingsProps) {
  const { t, lang } = useTranslation();

  return (
    <div className="pt-4 space-y-3">
      <PushNotificationToggle />
      <button
        onClick={onToggleLanguage}
        className="w-full py-3.5 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 active:scale-[0.98] text-slate-700 font-bold rounded-2xl shadow-xs transition-all flex items-center justify-between cursor-pointer group"
      >
        <div className="flex items-center space-x-3">
          <div className="bg-white p-1.5 rounded-lg shadow-sm">
            <Globe className="w-5 h-5 text-slate-500 group-hover:text-blue-500 transition-colors" />
          </div>
          <div className="flex flex-col items-start">
            <span className="text-sm font-extrabold text-slate-800 leading-none mb-1">
              {t("profile_app_lang")}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {lang === "id" ? "Indonesia" : "English"}
            </span>
          </div>
        </div>
        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
          {t("profile_switch_lang")}
        </span>
      </button>

      <button
        onClick={onLogout}
        className="w-full py-3.5 px-5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 active:scale-[0.98] text-rose-600 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer group"
      >
        <LogOut className="w-5 h-5 text-rose-500 group-hover:-translate-x-0.5 transition-transform" />
        <span>{t("coach_profile_logout")}</span>
      </button>
    </div>
  );
}
