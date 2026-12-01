import { useState } from 'react';
import { Text, View } from 'react-native';

import { BellIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import { Card, Screen, SectionLabel, Switch } from '@/components/ui';
import {
  EVENT_GROUPS,
  NOTIFICATION_EVENTS,
  type EventConfig,
  type NotificationEvent,
} from '@/features/notifications/events';
import { TrainingCalendarCard } from '@/features/calendar/TrainingCalendarCard';
import { getEventConfig, syncNotificationEvents } from '@/features/notifications/policies';
import { toggleWeekday } from '@/features/notifications/schedule-entries';
import { TIP_WINDOW } from '@/features/notifications/tips';
import { StartTimeField } from '@/features/training/components/StartTimeField';
import { WeekdayChips } from '@/features/training/components/WeekdayChips';
import { formatClockTime, fromHourMinute, toHourMinute } from '@/features/training/schedule';
import { useT } from '@/i18n';
import { useClockFormat } from '@/lib/useClockFormat';
import { useTheme } from '@/theme/theme-context';
import { settings } from '@/lib/storage';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';

/** Which inline time picker is open — only one at a time, `null` for none. */
type OpenPicker = number | null;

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

const EventCard = ({ event }: { event: NotificationEvent }) => {
  const t = useT();
  const clock = useClockFormat();
  const [cfg, setCfg] = useState<EventConfig>(() => getEventConfig(event));
  const [openPicker, setOpenPicker] = useState<OpenPicker>(null);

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
              open={openPicker === 0}
              onToggle={() => setOpenPicker(openPicker === 0 ? null : 0)}
              onChange={(startMinute) => update(toHourMinute(startMinute))}
            />
          </>
        );
    }
  };

  return (
    <Card>
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-4">
          <Text className="text-base font-sans-semibold text-ink-50">{t(event.titleKey)}</Text>
          <Text className="mt-0.5 text-xs leading-5 text-ink-400">{t(event.descKey)}</Text>
        </View>
        <Switch value={cfg.enabled} onValueChange={(enabled) => update({ enabled })} />
      </View>

      {cfg.enabled ? <View className="mt-4 border-t border-ink-800 pt-4">{detail()}</View> : null}
    </Card>
  );
};

/**
 * Notification settings, sectioned by what the notification IS: your training
 * (schedule-driven), knowledge (the rotating tips), plain reminders. The
 * catalogue itself is feature-owned — the user tunes events, never adds them.
 * The master switch kills everything at once.
 */
const Notifications = () => {
  const t = useT();
  const { muted } = useTheme();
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
      <Card>
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-base font-sans-semibold text-ink-50">
              {t('profile.notificationsLabel')}
            </Text>
            <Text className="mt-0.5 text-xs leading-5 text-ink-400">
              {t('profile.notificationsHint')}
            </Text>
          </View>
          <Switch value={masterOn} onValueChange={onMasterToggle} />
        </View>
      </Card>

      {/* Not a notification, so the master switch leaves it be. */}
      <TrainingCalendarCard />

      {masterOn ? (
        <>
          {EVENT_GROUPS.map(({ group, labelKey }) => {
            const events = NOTIFICATION_EVENTS.filter((e) => e.group === group);
            if (!events.length) return null;
            return (
              <View key={group}>
                <SectionLabel label={t(labelKey)} />
                <View className="gap-3">
                  {events.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </View>
              </View>
            );
          })}

          <Card className="mt-7 flex-row items-center gap-3" surface="sunken">
            <BellIcon color={muted} size={18} />
            <View className="flex-1">
              <Text className="text-sm font-sans-semibold text-ink-200">
                {t('notifEvent.soonTitle')}
              </Text>
              <Text className="mt-0.5 text-xs leading-5 text-ink-400">
                {t('notifEvent.soonBody')}
              </Text>
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
};

export default Notifications;
