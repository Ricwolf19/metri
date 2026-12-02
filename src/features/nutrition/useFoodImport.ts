import { useDialog, useToast } from '@/components/ui';
import { localDateKey } from '@/features/training/dates';
import { useT, type TranslationKey } from '@/i18n';
import { pickFileText } from '@/lib/file-transfer';
import { captureError } from '@/lib/telemetry';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { importFoodFile, previewFoodImport } from './food-data.repo';
import {
  fileHasContent,
  planWrites,
  readFoodFile,
  type FoodFile,
  type FoodRead,
} from './food-import';
import { foodImportSummary } from './food-import-copy';

/** What the picker offers: CSV under every type a phone files it as, and JSON. */
const FILE_TYPES = ['text/*', 'application/json', 'application/csv', 'application/vnd.ms-excel'];

const READ_ERROR: Record<Extract<FoodRead, { ok: false }>['reason'], TranslationKey> = {
  unreadable: 'foodData.errUnreadable',
  columns: 'foodData.errColumns',
  version: 'plan.importErrVersion',
};

/**
 * The Nutrition tab's food import, as `useJsonImport` is the JSON cards': pick a CSV or JSON
 * file, read it (`food-import.ts`), show what it holds before anything is written
 * (`foodImportSummary`) and, once confirmed, write it through `run` (the card's blocking
 * overlay) and toast what came of it. The writes live in `food-data.repo.ts`.
 */
export const useFoodImport = (userId: string, run: (work: () => void) => void) => {
  const t = useT();
  const toast = useToast();
  const dialog = useDialog();
  const { dateKey } = useDateFormat();
  const { style } = useNumberFormat();

  const write = (file: FoodFile) =>
    run(() => {
      let result: ReturnType<typeof importFoodFile>;
      try {
        result = importFoodFile(userId, file);
      } catch (e) {
        captureError(e);
        toast.error(t('plan.importErrFailed'));
        return;
      }
      // New foods, recipes, saved meals and stars land in the add sheet, a list the diary does
      // not show: say so too. A file of foods and recipes alone has no history to speak of.
      const history =
        result.added || result.skipped || !(result.recipes || result.meals || result.favorites);
      const parts = [
        history ? t(result.foods ? 'foodData.importedFoods' : 'foodData.imported', result) : '',
        result.water ? t('foodData.importedWater', { n: result.water }) : '',
        !history && result.foods ? t('foodsFile.importedFoods', { n: result.foods }) : '',
        result.recipes ? t('foodsFile.importedRecipes', { n: result.recipes }) : '',
        result.meals ? t('foodsFile.importedMeals', { n: result.meals }) : '',
        result.favorites ? t('foodsFile.importedFavorites', { n: result.favorites }) : '',
      ];
      toast.success(parts.filter(Boolean).join(' '));
    });

  const review = (file: FoodFile) => {
    const plan = previewFoodImport(userId, file);
    const message = foodImportSummary(plan, file, { t, dateKey, style });
    // A new food of the lifter's own is news on its own: a file that brings only foods
    // (its entries all logged already, or none at all) still has something to write. So is
    // water (a file of drinks alone imports), a recipe, a saved meal and a star.
    if (planWrites(plan)) {
      dialog.confirm({
        title: t('foodData.confirmTitle'),
        message,
        confirmLabel: t('foodData.confirmImport'),
        onConfirm: () => write(file),
      });
      return;
    }
    // Nothing would land: say why, with nothing to confirm.
    const read = fileHasContent({ ...file, invalidRows: [] });
    dialog.show({
      title: t(read ? 'foodData.nothingNewTitle' : 'foodData.nothingReadTitle'),
      message,
      actions: [{ label: t('common.close'), style: 'cancel' }],
    });
  };

  return async () => {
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
    else if (!fileHasContent(read.file)) toast.info(t('foodData.errEmpty'));
    else review(read.file);
  };
};
