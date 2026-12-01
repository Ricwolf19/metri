import { SectionLabel } from '@/components/ui';
import { TrainingCalendar } from '@/features/training/components/TrainingCalendar';
import { useT } from '@/i18n';

/** The month grid of trained / rest / missed days. */
export const ConsistencySection = () => {
  const t = useT();
  return (
    <>
      <SectionLabel label={t('adherence.section')} className="mt-0" />
      <TrainingCalendar />
    </>
  );
};
