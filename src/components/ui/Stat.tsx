import { Text, View, type ViewProps } from 'react-native';

import { CONTROL_FONT_SCALE, LABEL_TEXT, VALUE_TEXT } from './typography';

/**
 * A single headline number with its label above and an optional unit beside it
 * — the building block of the stat rows. Flexes to share a `<StatRow>` with
 * its siblings, two or three to a row.
 *
 * Three to a row leaves ~90dp per column, and an uppercase mono label with wide
 * tracking is the widest text the app renders: Spanish labels wrapped to three
 * lines and knocked the values off a shared baseline. The label shrinks to fit
 * instead of wrapping, the value shrinks before it would clip (a number cut to
 * "1,23…" reads as a different number), and the unit never pushes it out.
 */
export const Stat = ({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  /** A short line under the value ("18% of your target"); body copy, so it wraps. */
  note?: string;
}) => (
  <View className="min-w-0 flex-1">
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className={LABEL_TEXT}
    >
      {label}
    </Text>
    <View className="mt-1 min-w-0 flex-row items-baseline">
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className={`shrink text-2xl ${VALUE_TEXT}`}
      >
        {value}
      </Text>
      {unit ? (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="ml-1 shrink-0 text-sm text-ink-400"
        >
          {unit}
        </Text>
      ) : null}
    </View>
    {note ? <Text className="mt-0.5 text-sm text-ink-300">{note}</Text> : null}
  </View>
);

/**
 * Two or three `<Stat>` side by side, a gap between the columns: every stat row
 * draws through it (owner's report, 2026-12-03: on Health Connect, and in
 * Spanish at a large font scale, the labels and values of neighbours ran into
 * one line where a row was a bare `flex-row`). Four never share one: two rows.
 */
export const StatRow = ({ className, ...rest }: ViewProps) => (
  <View className={`flex-row gap-3 ${className ?? ''}`} {...rest} />
);
