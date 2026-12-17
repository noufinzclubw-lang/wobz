'use client';

/**
 * English / Malayalam switch.
 * The static HTML is always English (so every word is in the page source for
 * search and AI crawlers). Visitors can switch to Malayalam; the choice is kept
 * in localStorage.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import en from '@/i18n/en.json';
import ml from '@/i18n/ml.json';

export type Dict = typeof en;
export type Lang = 'en' | 'ml';

const dicts: Record<Lang, Dict> = { en, ml: ml as Dict };
const STORAGE_KEY = 'wobz-lang';

type Ctx = { lang: Lang; t: Dict; toggle: () => void };
const I18nContext = createContext<Ctx>({ lang: 'en', t: en, toggle: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');

  // Restore a saved choice after hydration (server and client HTML stay identical).
  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === 'ml') setLang('ml');
  }, []);

  // Keep <html lang> in step, for screen readers and the Malayalam font.
  useEffect(() => {
    document.documentElement.lang = lang === 'ml' ? 'ml' : 'en-IN';
  }, [lang]);

  const toggle = useCallback(() => {
    setLang((l) => {
      const next = l === 'en' ? 'ml' : 'en';
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return <I18nContext.Provider value={{ lang, t: dicts[lang], toggle }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
