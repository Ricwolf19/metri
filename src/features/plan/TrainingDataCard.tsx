import { View } from 'react-native';

import { BlockingOverlay, Button, Card, ClampedText } from '@/components/ui';
import { BODY_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useShareExport } from '@/lib/file-transfer';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { writeExportFile } from './export';
import { useJsonImport } from './useJsonImport';
import { TRAINING_TABLES } from './validate-import';

/**
 * The Train tab's own data, near its end: the training share of the lifter's data
 * out as one .json file, and the training share of ANY metri file in — one of
 * these, a full backup, an AI-written one. Only TRAINING_TABLES are read or
 * written, so a full backup picked here never touches body or food. The import is
 * the full backup's: additive, fresh ids, a repeated file duplicates.
 */
export const TrainingDataCard = ({ userId }: { userId: string }) => {
  const t = useT();
  const blocking = useBlockingTask<'exporting' | 'importing'>();
  const shareExport = useShareExport();
  const onImport = useJsonImport(
    userId,
    TRAINING_TABLES,
    (work) => blocking.start('importing', work),
    'trainingData.importEmpty',
  );

  const onExport = () =>
    blocking.start(
      'exporting',
      shareExport(() => writeExportFile(userId, 'training'), 'json', t('trainingData.export')),
    );

  return (
    <Card>
      {/* Two lines, the rest a tap away: the actions stay in reach. */}
      <ClampedText lines={2} className={BODY_TEXT}>
        {t('trainingData.body')}
      </ClampedText>
      <View className="mt-4 gap-2">
        <Button label={t('trainingData.export')} variant="secondary" onPress={onExport} />
        <Button label={t('plan.importPick')} variant="secondary" onPress={() => void onImport()} />
      </View>
      <BlockingOverlay
        visible={blocking.busy !== null}
        label={blocking.busy === 'exporting' ? t('plan.exporting') : t('plan.importing')}
        onShow={blocking.onShow}
      />
    </Card>
  );
};
