import { Pressable, Text, View } from 'react-native';

import { ChevronDownIcon, ChevronRightIcon, ListIcon } from '@/components/icons';
import { PICKER_STOPS, ScrollArea, Sheet } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

import type { DocHeading } from './doc-sections';

const RIPPLE = { color: PRESS_RIPPLE };

/** The control under a guide's title that opens its sections (the web's "On this page"). */
export const OnThisPageButton = ({ onPress }: { onPress: () => void }) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      android_ripple={RIPPLE}
      accessibilityRole="button"
      className="min-h-11 flex-row items-center gap-3 rounded-field border border-ink-700 bg-ink-850 px-4 py-2.5 active:opacity-80"
    >
      <ListIcon color={muted} size={18} />
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="flex-1 text-base font-sans-medium text-ink-100"
      >
        {t('docs.onThisPage')}
      </Text>
      <ChevronDownIcon color={muted} size={16} />
    </Pressable>
  );
};

/** A guide's `##` sections; a tap closes the sheet and scrolls the guide there. */
export const OnThisPageSheet = ({
  visible,
  onClose,
  headings,
  onJump,
}: {
  visible: boolean;
  onClose: () => void;
  headings: readonly DocHeading[];
  onJump: (slug: string) => void;
}) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} snapPoints={PICKER_STOPS} expandable>
      <ScrollArea inSheet>
        <Text accessibilityRole="header" className="mb-2 text-xl font-sans-bold text-ink-50">
          {t('docs.onThisPage')}
        </Text>
        <View>
          {headings.map((heading) => (
            <Pressable
              key={heading.slug}
              onPress={() => {
                onClose();
                onJump(heading.slug);
              }}
              android_ripple={RIPPLE}
              accessibilityRole="button"
              className="min-h-12 flex-row items-center gap-3 border-b border-ink-700 py-3"
            >
              <Text className="flex-1 text-base text-ink-100">{heading.title}</Text>
              <ChevronRightIcon color={muted} size={16} />
            </Pressable>
          ))}
        </View>
      </ScrollArea>
    </Sheet>
  );
};
