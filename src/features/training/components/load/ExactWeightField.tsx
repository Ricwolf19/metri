import { View } from 'react-native';

import { Input, UnitSuffix } from '@/components/ui';
import { useT, type TranslationKey } from '@/i18n';
import type { Units } from '@/lib/storage';

/** What the number stands for, per mode, and what Apply makes of it. */
const COPY: Record<
  'barbell' | 'machine' | 'dumbbell',
  { label: TranslationKey; hint: TranslationKey }
> = {
  dumbbell: { label: 'load.exactPerDumbbell', hint: 'load.exactDumbbellHint' },
  machine: { label: 'load.exactWeight', hint: 'load.exactStackHint' },
  barbell: { label: 'load.exactWeight', hint: 'load.exactPlatesHint' },
};

/**
 * "Exact weight", above the weight sheet's picks: a number typed straight in
 * for a load the plates, the pins or the rack cannot name. It stands for this
 * set only — a dumbbell typed here is never added to the rack, which is what
 * "Add a dumbbell" is for, and the hint says so. Never focused on open:
 * picking stays the fast path. Label and hint, no placeholder. Presentational
 * — the sheet owns the value, its cap and what a pick clears.
 */
export const ExactWeightField = ({
  mode,
  unit,
  value,
  onChange,
}: {
  mode: 'barbell' | 'machine' | 'dumbbell';
  unit: Units;
  value: string;
  onChange: (text: string) => void;
}) => {
  const t = useT();
  return (
    <View className="mt-4">
      <Input
        label={t(COPY[mode].label)}
        hint={t(COPY[mode].hint)}
        rightSlot={<UnitSuffix label={unit} />}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        returnKeyType="done"
        maxLength={6}
      />
    </View>
  );
};
