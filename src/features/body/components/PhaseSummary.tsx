import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { PRESS_RIPPLE } from '@/theme/tokens';

const RIPPLE = { color: PRESS_RIPPLE };

export type SummaryRow = {
  /** The step it was chosen in, from 0: a tap goes back there. */
  step: number;
  label: string;
  value: string;
};

/**
 * What was chosen in the steps before this one, a line each, so a later step is never read
 * without the choices it follows from. Every line opens its step again ("Change").
 */
export const PhaseSummary = ({
  rows,
  onJump,
  className,
}: {
  rows: readonly SummaryRow[];
  onJump: (step: number) => void;
  className?: string;
}) => {
  const t = useT();
  if (rows.length === 0) return null;
  return (
    // One card in rows, padded as every list card is (its own side padding, `py-1`).
    <Card className={['py-1', className ?? ''].join(' ')}>
      {rows.map((row, i) => (
        <Pressable
          key={`${row.step}-${row.label}`}
          onPress={() => onJump(row.step)}
          android_ripple={RIPPLE}
          accessibilityRole="button"
          accessibilityLabel={t('goal.summaryRow', { label: row.label, value: row.value })}
          accessibilityHint={t('goal.change')}
          className={[
            'min-h-11 flex-row items-center gap-3 py-2.5',
            i > 0 ? 'border-t border-ink-700' : '',
          ].join(' ')}
        >
          <View className="min-w-0 flex-1">
            <Text className="text-xs text-ink-300">{row.label}</Text>
            <Text className="mt-0.5 text-sm font-sans-semibold leading-5 text-ink-50">
              {row.value}
            </Text>
          </View>
          <Text
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="shrink-0 text-xs font-sans-medium text-accent underline"
          >
            {t('goal.change')}
          </Text>
        </Pressable>
      ))}
    </Card>
  );
};
