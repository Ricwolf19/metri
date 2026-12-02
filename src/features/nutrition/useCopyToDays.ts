import { useToast } from '@/components/ui';
import { useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';

import { copyEntries, type CopySource } from './food-copy.repo';

/**
 * Copy entries to the days picked and say where they went. The copies land on other days, out of
 * sight of the one on screen, so this is a toast (root "Editors": an outcome that lands out of
 * sight), never a spoken confirmation alone.
 */
export const useCopyToDays = (userId: string) => {
  const t = useT();
  const toast = useToast();
  const { dateKey } = useDateFormat();
  return (entries: readonly CopySource[], days: readonly string[]) => {
    if (!copyEntries(userId, entries, days)) return;
    toast.success(
      days.length === 1
        ? t('foodCopy.done', { date: dateKey(days[0]) })
        : t('foodCopy.doneDays', { n: days.length }),
    );
  };
};
