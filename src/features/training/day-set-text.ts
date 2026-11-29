import type { TFunction } from '@/i18n';
import { numberText, type NumberStyle } from '@/lib/number-format';
import type { Units } from '@/lib/storage';

import type { LoggedSet } from './day-events';
import { weightText } from './set-prefill';

/**
 * A logged set as the day sheet's compact chip writes it ("45.25×20 F",
 * "60×8 RIR2"). The weight goes through `weightText`, as on every other
 * screen: rounding it to the half here showed a 45.25 kg set as "45.5" beside
 * a summary saying 45.25.
 */
export const daySetText = (s: LoggedSet, unit: Units, t: TFunction, style: NumberStyle): string => {
  const base = `${weightText(s.weightKg, unit, style)}×${s.reps}`;
  if (s.isFailure) return `${base} ${t('set.failureShort')}`;
  if (s.rir != null) return `${base} ${t('intensity.rir')}${s.rir}`;
  if (s.rpe != null) return `${base} ${t('intensity.rpe')}${numberText(s.rpe, style)}`;
  return base;
};
