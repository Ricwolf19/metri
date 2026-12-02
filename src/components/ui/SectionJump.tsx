import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';

import { useT } from '@/i18n';
import { tokenHex } from '@/theme/tokens';

import { SCREEN_GUTTER } from './gutter';
import { ScrollRow } from './ScrollRow';
import { makeSectionJump, type JumpItem, type SectionJump } from './section-jump';
import { CONTROL_FONT_SCALE } from './typography';

const JumpContext = createContext<SectionJump | null>(null);

/** The tab's jump controller, for the section headings under it (`SectionLabel`'s `anchor`). */
export const JumpScope = ({ jump, children }: { jump: SectionJump; children: React.ReactNode }) => (
  <JumpContext.Provider value={jump}>{children}</JumpContext.Provider>
);

/**
 * A ref for a section heading's view that makes it the jump row's stop `id`
 * while it is mounted. Nothing outside a tab's `JumpScope`, or with no id.
 */
export const useJumpAnchor = (id: string | undefined) => {
  const jump = useContext(JumpContext);
  const attach = useCallback(
    (node: View | null) => {
      if (!jump || !id || !node) return;
      jump.register(id, node);
      return () => jump.unregister(id, node);
    },
    [jump, id],
  );
  return jump && id ? attach : undefined;
};

/**
 * The row's own frame. A pinned child's `style` moves onto the wrapper that
 * pins it (React Native's `ScrollViewStickyHeader`), so it is set here, never
 * as classes: the wrapper spans the page's whole width, under the gutter on
 * both sides, on the page's own surface, so nothing scrolling under it shows
 * at its edges. It tucks into the title row's margin above.
 */
const ROW_FRAME = {
  marginHorizontal: -SCREEN_GUTTER,
  marginTop: -7,
  marginBottom: 10.5,
  backgroundColor: tokenHex('--ink-900'),
};

type RowProps = {
  items: readonly JumpItem[];
  /** The section being read, lit; null while the row rests in place. */
  active: string | null;
  /** The row sits pinned over the page: its hairline shows where it cuts it off. */
  pinned: boolean;
  onJump: (id: string) => void;
  onLayout: (e: LayoutChangeEvent) => void;
};

/**
 * A tab's sections as a row of chips under its title, the way Guides & tools
 * keeps its split under the bar: a tap scrolls the page to that section. It
 * pins at the top once the title has scrolled away (never hiding: root
 * AGENTS.md, "Nothing hides on scroll") and lights the section being read,
 * keeping that chip in view. A jump is navigation, so no haptic.
 */
export const JumpRow = ({ items, active, pinned, onJump, onLayout }: RowProps) => {
  const t = useT();
  // Each chip's centre along the row, to keep the lit one in view.
  const [centres, setCentres] = useState<Readonly<Record<string, number>>>({});
  const focusX = active != null ? centres[active] : undefined;
  return (
    <View onLayout={onLayout} style={ROW_FRAME}>
      <View
        className={['border-b px-5 py-2', pinned ? 'border-ink-800' : 'border-transparent'].join(
          ' ',
        )}
      >
        <ScrollRow bleed={SCREEN_GUTTER} focusX={focusX}>
          {items.map((item) => {
            const lit = item.id === active;
            return (
              <Pressable
                key={item.id}
                onPress={() => onJump(item.id)}
                onLayout={(e) => {
                  const centre = e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2;
                  setCentres((was) =>
                    was[item.id] === centre ? was : { ...was, [item.id]: centre },
                  );
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: lit }}
                accessibilityHint={t('jump.hint')}
                // A 33.5 dp pill (rem is 14: a 17.5 dp line, `py-2` 7 dp each side and
                // a 1 dp border); the slop brings the target to 45.5.
                hitSlop={{ top: 6, bottom: 6 }}
                className={[
                  'shrink-0 rounded-full border px-4 py-2',
                  lit ? 'border-brand/40 bg-brand/15' : 'border-ink-700 bg-ink-800',
                ].join(' ')}
              >
                <Text
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  numberOfLines={1}
                  className={[
                    'text-sm font-sans-semibold',
                    lit ? 'text-brand' : 'text-ink-300',
                  ].join(' ')}
                >
                  {t(item.label)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollRow>
      </View>
    </View>
  );
};

/**
 * Everything a tab's frame needs for its jump row: the controller its
 * headings anchor to, the props that hand it the scroll view, and the row
 * itself — null, and no props, when the tab names no sections.
 */
export const useSectionJump = (items: readonly JumpItem[] | undefined) => {
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const [jump] = useState(makeSectionJump);
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    jump.configure({
      scroll: () => scrollRef.current,
      animate: !reduced,
      onActive: setActive,
      onPinned: setPinned,
    });
  }, [jump, reduced]);

  if (!items?.length) return { jump, screen: {}, row: null };
  return {
    jump,
    screen: { scrollRef, scrollListener: jump },
    row: (
      <JumpRow
        items={items}
        active={active}
        pinned={pinned}
        onJump={jump.jumpTo}
        onLayout={jump.onRowLayout}
      />
    ),
  };
};
