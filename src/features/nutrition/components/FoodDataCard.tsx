import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card } from '@/components/ui';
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
 * the overlay (`useFoodImport`); this card lays out the actions and hosts the overlay.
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
      <Text className="text-sm leading-6 text-ink-300">{t('foodData.body')}</Text>
      <View className="mt-4 gap-2">
        <Button label={t('foodData.import')} variant="secondary" onPress={() => void onImport()} />
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button label={t('foodData.exportCsv')} variant="secondary" onPress={exportCsv} />
          </View>
          <View className="flex-1">
            <Button label={t('foodData.exportJson')} variant="secondary" onPress={exportJson} />
          </View>
        </View>
        <Button label={t('foodData.template')} variant="ghost" onPress={shareTemplate} />
      </View>
      <Text className="mt-3 text-xs leading-5 text-ink-500">{t('foodData.columns')}</Text>
      <BlockingOverlay
        visible={blocking.busy !== null}
        label={blocking.busy === 'exporting' ? t('plan.exporting') : t('plan.importing')}
        onShow={blocking.onShow}
      />
    </Card>
  );
};
