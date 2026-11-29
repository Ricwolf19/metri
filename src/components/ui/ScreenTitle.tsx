import { Text, View } from 'react-native';

type Props = {
  title: string;
  subtitle?: string;
};

/**
 * A large title in the CONTENT, for a form that introduces itself (the account
 * screens: the heading under the brand mark, the note on what an account
 * keeps). Full width by design, so long titles and subtitles wrap instead of
 * truncating. A nested screen's title lives in its `TopBar`, a tab's in its
 * `TabHeader` — never this under a bar that already names the page.
 */
export const ScreenTitle = ({ title, subtitle }: Props) => (
  <View className="mb-5">
    <Text accessibilityRole="header" className="text-[28px] font-sans-bold leading-9 text-ink-50">
      {title}
    </Text>
    {subtitle ? <Text className="mt-1.5 text-sm leading-5 text-ink-400">{subtitle}</Text> : null}
  </View>
);
