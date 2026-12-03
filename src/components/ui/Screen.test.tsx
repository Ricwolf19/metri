import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { KeyboardController, useKeyboardState } from 'react-native-keyboard-controller';

import { renderWithProviders } from '@/test/render';

import { TOP_BAR_GAP } from './gutter';
import { KEYBOARD_CLEARANCE } from './keyboard-room';
import { Screen } from './Screen';
import { useScrollEdge } from './scroll-edge';
import { holdSheetOpen } from './sheet-open';
import { topBarHeight } from './top-bar-anchor';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

// A screen rendered here is the one in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

// What a nested screen hands reanimated's entrance switch.
const mockLayoutConfig = jest.fn();
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => false,
  LayoutAnimationConfig: (props: { skipEntering?: boolean; children: React.ReactNode }) => {
    mockLayoutConfig({ skipEntering: props.skipEntering });
    return props.children;
  },
}));

type Node = { props: Record<string, unknown>; children?: (Node | string)[] | null };

const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;

/** Every host view whose flattened style matches. */
const hostsWhere = (test: (style: Record<string, unknown>) => boolean) =>
  screen.container.queryAll((n) => typeof n.type === 'string' && test(flat(n.props.style)));

// keyboard-controller's own Jest mock renders its views as plain RN ones, so
// the props Screen hands them reach the host tree and can be read back.
const hostWith = (prop: string): Record<string, unknown> => {
  const walk = (node: Node | string | null): Node | null => {
    if (!node || typeof node === 'string') return null;
    if (prop in node.props) return node;
    for (const child of node.children ?? []) {
      const hit = walk(child);
      if (hit) return hit;
    }
    return null;
  };
  const hit = walk(screen.toJSON() as Node | null);
  if (!hit) throw new Error(`no host view carries ${prop}`);
  return hit.props;
};

// Layout does not bubble: it lands on the footer's own box, the label's parent.
const footerLayout = async (height: number) => {
  const box = screen.getByText('Save').parent;
  if (!box) throw new Error('the footer label has no box');
  await fireEvent(box, 'layout', { nativeEvent: { layout: { height } } });
};

describe('Screen keyboard room', () => {
  it('keeps room under a focused field on a scroll screen, and the scroll to reach it', async () => {
    await renderWithProviders(
      <Screen scroll>
        <Text>Body</Text>
      </Screen>,
    );
    const scroll = hostWith('bottomOffset');
    // 24 hid the Save row under the exercise note's field.
    expect(scroll.bottomOffset).toBe(KEYBOARD_CLEARANCE);
    expect(scroll.extraKeyboardSpace).toBe(KEYBOARD_CLEARANCE);
  });

  it('keeps a focused field clear of the footer riding the keyboard', async () => {
    await renderWithProviders(
      <Screen scroll footer={<Text>Save</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    await footerLayout(76);
    expect(hostWith('bottomOffset').bottomOffset).toBe(KEYBOARD_CLEARANCE + 76);
  });

  // Android 12+'s stretch overscroll catches the next touch while it relaxes:
  // a sideways swipe on a strip right after a vertical drag went to the page.
  it('never stretches a scroll screen past its ends', async () => {
    await renderWithProviders(
      <Screen scroll>
        <Text>Body</Text>
      </Screen>,
    );
    expect(hostWith('overScrollMode').overScrollMode).toBe('never');
  });

  // keyboard-controller reports a keyboard opened inside a Modal to every
  // listener: the page behind a sheet padded and scrolled for the sheet's field.
  it('stands back from the keyboard while a sheet is up, and takes it back after', async () => {
    await renderWithProviders(
      <Screen scroll footer={<Text>Save</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    expect(hostWith('bottomOffset').enabled).toBe(true);
    let release = () => {};
    await act(async () => {
      release = holdSheetOpen();
    });
    expect(hostWith('bottomOffset').enabled).toBe(false);
    // The footer stays put too: it does not ride a keyboard that is not its own.
    expect(hostWith('offset').enabled).toBe(false);
    await act(async () => release());
    expect(hostWith('bottomOffset').enabled).toBe(true);
  });

  it('mounted under a sheet whose keyboard is still up, leaves that keyboard to the sheet', async () => {
    // The spotlight closes its sheet and pushes a screen in one tap, its search keyboard up.
    const keyboard = useKeyboardState as unknown as jest.Mock<
      (select?: (s: object) => unknown) => unknown
    >;
    const original = keyboard.getMockImplementation();
    keyboard.mockImplementation((select) => (select ? select({ isVisible: true }) : {}));
    const release = holdSheetOpen();
    try {
      await renderWithProviders(
        <Screen scroll footer={<Text>Save</Text>}>
          <Text>Body</Text>
        </Screen>,
      );
      expect(hostWith('bottomOffset').enabled).toBe(false);
      expect(hostWith('offset').enabled).toBe(false);
    } finally {
      // The release re-renders the screen (the store emits): inside act.
      await act(async () => release());
      if (original) keyboard.mockImplementation(original);
    }
  });

  // keyboard-controller closes the room a push scrolled into past the
  // content's end by running that whole gap back over the keyboard's travel.
  // On a page shorter than its frame the gap counted the empty frame under the
  // content too: the page fell back faster than the keyboard and stopped
  // before it had gone. Never shorter than the frame, the gap is the push.
  it('makes a scroll screen’s content at least as tall as its frame', async () => {
    await renderWithProviders(
      <Screen scroll contentClassName="px-5 pb-10">
        <Text>Body</Text>
      </Screen>,
    );
    expect(flat(hostWith('bottomOffset').contentContainerStyle).flexGrow).toBe(1);
  });

  // A hide brings the page back to where it sat before the push, starting
  // from where the push left it: a page the lifter had scrolled meanwhile
  // jumped there first, then glided down.
  it('leaves a page the lifter scrolled with the keyboard up where they left it', async () => {
    const state = useKeyboardState as unknown as jest.Mock<
      (select?: (s: object) => unknown) => unknown
    >;
    const visible = KeyboardController.isVisible as unknown as jest.Mock<() => boolean>;
    const original = state.getMockImplementation();
    let up = true;
    state.mockImplementation((select) => (select ? select({ isVisible: up }) : {}));
    visible.mockReturnValue(true);
    const page = () => (
      <Screen scroll>
        <Text>Body</Text>
      </Screen>
    );
    try {
      const { rerender } = await renderWithProviders(page());
      const scroll = () => onlyHost((p) => 'bottomOffset' in p);
      // Untouched, the page goes back with the keyboard.
      expect(scroll().props.disableScrollOnKeyboardHide).toBe(false);
      await fireEvent(scroll(), 'scrollBeginDrag', { nativeEvent: { contentOffset: { y: 80 } } });
      expect(scroll().props.disableScrollOnKeyboardHide).toBe(true);
      // Fully hidden, the next push and return are the keyboard's again.
      up = false;
      visible.mockReturnValue(false);
      await rerender(page());
      expect(scroll().props.disableScrollOnKeyboardHide).toBe(false);
      // A drag with no keyboard up takes nothing over.
      await fireEvent(scroll(), 'scrollBeginDrag', { nativeEvent: { contentOffset: { y: 0 } } });
      expect(scroll().props.disableScrollOnKeyboardHide).toBe(false);
    } finally {
      visible.mockReturnValue(false);
      if (original) state.mockImplementation(original);
    }
  });

  it('pads a static screen to the top of its footer', async () => {
    await renderWithProviders(
      <Screen footer={<Text>Save</Text>}>
        <View />
      </Screen>,
    );
    await footerLayout(76);
    expect(hostWith('keyboardVerticalOffset').keyboardVerticalOffset).toBe(76);
  });

  // Read relative to its parent, the padding view under a top bar sat at y 0
  // and padded short by the bar and the status bar: the workout screen's docked
  // controls and rest timer stayed behind the keyboard (seen on the emulator).
  it('pads a static screen from where it really sits, under its top bar', async () => {
    await renderWithProviders(
      <Screen header={<Text>Bar</Text>}>
        <View />
      </Screen>,
    );
    expect(hostWith('keyboardVerticalOffset').automaticOffset).toBe(true);
  });
});

/** The one host view `test` picks out. */
const onlyHost = (test: (props: Record<string, unknown>) => boolean) => {
  const hits = screen.container.queryAll((n) => typeof n.type === 'string' && test(n.props));
  if (hits.length !== 1) throw new Error(`expected one host view, found ${hits.length}`);
  return hits[0];
};

/** The bar's divider: the hairline at the bottom of its frame. */
const dividerOpacity = () =>
  flat(onlyHost((p) => String(p.className ?? '').includes('h-px')).props.style).opacity;

const scrollTo = (y: number) =>
  fireEvent.scroll(
    onlyHost((p) => 'bottomOffset' in p),
    { nativeEvent: { contentOffset: { y } } },
  );

describe('Screen top bar', () => {
  // The floating pill slid over the content and hid on scroll: every control in
  // it was a moving target, and every screen paid a spacer guessed for its height.
  it('holds a nested screen’s bar in the layout above its content, never over it', async () => {
    await renderWithProviders(
      <Screen scroll header={<Text>Bar</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    for (let node = screen.getByText('Bar').parent; node; node = node.parent) {
      expect(flat(node.props.style).position).not.toBe('absolute');
    }
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('"Bar"')).toBeLessThan(tree.indexOf('"Body"'));
  });

  it('starts the content just under the bar, with a gap that scrolls away', async () => {
    await renderWithProviders(
      <Screen scroll header={<Text>Bar</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    const [gap] = hostsWhere((s) => s.height === TOP_BAR_GAP);
    expect(gap).toBeDefined();
    let inScroll = false;
    for (let node = gap.parent; node; node = node.parent) inScroll ||= 'bottomOffset' in node.props;
    expect(inScroll).toBe(true);
  });

  it('gives a tab screen no bar and no room for one: its title row is its content', async () => {
    await renderWithProviders(
      <Screen scroll>
        <Text>Body</Text>
      </Screen>,
    );
    expect(hostsWhere((s) => typeof s.height === 'number' && s.height > 0)).toHaveLength(0);
    expect(topBarHeight()).toBe(0);
  });

  // Toasts drop in under the bar of the screen in focus, and under the status
  // bar alone where there is none (`top-bar-anchor.ts`).
  it('anchors toasts under its bar while in focus, and lets go when it leaves', async () => {
    const { unmount } = await renderWithProviders(
      <Screen header={<Text>Bar</Text>}>
        <View />
      </Screen>,
    );
    const frame = screen.getByText('Bar').parent;
    if (!frame) throw new Error('the bar has no frame');
    await fireEvent(frame, 'layout', { nativeEvent: { layout: { height: 49 } } });
    expect(topBarHeight()).toBe(49);
    await unmount();
    expect(topBarHeight()).toBe(0);
  });

  it('draws the divider only while content sits under the bar', async () => {
    const page = () => (
      <Screen scroll header={<Text>Bar</Text>}>
        <Text>Body</Text>
      </Screen>
    );
    const { rerender } = await renderWithProviders(page());
    expect(dividerOpacity()).toBe(0);
    await scrollTo(40);
    await rerender(page());
    expect(dividerOpacity()).toBe(1);
    await scrollTo(0);
    await rerender(page());
    expect(dividerOpacity()).toBe(0);
  });

  // A static screen's list scrolls itself: the bar only knows through the edge it was given.
  it('lets a static screen’s own list drive the divider', async () => {
    const Page = () => {
      const edge = useScrollEdge();
      return (
        <Screen header={<Text>Bar</Text>} scrollEdge={edge}>
          <ScrollView accessibilityLabel="list" onScroll={edge.onScroll} />
        </Screen>
      );
    };
    const { rerender } = await renderWithProviders(<Page />);
    expect(dividerOpacity()).toBe(0);
    await fireEvent.scroll(screen.getByLabelText('list'), {
      nativeEvent: { contentOffset: { y: 120 } },
    });
    await rerender(<Page />);
    expect(dividerOpacity()).toBe(1);
  });

  // The push fades a nested screen in already: a `FadeInUp` block mounted with
  // it played a second fade that finished after its bar. A tab mounts with no
  // push, so its blocks keep their own entrance.
  it('lets a nested screen arrive by its push alone, a tab by its blocks’ own fade', async () => {
    mockLayoutConfig.mockClear();
    const { unmount } = await renderWithProviders(
      <Screen scroll header={<Text>Bar</Text>}>
        <Text>Body</Text>
      </Screen>,
    );
    expect(mockLayoutConfig).toHaveBeenLastCalledWith({ skipEntering: true });
    await unmount();
    mockLayoutConfig.mockClear();
    await renderWithProviders(
      <Screen scroll>
        <Text>Body</Text>
      </Screen>,
    );
    expect(mockLayoutConfig).not.toHaveBeenCalled();
  });
});
