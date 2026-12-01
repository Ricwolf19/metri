import type { Href } from 'expo-router';
import type { ComponentType } from 'react';

import { BookIcon, CameraIcon, DumbbellIcon, type IconProps } from '@/components/icons';
import { CALC_META, calcShortTitle } from '@/features/calculators/registry';
import { getDocs } from '@/features/docs';
import type { Locale } from '@/i18n';

/**
 * Quick-access catalogue: every calculator and guide (generated from the same
 * sources the knowledge base renders) plus the extras — the user pins any of them to Home.
 * Ids are stable (`calc-<id>`, `doc-<slug>`) and persisted in MMKV; never
 * reuse or rename one.
 */
type QuickActionKind = 'calc' | 'doc' | 'other';

export type QuickAction = {
  id: string;
  title: string;
  href: Href;
  icon: ComponentType<IconProps>;
  kind: QuickActionKind;
  /** Doc actions only — powers the topic sectioning in the picker. */
  docCategory?: string;
};

/** Ids persisted by older builds → their current equivalent. */
const LEGACY_IDS: Record<string, string> = {
  bmr: 'calc-tdee',
  macros: 'calc-macros',
  onerm: 'calc-onerm',
  bodyfat: 'calc-bodyfat',
  water: 'calc-water',
  ideal: 'calc-idealweight',
  ffmi: 'calc-ffmi',
};

/**
 * What Home shows until the user customizes: the four starter guides, the exercise library and
 * the knowledge base they come from — off the tab bar since 2026-12-01, so Home links it whole.
 */
export const DEFAULT_PINNED = [
  'doc-welcome',
  'doc-measuring-progress',
  'doc-macros',
  'doc-progressive-overload',
  'exercises',
  'explore',
];

export const getQuickActions = (locale: Locale): QuickAction[] => [
  ...CALC_META.map(({ id, icon }) => ({
    id: `calc-${id}`,
    title: calcShortTitle(id, locale),
    href: { pathname: '/calculators/[id]', params: { id } } as Href,
    icon,
    kind: 'calc' as const,
  })),
  ...getDocs(locale).map((doc) => ({
    id: `doc-${doc.id}`,
    title: doc.title,
    href: { pathname: '/docs/[id]', params: { id: doc.id } } as Href,
    icon: BookIcon,
    kind: 'doc' as const,
    docCategory: doc.category,
  })),
  {
    id: 'exercises',
    title: locale === 'es' ? 'Ejercicios' : 'Exercises',
    href: '/training/exercises',
    icon: DumbbellIcon,
    kind: 'other' as const,
  },
  {
    id: 'progress',
    title: locale === 'es' ? 'Fotos de progreso' : 'Progress photos',
    href: '/progress',
    icon: CameraIcon,
    kind: 'other' as const,
  },
  // The knowledge base itself (`explore.title`), every guide and calculator behind one tile.
  {
    id: 'explore',
    title: locale === 'es' ? 'Guías y herramientas' : 'Guides & tools',
    href: '/explore',
    icon: BookIcon,
    kind: 'other' as const,
  },
];

export const getQuickAction = (id: string, locale: Locale): QuickAction | undefined => {
  const resolved = LEGACY_IDS[id] ?? id;
  return getQuickActions(locale).find((a) => a.id === resolved);
};
