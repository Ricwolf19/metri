import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';

import { CheckIcon, ChevronDownIcon } from '@/components/icons';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

import { SCREEN_GUTTER } from './gutter';
import { ScrollArea } from './ScrollArea';
import { ScrollRow } from './ScrollRow';
import { makeSectionJump, type JumpItem, type SectionJump } from './section-jump';
import { PICKER_STOPS, Sheet } from './Sheet';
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

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  items: readonly JumpItem[];
  /** The section shown now: checked, and picking it again only closes. */
  active: string | null;
  onJump: (id: string) => void;
};

/**
 * Every section of the tab at once, from the lit chip (owner's call,
 * 2026-12-03: "make the badge of the section we're in tappable, to move
 * between sections more easily"): on a tab with many, the row hides most of
 * them off its edge. `OptionSheet`'s look, but quiet — a jump is navigation,
 * never a haptic — and the section already shown is no jump at all.
 */
const JumpSheet = ({ visible, onClose, items, active, onJump }: SheetProps) => {
  const t = useT();
  const { brand } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} snapPoints={PICKER_STOPS} title={t('jump.sections')}>
      <ScrollArea inSheet>
        {items.map((item) => {
          const shown = item.id === active;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                if (!shown) onJump(item.id);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: shown }}
              className="flex-row items-center justify-between rounded-field px-3 py-3.5 active:bg-ink-700"
            >
              <Text
                className={[
                  'flex-1 pr-3 text-base',
                  shown ? 'font-sans-semibold text-ink-50' : 'text-ink-200',
                ].join(' ')}
              >
                {t(item.label)}
              </Text>
              {shown ? <CheckIcon color={brand} size={18} /> : null}
            </Pressable>
          );
        })}
      </ScrollArea>
    </Sheet>
  );
};

/**
 * A tab's sections as a row of chips under its title, the way Guides & tools
 * keeps its split under the bar: a tap scrolls the page to that section. It
 * pins at the top once the title has scrolled away (never hiding: root
 * AGENTS.md, "Nothing hides on scroll") and lights the section being read,
 * keeping that chip in view. The lit chip is the badge of where the page is:
 * tapped, it lists every section (`JumpSheet`), its chevron saying so. A jump
 * is navigation, so no haptic.
 */
export const JumpRow = ({ items, active, pinned, onJump, onLayout }: RowProps) => {
  const t = useT();
  const { brand } = useTheme();
  const [listing, setListing] = useState(false);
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
            const label = t(item.label);
            return (
              <Pressable
                key={item.id}
                onPress={() => (lit ? setListing(true) : onJump(item.id))}
                onLayout={(e) => {
                  const centre = e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2;
                  setCentres((was) =>
                    was[item.id] === centre ? was : { ...was, [item.id]: centre },
                  );
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: lit }}
                accessibilityLabel={lit ? t('jump.current', { section: label }) : undefined}
                accessibilityHint={lit ? t('jump.listHint') : t('jump.hint')}
                // A 33.5 dp pill (rem is 14: a 17.5 dp line, `py-2` 7 dp each side and
                // a 1 dp border); the slop brings the target to 45.5.
                hitSlop={{ top: 6, bottom: 6 }}
                className={[
                  'shrink-0 flex-row items-center gap-1 rounded-full border py-2',
                  lit ? 'border-brand/40 bg-brand/15 pl-4 pr-3' : 'border-ink-700 bg-ink-800 px-4',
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
                  {label}
                </Text>
                {lit ? <ChevronDownIcon color={brand} size={14} /> : null}
              </Pressable>
            );
          })}
        </ScrollRow>
      </View>
      <JumpSheet
        visible={listing}
        onClose={() => setListing(false)}
        items={items}
        active={active}
        onJump={onJump}
      />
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
