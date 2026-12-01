import { Text, View } from 'react-native';

import { CONTROL_FONT_SCALE, LEAD_TEXT, SECTION_TITLE } from './typography';

type Props = {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  /** Trailing control on the label's own line (e.g. a screen's Customize link). */
  right?: React.ReactNode;
  /** Replaces the space above (`mt-9` by default); the space below stays. */
  className?: string;
};

/**
 * A section's heading: the title in `SECTION_TITLE` (20 dp bold, ink-50) with
 * room above it, so a section reads as one rather than as another line of the
 * card before it (owner's call, 2026-12-01: the 10.5 dp mono label was too small
 * to read or to tell sections apart). The optional hint always stacks BELOW the
 * label, in the lead's muted 12.25 dp — never beside it, so long ES copy cannot
 * push it off-screen. The title wraps rather than clips; like the page title it
 * is capped against the OS font size, while the hint is body copy and never is.
 */
export const SectionLabel = ({ label, hint, icon, right, className }: Props) => (
  <View className={['mb-3', className ?? 'mt-9'].join(' ')}>
    <View className="flex-row items-center gap-2">
      {icon}
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        accessibilityRole="header"
        className={`min-w-0 shrink ${SECTION_TITLE}`}
      >
        {label}
      </Text>
      {right ? <View className="ml-auto shrink-0">{right}</View> : null}
    </View>
    {hint ? <Text className={`mt-1 ${LEAD_TEXT}`}>{hint}</Text> : null}
  </View>
);
