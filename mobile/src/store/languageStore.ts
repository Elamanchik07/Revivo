import { create } from 'zustand';
import { translations, Language } from '../i18n/translations';
import { storage } from '../utils/storage';

interface LanguageState {
  language: Language;
  t: (key: string) => string;
  setLanguage: (lang: Language) => void;
  loadLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: 'ru',

  t: (key: string) => {
    const lang = get().language;
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  },

  setLanguage: async (lang: Language) => {
    set({ language: lang });
    try {
      await storage.setItem('app_language', lang);
    } catch {}
  },

  loadLanguage: async () => {
    try {
      const saved = await storage.getItem('app_language');
      if (saved === 'ru' || saved === 'en') {
        set({ language: saved });
      }
    } catch {}
  },
}));
