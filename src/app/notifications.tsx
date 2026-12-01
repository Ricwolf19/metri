import { useState } from 'react';
import { Text, View } from 'react-native';

import { TopBar } from '@/components/TopBar';
import { Card, Screen, SectionLabel, Stepper, Switch } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { TrainingCalendarCard } from '@/features/calendar/TrainingCalendarCard';
import {
  EVENT_GROUPS,
  NOTIFICATION_EVENTS,
  type EventConfig,
  type NotificationEvent,
} from '@/features/notifications/events';
import { getEventConfig, syncNotificationEvents } from '@/features/notifications/policies';
import {
  MONTH_DAY_MAX,
  monthDayOf,
  toggleWeekday,
} from '@/features/notifications/schedule-entries';
import { TIP_WINDOW } from '@/features/notifications/tips';
import { StartTimeField } from '@/features/training/components/StartTimeField';
import { WeekdayChips } from '@/features/training/components/WeekdayChips';
import { formatClockTime, fromHourMinute, toHourMinute } from '@/features/training/schedule';
import { useT } from '@/i18n';
import { settings } from '@/lib/storage';
import { useClockFormat } from '@/lib/useClockFormat';

/** A control's name inside a card: the form fields' label, never a section heading. */
const FieldLabel = ({ label, className }: { label: string; className?: string }) => (
  <Text
    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
    className={[
      'font-mono-medium text-xs uppercase tracking-wider text-ink-300',
      className ?? '',
    ].join(' ')}
  >
    {label}
  </Text>
);

/** A card's head: what the switch turns on or off, and what that means. */
const SwitchRow = ({
  title,
  body,
  value,
  onValueChange,
}: {
  title: string;
  body: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => (
  <View className="flex-row items-center justify-between">
    <View className="flex-1 pr-4">
      <Text className="text-base font-sans-semibold text-ink-50">{title}</Text>
      <Text className="mt-0.5 text-xs leading-5 text-ink-400">{body}</Text>
    </View>
    <Switch value={value} onValueChange={onValueChange} accessibilityLabel={title} />
  </View>
);

const EventCard = ({ event }: { event: NotificationEvent }) => {
  const t = useT();
  const clock = useClockFormat();
  const [cfg, setCfg] = useState<EventConfig>(() => getEventConfig(event));
  const [timeOpen, setTimeOpen] = useState(false);

  const update = (patch: Partial<EventConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    settings.setEventConfig(event.id, next);
    void syncNotificationEvents();
  };

  const detail = () => {
    switch (event.tuning) {
      case 'daily-random':
        return (
          <Text className="text-xs leading-5 text-ink-400">
            {t('notifEvent.tipsWindow', {
              from: formatClockTime(TIP_WINDOW.from, clock),
              to: formatClockTime(TIP_WINDOW.to, clock),
            })}
          </Text>
        );
      case 'monthly': {
        const dayLabel = t('notifEvent.monthDay');
        return (
          <>
            <FieldLabel label={dayLabel} />
            <View className="mt-2">
              <Stepper
                value={monthDayOf(cfg)}
                min={1}
                max={MONTH_DAY_MAX}
                onChange={(monthDay) => update({ monthDay })}
                decLabel={t('common.decreaseNamed', { label: dayLabel })}
                incLabel={t('common.increaseNamed', { label: dayLabel })}
              />
            </View>
            <FieldLabel label={t('notifEvent.time')} className="mt-5" />
            <StartTimeField
              value={fromHourMinute(cfg.hour, cfg.minute)}
              open={timeOpen}
              onToggle={() => setTimeOpen(!timeOpen)}
              onChange={(startMinute) => update(toHourMinute(startMinute))}
            />
          </>
        );
      }
      case 'weekly':
        return (
          <>
            <FieldLabel label={t('notifEvent.days')} />
            <View className="mt-2">
              <WeekdayChips
                selected={cfg.weekdays}
                onPress={(weekday) => update({ weekdays: toggleWeekday(cfg.weekdays, weekday) })}
              />
            </View>
            <FieldLabel label={t('notifEvent.time')} className="mt-5" />
            <StartTimeField
              value={fromHourMinute(cfg.hour, cfg.minute)}
              open={timeOpen}
              onToggle={() => setTimeOpen(!timeOpen)}
              onChange={(startMinute) => update(toHourMinute(startMinute))}
            />
          </>
        );
    }
  };

  return (
    <Card>
      <SwitchRow
        title={t(event.titleKey)}
        body={t(event.descKey)}
        value={cfg.enabled}
        onValueChange={(enabled) => update({ enabled })}
      />
      {cfg.enabled ? <View className="mt-4 border-t border-ink-800 pt-4">{detail()}</View> : null}
    </Card>
  );
};

/**
 * Notification settings, one section per subject: every notification at once,
 * then each group of the catalogue (`EVENT_GROUPS`), then the phone calendar,
 * which is not a notification and so outlives the master switch. Every section
 * is a `SectionLabel` with a hint; a control inside a card is named by a field
 * label, never by another heading. The catalogue itself is feature-owned — the
 * user tunes events, never adds them.
 */
const Notifications = () => {
  const t = useT();
  const [masterOn, setMasterOn] = useState(settings.getNotificationsEnabled());

  const onMasterToggle = (value: boolean) => {
    setMasterOn(value);
    settings.setNotificationsEnabled(value);
    void syncNotificationEvents();
  };

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-12"
      header={<TopBar showBack title={t('menu.notifications')} />}
    >
      <SectionLabel label={t('notifGroup.all')} className="mt-0" />
      <Card>
        <SwitchRow
          title={t('profile.notificationsLabel')}
          body={t('profile.notificationsHint')}
          value={masterOn}
          onValueChange={onMasterToggle}
        />
      </Card>

      {masterOn
        ? EVENT_GROUPS.map(({ group, labelKey, hintKey }) => {
            const events = NOTIFICATION_EVENTS.filter((e) => e.group === group);
            if (!events.length) return null;
            return (
              <View key={group}>
                <SectionLabel label={t(labelKey)} hint={t(hintKey)} />
                <View className="gap-3">
                  {events.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </View>
              </View>
            );
          })
        : null}

      {/* Not a notification, so the master switch leaves it be. */}
      <TrainingCalendarCard />
    </Screen>
  );
};

export default Notifications;
