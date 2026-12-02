import type { Href } from 'expo-router';

import { quizUrl, roadmapUrl } from '@/features/beta/links';
import { WEEKLY_SET_TARGET } from '@/features/training/muscle-load';
import { muscleHeadKey, type MuscleHead } from '@/features/training/muscles';
import type { Locale, TFunction, TranslationKey } from '@/i18n';

import type { InboxKind, InboxMessage, InboxTarget } from './types';
import type { WhatsNewItem } from './whats-new';

/**
 * The inbox in words and destinations, written at render in the app's language
 * from a note's plain data (`types.ts`). Pure, so every rule's sentence is
 * tested against the dictionary.
 */

/** Where a tap goes: a route of the app, or a web page opened in the browser. */
export type InboxLink = { href: Href } | { url: string };

const TARGET_LINKS: Record<InboxTarget, (locale: Locale) => InboxLink> = {
  train: () => ({ href: '/(tabs)/training' }),
  metrics: () => ({ href: '/(tabs)/metrics' }),
  nutrition: () => ({ href: '/(tabs)/nutrition' }),
  checkin: () => ({ href: '/body/checkin' }),
  roadmap: (locale) => ({ url: roadmapUrl(locale) }),
  quiz: (locale) => ({ url: quizUrl(locale) }),
};

export const targetLink = (target: InboxTarget, locale: Locale): InboxLink =>
  TARGET_LINKS[target](locale);

/** A what's-new item's destination in `locale`, or null when it has none. */
export const newsLink = (item: WhatsNewItem, locale: Locale): InboxLink | null =>
  !item.link ? null : 'href' in item.link ? item.link : { url: item.link.url[locale] };

export const KIND_LABEL: Record<InboxKind, TranslationKey> = {
  insight: 'inbox.kind.insight',
  reminder: 'inbox.kind.reminder',
  news: 'inbox.kind.news',
};

/** Muscle names in a sentence; a list of names, never of numbers, so a comma joins them. */
const muscleNames = (heads: readonly MuscleHead[], t: TFunction): string =>
  heads.map((head) => t(muscleHeadKey(head))).join(', ');

const RANGE = { min: WEEKLY_SET_TARGET.min, max: WEEKLY_SET_TARGET.max };

/** A note's title and body. */
export const messageCopy = (m: InboxMessage, t: TFunction): { title: string; body: string } => {
  switch (m.rule) {
    case 'not-training':
      return {
        title: t('inbox.notTraining.title', { days: m.days }),
        body: t(m.plannedToday ? 'inbox.notTraining.today' : 'inbox.notTraining.yesterday'),
      };
    case 'volume-high': {
      const one = m.muscles.length === 1;
      const muscle = t(muscleHeadKey(m.muscles[0]));
      return {
        title: one
          ? t('inbox.volumeHigh.titleOne', { muscle, max: RANGE.max })
          : t('inbox.volumeHigh.titleMany', { count: m.muscles.length, max: RANGE.max }),
        body: one
          ? t('inbox.volumeHigh.bodyOne', { sets: m.topSets, ...RANGE })
          : t('inbox.volumeHigh.bodyMany', {
              muscles: muscleNames(m.muscles, t),
              sets: m.topSets,
              ...RANGE,
            }),
      };
    }
    case 'volume-none': {
      const one = m.muscles.length === 1;
      return {
        title: one
          ? t('inbox.volumeNone.titleOne', { muscle: t(muscleHeadKey(m.muscles[0])), days: m.days })
          : t('inbox.volumeNone.titleMany', { count: m.muscles.length, days: m.days }),
        body: one
          ? t('inbox.volumeNone.bodyOne')
          : t('inbox.volumeNone.bodyMany', { muscles: muscleNames(m.muscles, t) }),
      };
    }
    case 'kcal-off': {
      const percent = Math.round(Math.abs(m.averageKcal / m.targetKcal - 1) * 100);
      return {
        title: t(
          m.averageKcal > m.targetKcal ? 'inbox.kcalOff.titleOver' : 'inbox.kcalOff.titleUnder',
          { percent },
        ),
        body: t('inbox.kcalOff.body', {
          kcal: m.averageKcal,
          days: m.days,
          target: m.targetKcal,
        }),
      };
    }
    case 'protein-low':
      return {
        title: t('inbox.proteinLow.title', { short: m.shortDays, days: m.days }),
        body: t('inbox.proteinLow.body', { target: m.targetG }),
      };
    case 'weigh-in':
      return {
        title: t('inbox.weighIn.title', { days: m.days }),
        body: t('inbox.weighIn.body'),
      };
    case 'roadmap':
      return { title: t('inbox.roadmap.title'), body: t('inbox.roadmap.body') };
    case 'quiz':
      return { title: t('inbox.quiz.title'), body: t('inbox.quiz.body') };
  }
};
