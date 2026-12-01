import type { Equipment, LoadDetail } from '@/db/schema';
import type { TFunction } from '@/i18n';
import type { NumberStyle } from '@/lib/number-format';
import { parseDecimal } from '@/lib/numbers';
import type { Units } from '@/lib/storage';

import { kgToUnit, machineLoadKind, sidePlatesText, type RowInputMode } from './load';

/**
 * What the live row says under its fields about the number in them. The
 * weight field is the total (or ONE dumbbell), as the weight column is in
 * every logging app; this is what makes it up, in words (owner's report,
 * 2026-12-01: "BASE 0 KG ⌄ · 180 kg per side · 2×(20 + 2.5)" read as nothing).
 */
export type LoadSummary = {
  /**
   * What the number is loaded on — "Bar · 20 kg", "Sled", "Pin stack", "Each
   * dumbbell", "Added weight" — the row's labelled control where it can be
   * changed (`action`), a plain label where it cannot.
   */
  kit: string | null;
  /** A tap on the kit: the load sheet (a bar, a cable's stack) or the machine's kind chooser. */
  action: 'sheet' | 'kind' | null;
  /** What that tap does, for a screen reader. */
  hint: string | null;
  /**
   * The line under it: one side's plates as they go on ("Each side" · "20 × 2
   * + 2.5 kg"), or that the number is one side's ("22.5 kg per side").
   */
  detail: { label: string | null; value: string } | null;
};

/**
 * What a plain number stands for where it is not a total — the load added to
 * body weight, a band's rating — or null where it is one. The row's kit, the
 * sheet's title and its readout say the same words.
 */
export const plainNumberTitle = (equipment: Equipment | null, t: TFunction): string | null =>
  equipment === 'bodyweight'
    ? t('load.addedTitle')
    : equipment === 'band'
      ? t('load.bandTitle')
      : null;

/**
 * The summary for the row's draft. Plates read off the draft's own picture
 * (the one the number was built with, its base included), never off
 * arithmetic on the field: a number no plates make says so rather than
 * inventing a split. "Per side" is said only where the number IS one side's —
 * not a pair of dumbbells, which load the working leg together, nor a bar,
 * whose sides are its sleeves.
 */
export const loadSummary = ({
  mode,
  equipment,
  setting,
  draft,
  hands,
  unilateral,
  unit,
  style,
  t,
}: {
  mode: RowInputMode;
  equipment: Equipment | null;
  /** The exercise's saved load config: which kind of machine, a stack. */
  setting: LoadDetail | null | undefined;
  draft: { weight: string; load?: LoadDetail | null };
  /** How many dumbbells a set moves (`exerciseHands`). */
  hands: 1 | 2;
  unilateral: boolean;
  unit: Units;
  style: NumberStyle;
  t: TFunction;
}): LoadSummary => {
  const weight = parseDecimal(draft.weight);
  const perSide =
    unilateral && weight != null
      ? { label: null, value: t('load.perSideCaption', { value: weight, unit }) }
      : null;

  if (mode.mode === 'perSide') {
    const picture = draft.load?.kind === 'barbell' ? draft.load : null;
    const base = kgToUnit(picture ? picture.barKg : mode.baseKg, unit);
    const onePost = mode.sides === 1;
    const machine = equipment === 'machine';
    const kit = machine
      ? base > 0
        ? t(onePost ? 'load.kitPostWeight' : 'load.kitSledWeight', { weight: base, unit })
        : t(onePost ? 'load.kitPost' : 'load.kitSled')
      : base > 0
        ? t('load.kitBar', { weight: base, unit })
        : t('training.barNone');
    const plates = picture ? sidePlatesText(picture.platesKg, unit, style) : '';
    const label = t(onePost ? 'loadView.onePost' : 'loadView.perSide');
    const detail =
      weight == null
        ? null
        : !picture
          ? { label: null, value: t('load.exactNoPlates') }
          : { label, value: plates ? `${plates} ${unit}` : t('load.noPlates') };
    // A machine's tag re-asks how it is loaded; a bar's opens the sheet, where the bar is.
    return machine
      ? { kit, action: 'kind', hint: t('training.loadKindHint'), detail }
      : { kit, action: 'sheet', hint: t('load.kitBarHint'), detail };
  }

  if (mode.mode === 'perHand') {
    // A kettlebell is one bell, typed: nothing to name beyond its number.
    if (equipment === 'kettlebell') return { kit: null, action: null, hint: null, detail: perSide };
    return {
      kit: t(hands === 2 ? 'load.eachDumbbell' : 'load.perHand'),
      action: null,
      hint: null,
      detail: hands === 1 ? perSide : null,
    };
  }

  const kind = equipment === 'machine' ? machineLoadKind(setting) : null;
  if (kind === 'stack')
    return {
      kit: t('load.machineStack'),
      action: 'kind',
      hint: t('training.loadKindHint'),
      detail: perSide,
    };
  if (equipment === 'cable')
    return {
      kit: t('load.machineStack'),
      action: 'sheet',
      hint: t('training.pickLoadHint'),
      detail: perSide,
    };
  // A number of its own, not a total: what is added to body weight, a band's rating.
  return { kit: plainNumberTitle(equipment, t), action: null, hint: null, detail: perSide };
};
