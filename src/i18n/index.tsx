import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useMemo, useState, useTransition } from 'react';

import { resolveNumberStyle, type NumberFormat, type NumberStyle } from '@/lib/number-format';
import { settings } from '@/lib/storage';

import { en, type TranslationKey } from './en';
import { es } from './es';
import { interpolate } from './interpolate';

export type { TranslationKey } from './en';
export type Locale = 'en' | 'es';

/** Spanish if the device's primary language is Spanish, otherwise English. */
const deviceLocale = (): Locale => {
  try {
    return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
};

/** The effective locale outside React (notification copy, background work).
 * Same resolution the provider uses: saved choice, else device language. */
export const resolveLocale = (): Locale => settings.getLocale() ?? deviceLocale();

/** The number style outside React (the widget, notification copy): the stored format, read
 * for the locale the copy is in. Screens use `useNumberFormat`. */
export const storedNumberStyle = (locale: Locale = resolveLocale()): NumberStyle =>
  resolveNumberStyle(settings.getNumberFormat(), locale);

export const LOCALES: { value: Locale; key: TranslationKey }[] = [
  { value: 'en', key: 'lang.en' },
  { value: 'es', key: 'lang.es' },
];

const DICTS: Record<Locale, Record<TranslationKey, string>> = { en, es };

export type TFunction = (key: TranslationKey, vars?: Record<string, string | number>) => string;

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** The number format chosen in Settings, and the style it writes in this locale. */
  numberFormat: NumberFormat;
  setNumberFormat: (format: NumberFormat) => void;
  numberStyle: NumberStyle;
  /** True while a locale or number-format switch re-renders the tree (show a blocking overlay). */
  pending: boolean;
  t: TFunction;
};

const I18nContext = createContext<I18nContextValue | null>(null);

/**
 * The translator for a locale, outside React — for surfaces drawn with no
 * provider mounted (the home-screen widget's headless renders). Its numbers
 * follow the stored format unless a style is handed in. Screens use `useT`.
 */
export const tFor =
  (locale: Locale, style: NumberStyle = storedNumberStyle(locale)): TFunction =>
  (key, vars) =>
    interpolate(DICTS[locale][key] ?? en[key] ?? key, vars, style);

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
  // Saved choice wins; otherwise default to the device language (first launch).
  const [locale, setLocaleState] = useState<Locale>(() => resolveLocale());
  const [numberFormat, setNumberFormatState] = useState<NumberFormat>(() =>
    settings.getNumberFormat(),
  );

  // Either switch re-renders every mounted screen at once; a transition keeps
  // the tap responsive and exposes `pending` for the overlay.
  const [pending, startTransition] = useTransition();
  const setLocale = useCallback((next: Locale) => {
    settings.setLocale(next);
    startTransition(() => setLocaleState(next));
  }, []);
  const setNumberFormat = useCallback((next: NumberFormat) => {
    settings.setNumberFormat(next);
    startTransition(() => setNumberFormatState(next));
  }, []);

  const numberStyle = resolveNumberStyle(numberFormat, locale);
  const t = useMemo<TFunction>(() => tFor(locale, numberStyle), [locale, numberStyle]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, numberFormat, setNumberFormat, numberStyle, pending, t }),
    [locale, setLocale, numberFormat, setNumberFormat, numberStyle, pending, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = (): I18nContextValue => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within <I18nProvider>.');
  return ctx;
};

/** Convenience hook when a component only needs the translate function. */
export const useT = (): TFunction => useI18n().t;
