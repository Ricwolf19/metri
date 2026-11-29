import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card, useToast } from '@/components/ui';
import { useT } from '@/i18n';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { writeExportFile } from './export';
import { useShareExport } from './file-transfer';
import { useJsonImport } from './useJsonImport';
import { IMPORT_TABLES } from './validate-import';

/**
 * The full backup: the lifter's data in and out of the device as ONE .json file,
 * every table — the Train and Nutrition tabs each move their own share. Export
 * builds it behind the blocking overlay and hands it to the OS share sheet;
 * import picks a file and restores it behind the same overlay. No pasted text: a
 * real export is far too big for a text field. Validation, id remap and the
 * transaction live in the plain modules.
 */
export const DataCard = ({ userId }: { userId: string }) => {
  const t = useT();
  const toast = useToast();
  const blocking = useBlockingTask<'exporting' | 'importing'>();
  const shareExport = useShareExport();
  const onImport = useJsonImport(userId, IMPORT_TABLES, (work) =>
    blocking.start('importing', work),
  );

  const onExport = () => {
    if (!userId) return;
    blocking.start(
      'exporting',
      shareExport(
        () => writeExportFile(userId),
        'json',
        t('premium.exportCta'),
        () => toast.success(t('premium.exportedToast')),
      ),
    );
  };

  return (
    <Card>
      <Text className="text-sm leading-6 text-ink-300">{t('plan.dataBody')}</Text>
      <View className="mt-4 gap-2">
        <Button label={t('premium.exportCta')} variant="brand" onPress={onExport} />
        <Button label={t('plan.importPick')} variant="secondary" onPress={() => void onImport()} />
      </View>
      <Text className="mt-3 text-xs leading-5 text-ink-500">{t('plan.dataModules')}</Text>
      <BlockingOverlay
        visible={blocking.busy !== null}
        label={blocking.busy === 'exporting' ? t('plan.exporting') : t('plan.importing')}
        onShow={blocking.onShow}
      />
    </Card>
  );
};
