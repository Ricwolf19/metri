import { Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';

type Props = {
  title: string;
  /** One line under the title: what the card reads, and over which days. */
  hint?: string;
  children: React.ReactNode;
};

/** One of the week's reports: a card with its title, what it reads under it, then the chart. */
export const ReportCard = ({ title, hint, children }: Props) => (
  <Card>
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className="text-base font-sans-semibold text-ink-50"
    >
      {title}
    </Text>
    {hint ? <Text className="mt-0.5 text-xs leading-5 text-ink-400">{hint}</Text> : null}
    <View className="mt-4">{children}</View>
  </Card>
);
