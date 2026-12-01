import type { BodyPhase } from '@/db/schema';
import type { Announcement } from '@/features/announcements/data';
import { tipFor, type Tip } from '@/features/notifications/tips';
import type { Locale } from '@/i18n';
import { DAY_MS } from '@/lib/date';

import { guidesFor } from './guides';

/** The promos the lifter can put away for a while (each keeps its own snooze in MMKV). */
export type SnoozableCard = 'account' | 'widget' | 'guides';

/**
 * One card of Home's carousel. The ids are React keys and nothing more: none
 * is stored, so a card can be renamed freely.
 */
export type HomeCard =
  | { kind: 'announcement'; id: string; announcement: Announcement }
  | { kind: 'calories'; id: string }
  | { kind: 'account'; id: string }
  | { kind: 'widget'; id: string }
  | { kind: 'guide'; id: string; docId: string }
  | { kind: 'tip'; id: string }
  | { kind: 'guides'; id: string };

export type HomeCardInput = {
  /** Every announcement shipped (`announcements/data`): the modal shows one once, the card stays. */
  announcements: readonly Announcement[];
  /** The local hour, 0–23, as of the last time Home came into view. */
  hour: number;
  /** Whether the diary holds anything for today. */
  loggedToday: boolean;
  /** A device-only lifter (`users.authKind` 'local'): the account card is theirs alone. */
  localOnly: boolean;
  /** The widget is KNOWN absent (Android said so) — never pitched on an unknown state. */
  widgetAbsent: boolean;
  /** The promos the lifter put away, while their snooze runs. */
  snoozed: ReadonlySet<SnoozableCard>;
  /** The running phase (`body_goals`), which picks the guides. */
  phase: BodyPhase | null;
  /** A running day count (`dayNumber`): the guides and the tip move on once a day. */
  day: number;
};

/**
 * From this hour an empty diary is worth a nudge: earlier, "nothing logged" is
 * just a morning. It replaces the Calories notification, which asked at a fixed
 * time whether anything had been eaten or not.
 */
export const EVENING_HOUR = 18;

/** Days since 1970-01-01 for a 'YYYY-MM-DD' key — a count that moves on at local midnight. */
export const dayNumber = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};

/**
 * The tip of `day`: the whole pool in turn, one a day. `tipFor`'s slot × weekday
 * walk read with the week as the slot, so its index is the day itself.
 */
export const dailyTip = (locale: Locale, day: number): Tip =>
  tipFor(locale, Math.floor(day / 7), (day % 7) + 1);

/**
 * Home's carousel, in the order it rotates: what is news or due today first
 * (an announcement, the evening's empty diary), then the promos the lifter can
 * put away, then the reading — the guides for their phase, a tip, and the
 * knowledge base itself. Nothing here gates anything: each card is a way in to
 * something reachable elsewhere.
 */
export const homeCards = (input: HomeCardInput): HomeCard[] => {
  const cards: HomeCard[] = input.announcements.map((announcement) => ({
    kind: 'announcement',
    id: `announcement-${announcement.id}`,
    announcement,
  }));
  if (!input.loggedToday && input.hour >= EVENING_HOUR)
    cards.push({ kind: 'calories', id: 'calories' });
  if (input.localOnly && !input.snoozed.has('account'))
    cards.push({ kind: 'account', id: 'account' });
  if (input.widgetAbsent && !input.snoozed.has('widget'))
    cards.push({ kind: 'widget', id: 'widget' });
  for (const docId of guidesFor(input.phase, input.day)) {
    cards.push({ kind: 'guide', id: `guide-${docId}`, docId });
  }
  cards.push({ kind: 'tip', id: 'tip' });
  if (!input.snoozed.has('guides')) cards.push({ kind: 'guides', id: 'guides' });
  return cards;
};
