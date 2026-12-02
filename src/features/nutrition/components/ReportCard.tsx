import { Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { CARD_TITLE, CONTROL_FONT_SCALE, HINT_TEXT } from '@/components/ui/typography';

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
      className={CARD_TITLE}
    >
      {title}
    </Text>
    {hint ? <Text className={`mt-0.5 ${HINT_TEXT}`}>{hint}</Text> : null}
    <View className="mt-4">{children}</View>
  </Card>
);
