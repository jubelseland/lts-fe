import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { dictionaries, LanguageCode, DictionaryKey } from '@/lib/i18n/dictionaries';

interface I18nState {
  lang: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set, get) => ({
      lang: 'id',
      setLanguage: (lang) => set({ lang }),
      toggleLanguage: () => set((state) => ({ lang: state.lang === 'id' ? 'en' : 'id' })),
    }),
    {
      name: 'football-school-i18n',
    }
  )
);

// Hook helper for translation
export const useTranslation = () => {
  const lang = useI18nStore((state) => state.lang);
  const setLanguage = useI18nStore((state) => state.setLanguage);
  const toggleLanguage = useI18nStore((state) => state.toggleLanguage);
  
  const t = (key: DictionaryKey): string => {
    return dictionaries[lang][key] || key;
  };

  return { t, lang, setLanguage, toggleLanguage };
};
