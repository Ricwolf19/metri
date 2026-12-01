import { useEffect, useRef } from 'react';
import { View, type TextInput } from 'react-native';

import { Input, UnitSuffix } from '@/components/ui';
import { useT, type TranslationKey } from '@/i18n';
import type { Units } from '@/lib/storage';

import type { PickedMode } from '../../load-sheet';

/**
 * What the number stands for and what Apply makes of it: beside the picks
 * (plates, a stack, rack dumbbells) a typed weight for this set only; in a
 * typed mode the number itself — added to body weight, a band's rating, a
 * plain total, a kettlebell.
 */
export type ExactCopy = PickedMode | 'plain' | 'added' | 'band' | 'typedPick';

const COPY: Record<ExactCopy, { label: TranslationKey; hint: TranslationKey }> = {
  dumbbell: { label: 'load.exactPerDumbbell', hint: 'load.exactDumbbellHint' },
  machine: { label: 'load.exactWeight', hint: 'load.exactStackHint' },
  barbell: { label: 'load.exactWeight', hint: 'load.exactPlatesHint' },
  plain: { label: 'load.exactWeight', hint: 'load.exactPlainHint' },
  added: { label: 'load.exactWeight', hint: 'load.exactAddedHint' },
  band: { label: 'load.exactWeight', hint: 'training.weightOptionalBand' },
  typedPick: { label: 'load.exactWeight', hint: 'load.exactTypedPickHint' },
};

/**
 * Inside a Modal `autoFocus` fires before Android has shown the window, and
 * no keyboard comes up; a focus a beat after the sheet opens raises it (the
 * spotlight's search does the same).
 */
const FOCUS_AFTER_OPEN_MS = 250;

/**
 * "Exact weight": a number typed straight in. Beside the picks it is for a
 * load the plates, the pins or the rack cannot name — for this set only, a
 * dumbbell typed here never joins the rack ("Add a dumbbell" does, and the
 * hint says so) — and never focused on open: picking stays the fast path. In
 * a typed mode it IS the number, the sheet's first field, focused on open
 * with its text selected so typing replaces it, and the keyboard's "done"
 * applies (`onSubmit`). Label and hint, no placeholder. Presentational — the
 * sheet owns the value, its cap and what a pick clears.
 */
export const ExactWeightField = ({
  copy,
  unit,
  value,
  onChange,
  focusOnOpen = false,
  onSubmit,
}: {
  copy: ExactCopy;
  unit: Units;
  value: string;
  onChange: (text: string) => void;
  /** A typed mode's field: the keyboard comes up as the sheet opens. */
  focusOnOpen?: boolean;
  /** The keyboard's "done": a typed mode applies from it. */
  onSubmit?: () => void;
}) => {
  const t = useT();
  const ref = useRef<TextInput>(null);
  useEffect(() => {
    if (!focusOnOpen) return;
    const timer = setTimeout(() => ref.current?.focus(), FOCUS_AFTER_OPEN_MS);
    return () => clearTimeout(timer);
  }, [focusOnOpen]);
  return (
    <View className="mt-4">
      <Input
        ref={ref}
        label={t(COPY[copy].label)}
        hint={t(COPY[copy].hint)}
        rightSlot={<UnitSuffix label={unit} />}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        returnKeyType="done"
        selectTextOnFocus={focusOnOpen}
        onSubmitEditing={onSubmit}
        maxLength={6}
      />
    </View>
  );
};
