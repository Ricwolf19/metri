import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card, ClampedText } from '@/components/ui';
import { exportFileName, writeExportFile } from '@/features/plan/export';
import { useT } from '@/i18n';
import { useShareExport, writeCacheFile } from '@/lib/file-transfer';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { diaryCsv, foodCsvTemplate } from '../food-csv';
import { diaryRows, waterRows } from '../food-data.repo';
import { useFoodImport } from '../useFoodImport';

const TEMPLATE_FILE = 'metri-food-template.csv';

/**
 * The Nutrition tab's own data, near its end: a food history in from a CSV or JSON
 * file (a spreadsheet, another app, an assistant, a metri export — only its food and
 * water are read), the diary and its water out as either, and the CSV template to fill. What a file holds is
 * shown before anything is written — the new entries, their days, what is already
 * logged, the lifter's own foods, the rows that cannot be read — then written behind
 * the overlay (`useFoodImport`); this card lays out the actions and hosts the overlay:
 * bring a history in, take the diary out, and the CSV's columns for a file filled by hand.
 */
export const FoodDataCard = ({ userId }: { userId: string }) => {
  const t = useT();
  const blocking = useBlockingTask<'exporting' | 'importing'>();
  const shareExport = useShareExport();
  const onImport = useFoodImport(userId, (work) => blocking.start('importing', work));

  const exportCsv = () =>
    blocking.start(
      'exporting',
      shareExport(
        () =>
          writeCacheFile(
            exportFileName('food', 'csv'),
            diaryCsv(diaryRows(userId), waterRows(userId)),
          ),
        'csv',
        t('foodData.exportCsv'),
      ),
    );

  const exportJson = () =>
    blocking.start(
      'exporting',
      shareExport(() => writeExportFile(userId, 'food'), 'json', t('foodData.exportJson')),
    );

  const shareTemplate = () =>
    blocking.start(
      'exporting',
      shareExport(
        () => writeCacheFile(TEMPLATE_FILE, foodCsvTemplate()),
        'csv',
        t('foodData.template'),
      ),
    );

  return (
    <Card>
      {/* Two jobs, each titled, its line of why and its buttons under it (owner's call,
          2026-12-02: one paragraph over five buttons did not say what the card is for). */}
      <Text className="text-base font-sans-semibold text-ink-50">{t('foodData.inTitle')}</Text>
      <Text className="mt-1 text-sm leading-6 text-ink-400">{t('foodData.body')}</Text>
      <View className="mt-3 gap-2">
        <Button label={t('foodData.import')} variant="secondary" onPress={() => void onImport()} />
        <Button label={t('foodData.template')} variant="ghost" onPress={shareTemplate} />
      </View>

      <View className="my-5 h-px bg-ink-700" />

      <Text className="text-base font-sans-semibold text-ink-50">{t('foodData.outTitle')}</Text>
      <Text className="mt-1 text-sm leading-6 text-ink-400">{t('foodData.outBody')}</Text>
      <View className="mt-3 flex-row gap-2">
        <View className="flex-1">
          <Button label={t('foodData.exportCsv')} variant="secondary" onPress={exportCsv} />
        </View>
        <View className="flex-1">
          <Button label={t('foodData.exportJson')} variant="secondary" onPress={exportJson} />
        </View>
      </View>

      <View className="my-5 h-px bg-ink-700" />

      {/* The CSV's shape, for whoever fills one by hand: two lines, the rest a tap away. */}
      <Text className="text-sm font-sans-semibold text-ink-200">{t('foodData.columnsTitle')}</Text>
      <ClampedText lines={2} className="mt-1 text-xs leading-5 text-ink-400">
        {t('foodData.columns')}
      </ClampedText>
      <BlockingOverlay
        visible={blocking.busy !== null}
        label={blocking.busy === 'exporting' ? t('plan.exporting') : t('plan.importing')}
        onShow={blocking.onShow}
      />
    </Card>
  );
};
