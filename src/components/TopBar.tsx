import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

import { BookIcon, ChevronLeftIcon } from './icons';
import { IconButton } from './ui/IconButton';
import { CONTROL_FONT_SCALE } from './ui/typography';

/** The back chevron: ink-100, the bar's strongest glyph after the title. */
const BACK_GLYPH = tokenHex('--ink-100');

type Props = {
  showBack?: boolean;
  /** Replaces `router.back()` for a screen whose way out is not the stack (e.g. an onboarding step). */
  onBack?: () => void;
  /** @deprecated Ignored: the bar never draws the avatar, a tab's `TabHeader` does. Only the
   * session summary still passes it; delete this once that screen stops. */
  showAvatar?: boolean;
  /** The page's title: up to two lines, then an ellipsis. */
  title?: string;
  /** One line under the title (a split's week, the meal, the day). A sentence
   * that explains the page belongs in the content (`ScreenLead`), where it wraps. */
  subtitle?: string;
  /** The screen's own actions, at the trailing end (`IconButton`s). */
  right?: React.ReactNode;
  /** When set, shows a "how to use" book button linking to that doc section. */
  docId?: string;
};

/**
 * A nested screen's top app bar — Material's small top app bar, iOS's
 * navigation bar: back, the page's title (+ subtitle) and its actions. It
 * lives in `Screen`'s `header` slot, which holds it FIXED above the content
 * (`TopBarFrame`): it never hides, so back and the screen's actions stay where
 * the thumb left them. The title is the page's only title — no `ScreenTitle`
 * under it. Tab screens have no top bar at all (`TabHeader`).
 * @see AGENTS.md#conventions (Screens)
 */
export const TopBar = ({ showBack, onBack, title, subtitle, right, docId }: Props) => {
  const router = useRouter();
  const t = useT();
  const { brand } = useTheme();

  return (
    // 48 dp: the 44 dp back target and a two-line title fit; a larger font grows it.
    <View className="min-h-12 flex-row items-center px-5 py-0.5">
      {showBack ? (
        <Pressable
          onPress={onBack ?? (() => router.back())}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          // A 44 dp target, pulled into the gutter so the glyph keeps its place.
          className="-ml-3 mr-1 h-11 w-11 items-center justify-center rounded-full active:bg-ink-800"
        >
          <ChevronLeftIcon color={BACK_GLYPH} size={26} />
        </Pressable>
      ) : null}

      <View className="min-w-0 flex-1 justify-center">
        {title ? (
          <Text
            numberOfLines={2}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            accessibilityRole="header"
            className={[
              'font-sans-semibold text-ink-50',
              subtitle ? 'text-[15px] leading-[19px]' : 'text-[17px] leading-[22px]',
            ].join(' ')}
          >
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="text-[12px] leading-[15px] text-ink-400"
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {docId || right ? (
        <View className="ml-3 shrink-0 flex-row items-center gap-3">
          {docId ? (
            <IconButton
              icon={<BookIcon color={brand} size={18} />}
              onPress={() => router.push({ pathname: '/docs/[id]', params: { id: docId } })}
              accessibilityLabel={t('topbar.howTo')}
            />
          ) : null}
          {right}
        </View>
      ) : null}
    </View>
  );
};
