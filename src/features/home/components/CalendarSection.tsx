import { useState } from 'react';

import { ChevronDownIcon, ChevronUpIcon } from '@/components/icons';
import { SectionLabel } from '@/components/ui';
import { ManualButton } from '@/features/manuals/ManualButton';
import { TrainingCalendar } from '@/features/training/components/TrainingCalendar';
import { WeekStrip } from '@/features/training/components/WeekStrip';
import { TRAINING_MANUALS } from '@/features/training/manuals';
import { useT } from '@/i18n';

import { SectionAction } from './SectionAction';

/**
 * The calendar: the week strip, which opens into the month (`TrainingCalendar`)
 * from the control on the section's own title line, and back. Either way a day
 * opens its detail sheet, as it does everywhere a day is drawn. `today` is
 * Home's clock (`useHomeClock`), so the marked day moves on with the page's.
 */
export const CalendarSection = ({ today }: { today: string }) => {
  const t = useT();
  const [month, setMonth] = useState(false);

  return (
    <>
      <SectionLabel
        label={t('home.calendar')}
        info={<ManualButton manual={TRAINING_MANUALS.calendar} />}
        right={
          <SectionAction
            label={t(month ? 'home.showWeeks' : 'home.showMonth')}
            Icon={month ? ChevronUpIcon : ChevronDownIcon}
            expanded={month}
            onPress={() => setMonth((open) => !open)}
          />
        }
      />
      {month ? <TrainingCalendar today={today} /> : <WeekStrip today={today} />}
    </>
  );
};
