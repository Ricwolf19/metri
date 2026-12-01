import type { TranslationKey } from '@/i18n/en';

/**
 * The fixed catalogue of app-scheduled notification events. Feature-owned: the
 * user tunes each one, and shipping a new feature adds its event HERE — the
 * settings screen picks it up and sections it by `group`.
 */
type NotificationEventId = 'metri-tips' | 'weigh-in';

/**
 * Ids that shipped in an earlier build and no longer exist. Their OS
 * notifications outlive the catalogue entry, so the reconciler still has to
 * cancel them — otherwise a retired reminder fires forever.
 *
 * Owner's call, 2026-12-01: the training-time reminder and the session check-in
 * went (the calendar marks the days itself, so asking was inconsistent), and the
 * calorie nudge moved to Home's rotating cards.
 */
export const RETIRED_EVENT_IDS = [
  'daily-checkin',
  'training-time',
  'session-checkin',
  'calories',
] as const;

/**
 * What the settings card offers beyond on/off:
 * - `weekly`       — the weekdays it fires on, and one time of day.
 * - `daily-random` — nothing: once a day, at a moment of the daytime window
 *   (`TIP_WINDOW`) that changes from day to day.
 */
type EventTuning = 'weekly' | 'daily-random';

/** Section of the settings screen: what the notification IS, not what it does. */
export type EventGroup = 'knowledge' | 'reminders';

export type EventConfig = {
  enabled: boolean;
  /** `weekly` events: the time of day. */
  hour: number;
  minute: number;
  /** `weekly` events: the days it fires, expo-numbered (1 = Sun … 7 = Sat); all 7 = daily.
   * The lifter's own pick, never moved by anything else. */
  weekdays: number[];
};

export type NotificationEvent = {
  id: NotificationEventId;
  group: EventGroup;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  notifTitleKey: TranslationKey;
  notifBodyKey: TranslationKey;
  tuning: EventTuning;
  defaults: EventConfig;
};

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

export const NOTIFICATION_EVENTS: NotificationEvent[] = [
  {
    id: 'metri-tips',
    group: 'knowledge',
    titleKey: 'notifEvent.tipsTitle',
    descKey: 'notifEvent.tipsDesc',
    // Copy comes from the rotating pool in `tips.ts`, not from these keys;
    // they stay as the fallback the scheduler never normally reaches.
    notifTitleKey: 'notifEvent.tipsTitle',
    notifBodyKey: 'notifEvent.tipsDesc',
    tuning: 'daily-random',
    // The time fields are not read: each day draws its own moment (`tipMinuteFor`).
    defaults: { enabled: true, hour: 9, minute: 0, weekdays: ALL_DAYS },
  },
  {
    id: 'weigh-in',
    group: 'reminders',
    titleKey: 'notifEvent.weighTitle',
    descKey: 'notifEvent.weighDesc',
    notifTitleKey: 'notif.weighTitle',
    notifBodyKey: 'notif.weighBody',
    tuning: 'weekly',
    // Twice a week, first thing: the same conditions each time (owner's call, 2026-12-01).
    defaults: { enabled: true, hour: 7, minute: 30, weekdays: [2, 5] },
  },
];

/** Render order of the settings sections. */
export const EVENT_GROUPS: { group: EventGroup; labelKey: TranslationKey }[] = [
  { group: 'knowledge', labelKey: 'notifGroup.knowledge' },
  { group: 'reminders', labelKey: 'notifGroup.reminders' },
];
