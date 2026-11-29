import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card, useToast } from '@/components/ui';
import { useT } from '@/i18n';
import { captureError } from '@/lib/telemetry';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { writeExportFile } from './export';
import { pickFileText, useShareExport } from './file-transfer';
import { importJsonText, type JsonImportOutcome } from './import';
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
  const toast = useToast();
  const blocking = useBlockingTask<'exporting' | 'importing'>();
  const shareExport = useShareExport();

  const onExport = () =>
    blocking.start(
      'exporting',
      shareExport(() => writeExportFile(userId, 'training'), 'json', t('trainingData.export')),
    );

  const runImport = (text: string) => {
    let outcome: JsonImportOutcome;
    try {
      outcome = importJsonText(userId, text, TRAINING_TABLES);
    } catch (e) {
      captureError(e);
      toast.error(t('plan.importErrFailed'));
      return;
    }
    if (outcome.ok) toast.success(t('plan.importSuccess', { n: outcome.rows }));
    else if (outcome.reason === 'empty') toast.info(t('trainingData.importEmpty'));
    else {
      toast.error(
        t(outcome.reason === 'version' ? 'plan.importErrVersion' : 'plan.importErrInvalid'),
      );
    }
  };

  const onImport = async () => {
    let text: string | null;
    try {
      text = await pickFileText('application/json');
    } catch (e) {
      // A cancelled picker returns null; a file the device could not read is a surprise.
      captureError(e);
      toast.error(t('plan.importErrInvalid'));
      return;
    }
    if (text !== null) blocking.start('importing', () => runImport(text));
  };

  return (
    <Card>
      <Text className="text-sm leading-6 text-ink-300">{t('trainingData.body')}</Text>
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
