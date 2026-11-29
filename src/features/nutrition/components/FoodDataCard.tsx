import { Text, View } from 'react-native';

import { BlockingOverlay, Button, Card, useDialog, useToast } from '@/components/ui';
import { exportFileName, writeCacheFile, writeExportFile } from '@/features/plan/export';
import { pickFileText, useShareExport } from '@/features/plan/file-transfer';
import { localDateKey } from '@/features/training/dates';
import { useT, type TranslationKey } from '@/i18n';
import { captureError } from '@/lib/telemetry';
import { useBlockingTask } from '@/lib/useBlockingTask';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { diaryCsv, foodCsvTemplate } from '../food-csv';
import { diaryRows, importFoodFile, previewFoodImport } from '../food-data.repo';
import {
  dateSpan,
  readFoodFile,
  rowSpans,
  type FoodFile,
  type FoodImportPlan,
  type FoodRead,
} from '../food-import';

/** What the picker offers: CSV under every type a phone files it as, and JSON. */
const FILE_TYPES = ['text/*', 'application/json', 'application/csv', 'application/vnd.ms-excel'];

const TEMPLATE_FILE = 'metri-food-template.csv';

const READ_ERROR: Record<Extract<FoodRead, { ok: false }>['reason'], TranslationKey> = {
  unreadable: 'foodData.errUnreadable',
  columns: 'foodData.errColumns',
  version: 'plan.importErrVersion',
};

/**
 * The Nutrition tab's own data, near its end: a food history in from a CSV or JSON
 * file (a spreadsheet, another app, an assistant, a metri export — only its food is
 * read), the diary out as either, and the CSV template to fill. What a file holds is
 * shown before anything is written — the new entries, their days, what is already
 * logged, the rows that cannot be read — then written behind the overlay. Reading and
 * planning live in `food-import.ts`, the writes in `food-data.repo.ts`; this card asks
 * and reports.
 */
export const FoodDataCard = ({ userId }: { userId: string }) => {
  const t = useT();
  const toast = useToast();
  const dialog = useDialog();
  const { dateKey } = useDateFormat();
  const { style } = useNumberFormat();
  const blocking = useBlockingTask<'exporting' | 'importing'>();
  const shareExport = useShareExport();

  const exportCsv = () =>
    blocking.start(
      'exporting',
      shareExport(
        () => writeCacheFile(exportFileName('food', 'csv'), diaryCsv(diaryRows(userId))),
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

  const write = (file: FoodFile) =>
    blocking.start('importing', () => {
      let result: ReturnType<typeof importFoodFile>;
      try {
        result = importFoodFile(userId, file);
      } catch (e) {
        captureError(e);
        toast.error(t('plan.importErrFailed'));
        return;
      }
      // New foods land in "My foods", a list the diary does not show: say so too.
      toast.success(t(result.foods ? 'foodData.importedFoods' : 'foodData.imported', result));
    });

  /** The confirm's lines: what lands and when, what is skipped, what cannot be read and why. */
  const summary = (plan: FoodImportPlan, file: FoodFile): string => {
    const lines: string[] = [];
    if (plan.entries.length) lines.push(t('foodData.confirmNew', { n: plan.entries.length }));
    const span = dateSpan(plan.entries);
    if (span) {
      lines.push(
        span.from === span.to
          ? t('foodData.confirmDay', { date: dateKey(span.from) })
          : t('foodData.confirmRange', { from: dateKey(span.from), to: dateKey(span.to) }),
      );
    }
    if (plan.skipped) lines.push(t('foodData.confirmSkipped', { n: plan.skipped }));
    if (plan.foods.length) lines.push(t('foodData.confirmFoods', { n: plan.foods.length }));
    if (file.invalidRows.length) {
      const { text, more } = rowSpans(file.invalidRows, style);
      const rows = more ? t('foodData.moreRows', { rows: text, n: more }) : text;
      lines.push(t('foodData.confirmBad', { rows }), '', t('foodData.badRowsHint'));
    }
    return lines.join('\n');
  };

  const review = (file: FoodFile) => {
    const plan = previewFoodImport(userId, file);
    // A new food of the lifter's own is news on its own: a file that brings only foods
    // (its entries all logged already, or none at all) still has something to write.
    if (plan.entries.length || plan.foods.length) {
      dialog.confirm({
        title: t('foodData.confirmTitle'),
        message: summary(plan, file),
        confirmLabel: t('foodData.confirmImport'),
        onConfirm: () => write(file),
      });
      return;
    }
    // Nothing would land: say why, with nothing to confirm.
    const read = file.entries.length || file.foods.length;
    dialog.show({
      title: t(read ? 'foodData.nothingNewTitle' : 'foodData.nothingReadTitle'),
      message: summary(plan, file),
      actions: [{ label: t('common.close'), style: 'cancel' }],
    });
  };

  const onImport = async () => {
    let text: string | null;
    try {
      text = await pickFileText(FILE_TYPES);
    } catch (e) {
      // A cancelled picker returns null; a file the device could not read is a surprise.
      captureError(e);
      toast.error(t('foodData.errUnreadable'));
      return;
    }
    if (text === null) return;
    const read = readFoodFile(text, localDateKey());
    if (!read.ok) toast.error(t(READ_ERROR[read.reason]));
    else if (
      !read.file.entries.length &&
      !read.file.invalidRows.length &&
      !read.file.foods.length
    ) {
      toast.info(t('foodData.errEmpty'));
    } else review(read.file);
  };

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
