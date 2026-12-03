import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { FADE_SIZE } from './edge-fade';
import { ScrollArea } from './ScrollArea';

// On a device the fades' opacity follows their shared values on the UI thread,
// with no render. Reanimated's mock computes an animated style once, in the
// render, and the React Compiler skips re-rendering a fade whose props did not
// change: read the style live instead, as the UI thread would.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useAnimatedStyle: (updater: () => Record<string, unknown>) =>
    new Proxy(
      {},
      {
        get: (_target, key) => updater()[key as string],
        ownKeys: () => Reflect.ownKeys(updater()),
        getOwnPropertyDescriptor: (_target, key) => ({
          enumerable: true,
          configurable: true,
          value: updater()[key as string],
        }),
      },
    ),
}));

type Host = { type: string; props: Record<string, unknown>; parent: Host | null };

const scroller = (): Host => {
  const [hit] = screen.container.queryAll((n) => n.type === 'RCTScrollView');
  if (!hit) throw new Error('no scroll view rendered');
  return hit as unknown as Host;
};

describe('ScrollArea', () => {
  // Android 12+'s stretch overscroll catches the next touch while it relaxes:
  // a sideways swipe on a strip inside, right after a drag of the list, went to
  // the list and the strip never moved.
  it('never stretches past its ends', async () => {
    await renderWithProviders(
      <ScrollArea maxHeight={200}>
        <Text>Row</Text>
      </ScrollArea>,
    );
    expect(scroller().props.overScrollMode).toBe('never');
  });

  it('outside a sheet keeps its cap and reaches through nothing', async () => {
    await renderWithProviders(
      <ScrollArea maxHeight={200} inSheet={false}>
        <Text>Row</Text>
      </ScrollArea>,
    );
    // The scroll view sits in the fades' anchor box, inside the capped one.
    expect(StyleSheet.flatten(scroller().parent?.parent?.props.style as never)).toEqual({
      maxHeight: 200,
    });
  });

  it('in a sheet that is not there to say how far, reaches through nothing', async () => {
    await renderWithProviders(
      <ScrollArea inSheet>
        <Text>Row</Text>
      </ScrollArea>,
    );
    expect(StyleSheet.flatten(scroller().parent?.parent?.props.style as never)).toEqual({
      flexShrink: 1,
    });
  });
});

const flat = (style: unknown) =>
  (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;

/** The fade drawn over one end of the list, flattened. */
const fade = (edge: 'top' | 'bottom') => {
  const hits = screen.container.queryAll((n) => {
    if (typeof n.type !== 'string') return false;
    const style = flat(n.props.style);
    return style.experimental_backgroundImage != null && style[edge] === 0;
  });
  if (hits.length !== 1) throw new Error(`expected one ${edge} fade, found ${hits.length}`);
  return flat(hits[0].props.style);
};

/** What the native list reports as it scrolls: a 200 frame over 600 of content. */
const scrollTo = (y: number) =>
  fireEvent.scroll(scroller() as never, {
    nativeEvent: {
      contentOffset: { x: 0, y },
      layoutMeasurement: { width: 320, height: 200 },
      contentSize: { width: 320, height: 600 },
    },
  });

describe('ScrollArea fades', () => {
  const list = () => (
    <ScrollArea maxHeight={200}>
      <Text>Rows</Text>
    </ScrollArea>
  );

  // Owner's report: reaching an end switched its fade off at once, and the
  // first pixel back switched it on. It follows the scroll now, both ways.
  it('thins each fade as its end comes into reach, and draws it back as the list leaves it', async () => {
    await renderWithProviders(list());
    await fireEvent(scroller() as never, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 200 } },
    });
    await fireEvent(scroller() as never, 'contentSizeChange', 320, 600);
    expect(fade('top').opacity).toBe(0);
    expect(fade('bottom').opacity).toBe(1);

    // Half a fade's depth (and the slack a nudge gets) short of the end: half the fade.
    await scrollTo(400 - 6 - FADE_SIZE.area / 2);
    expect(fade('bottom').opacity).toBeCloseTo(0.5);
    expect(fade('top').opacity).toBe(1);

    await scrollTo(400);
    expect(fade('bottom').opacity).toBe(0);

    await scrollTo(400 - 6 - FADE_SIZE.area / 4);
    expect(fade('bottom').opacity).toBeCloseTo(0.25);
  });

  it('draws no fade over a list that fits', async () => {
    await renderWithProviders(list());
    await fireEvent(scroller() as never, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 200 } },
    });
    await fireEvent(scroller() as never, 'contentSizeChange', 320, 180);
    expect(fade('top').opacity).toBe(0);
    expect(fade('bottom').opacity).toBe(0);
  });

  it('keeps a caller’s scroll handlers', async () => {
    const seen: number[] = [];
    await renderWithProviders(
      <ScrollArea maxHeight={200} onScroll={(e) => seen.push(e.nativeEvent.contentOffset.y)}>
        <Text>Rows</Text>
      </ScrollArea>,
    );
    await scrollTo(120);
    expect(seen).toEqual([120]);
  });
});
