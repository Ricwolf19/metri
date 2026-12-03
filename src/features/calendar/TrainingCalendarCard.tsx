import { useState } from 'react';
import { Text } from 'react-native';

import { SectionLabel, SwitchRow } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useT } from '@/i18n';
import { settings } from '@/lib/storage';

import { removeTrainingCalendar, requestCalendarAccess, syncTrainingCalendar } from './sync';

/**
 * The opt-in for the phone-calendar mirror, on the notifications screen (it is
 * not a notification, so the master switch leaves it be). On asks for calendar access first; a refusal
 * leaves it off and says where access is granted (no toast: nothing was saved).
 * Off deletes metri's calendar and everything it wrote.
 */
export const TrainingCalendarCard = () => {
  const t = useT();
  const { user } = useAuth();
  const [on, setOn] = useState(() => settings.getCalendarSync());
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggle = async (next: boolean) => {
    if (busy || !user) return;
    setBusy(true);
    try {
      if (!next) {
        setOn(false);
        await removeTrainingCalendar();
        return;
      }
      const ok = await requestCalendarAccess();
      setDenied(!ok);
      if (!ok) return;
      settings.setCalendarSync(true);
      setOn(true);
      await syncTrainingCalendar(user.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* One switch, its heading's lone companion: it sits on the page, no card. */}
      <SectionLabel label={t('calendar.sectionTitle')} hint={t('calendar.sectionHint')} />
      <SwitchRow
        title={t('calendar.title')}
        body={t('calendar.body')}
        value={on}
        onValueChange={(v) => void toggle(v)}
        disabled={busy}
      />
      {denied ? (
        <Text className="mt-3 text-xs leading-5 text-amber-500">{t('calendar.denied')}</Text>
      ) : null}
    </>
  );
};
