import React, { createContext, useContext, useMemo } from 'react';

export const LANGUAGES = [
  { id: 'zh-TW', label: '繁體中文', short: '繁' },
  { id: 'zh-CN', label: '简体中文', short: '简' },
  { id: 'en', label: 'English', short: 'EN' },
];

export const DEFAULT_LANGUAGE = 'zh-TW';

export function normalizeLang(lang) {
  if (lang === 'zh-CN' || lang === 'en' || lang === 'zh-TW') return lang;
  return DEFAULT_LANGUAGE;
}

/**
 * Pure translation selector usable inside hooks, utilities, and React components.
 * Defaults to Traditional Chinese (zh-TW).
 */
export function pickLang(lang, zhTW, zhCN, en) {
  const safe = normalizeLang(lang);
  if (safe === 'zh-CN') return zhCN;
  if (safe === 'en') return en;
  return zhTW;
}

export function getDateLocale(lang) {
  const safe = normalizeLang(lang);
  if (safe === 'zh-CN') return 'zh-CN';
  if (safe === 'en') return 'en-US';
  return 'zh-TW';
}

const I18nContext = createContext({
  lang: DEFAULT_LANGUAGE,
  setLang: () => {},
  tr: (zhTW, zhCN, en) => pickLang(DEFAULT_LANGUAGE, zhTW, zhCN, en),
});

export function I18nProvider({ lang = DEFAULT_LANGUAGE, setLang = () => {}, children }) {
  const value = useMemo(() => {
    const safeLang = normalizeLang(lang);
    return {
      lang: safeLang,
      setLang,
      tr: (zhTW, zhCN, en) => pickLang(safeLang, zhTW, zhCN, en),
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
