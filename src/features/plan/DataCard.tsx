import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card, useToast } from '@/components/ui';
import { useT } from '@/i18n';
import { captureError } from '@/lib/telemetry';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { writeExportFile } from './export';
import { pickFileText, useShareExport } from './file-transfer';
import { importJsonText, type JsonImportOutcome } from './import';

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

  const runImport = (text: string) => {
    let outcome: JsonImportOutcome;
    try {
      outcome = importJsonText(userId, text);
    } catch (e) {
      captureError(e);
      toast.error(t('plan.importErrFailed'));
      return;
    }
    if (outcome.ok || outcome.reason === 'empty') {
      toast.success(t('plan.importSuccess', { n: outcome.ok ? outcome.rows : 0 }));
      return;
    }
    toast.error(
      t(outcome.reason === 'version' ? 'plan.importErrVersion' : 'plan.importErrInvalid'),
    );
  };

  const onImport = async () => {
    if (!userId) return;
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
