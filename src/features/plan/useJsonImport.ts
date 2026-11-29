import { useToast } from '@/components/ui';
import { useT, type TranslationKey } from '@/i18n';
import { pickFileText } from '@/lib/file-transfer';
import { captureError } from '@/lib/telemetry';

import { importJsonText, type JsonImportOutcome } from './import';
import type { ImportTable } from './validate-import';

/**
 * A JSON data card's import (the full backup on /plan, the Train tab's own): pick a .json
 * file, restore its `tables` through `run` (the card's blocking overlay) and toast what came of
 * it. `emptyKey` words a valid file with nothing in `tables`; without one that file imports as
 * zero rows. Validation, the id remap and the transaction live in `import.ts`.
 */
export const useJsonImport = (
  userId: string,
  tables: readonly ImportTable[],
  run: (work: () => void) => void,
  emptyKey?: TranslationKey,
) => {
  const t = useT();
  const toast = useToast();

  const restore = (text: string) => {
    let outcome: JsonImportOutcome;
    try {
      outcome = importJsonText(userId, text, tables);
    } catch (e) {
      captureError(e);
      toast.error(t('plan.importErrFailed'));
      return;
    }
    if (outcome.ok) toast.success(t('plan.importSuccess', { n: outcome.rows }));
    else if (outcome.reason !== 'empty') {
      toast.error(
        t(outcome.reason === 'version' ? 'plan.importErrVersion' : 'plan.importErrInvalid'),
      );
    } else if (emptyKey) toast.info(t(emptyKey));
    else toast.success(t('plan.importSuccess', { n: 0 }));
  };

  return async () => {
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
    if (text !== null) run(() => restore(text));
  };
};
