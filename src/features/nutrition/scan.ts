import type { CustomFood } from '@/db/schema';

import { fromCustom, type Food } from './foods';
import { packagedFood, type PackagedHit, type PackagedRow } from './packaged';

/** What a scanned code opens. */
export type ScanResult =
  /** A food to log: the lifter's own, else the extract's product. */
  | { kind: 'found'; food: Food }
  /** The extract knows the product but not its whole label: a new food starts from it. */
  | { kind: 'partial'; code: string; row: PackagedRow }
  /** Nothing anywhere: a new food starts from the code alone. */
  | { kind: 'missing'; code: string };

/**
 * A scan's answer, in lookup order: the lifter's OWN food carrying the code first (made from that
 * package or corrected from it — their word beats the published one), then the bundled extract's
 * product, then its partial label, then nothing. `codes` are the scan's canonical readings, the
 * likeliest first (`lookupCodes`); the one a new food is made under is that first one.
 */
export const scanResult = (
  codes: readonly string[],
  own: CustomFood | null,
  packaged: PackagedHit | null,
): ScanResult => {
  if (own) return { kind: 'found', food: fromCustom(own) };
  if (packaged?.kind === 'product') return { kind: 'found', food: packagedFood(packaged.product) };
  if (packaged?.kind === 'partial') {
    return { kind: 'partial', code: packaged.row.code, row: packaged.row };
  }
  return { kind: 'missing', code: codes[0] };
};
