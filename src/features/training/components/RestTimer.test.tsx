import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { RestTimer } from './RestTimer';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));
const mockAnnounce = jest.fn();
jest.mock('@/lib/announce', () => ({ announce: (m: string) => mockAnnounce(m) }));

const mount = async (startedAt: number, endsAt: number) => {
  const onExtend = jest.fn();
  const onDone = jest.fn();
  await renderWithProviders(
    <RestTimer startedAt={startedAt} endsAt={endsAt} onExtend={onExtend} onDone={onDone} />,
  );
  return { onExtend, onDone };
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('RestTimer', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setRestStep(30);
    mockAnnounce.mockClear();
  });
  afterEach(async () => {
    await cleanup();
  });

  it('counts down on one line, its progress line at what is left', async () => {
    const now = Date.now();
    await mount(now - 45_000, now + 45_000);
    expect(screen.getByText('0:45')).toBeTruthy();
    const fill = screen.getByTestId('rest-progress').children[0] as {
      props: { style?: unknown };
    };
    expect(StyleSheet.flatten(fill.props.style as never)).toMatchObject({ width: '50%' });
  });

  // Owner's call, 2026-12-02: Skip is a glyph, its word kept for a screen reader.
  it('ends the rest from a Skip glyph that keeps its word for a screen reader', async () => {
    const now = Date.now();
    const { onDone } = await mount(now, now + 90_000);
    expect(screen.queryByText('Skip')).toBeNull();
    await fireEvent.press(button('Skip rest'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shifts the rest by the preset from ONE − and ONE +', async () => {
    const now = Date.now();
    const { onExtend } = await mount(now, now + 90_000);
    expect(screen.getAllByRole('button', { name: /^Rest [+−]/ })).toHaveLength(2);
    await fireEvent.press(button('Rest +30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(30);
    await fireEvent.press(button('Rest −30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(-30);
  });

  // Owner's call, 2026-12-03: the countdown sits on the bar's middle, the − / +
  // pair together on its left and the way out on its right, each side one
  // equal, flexible zone.
  it('centres the countdown, the − / + pair on its left, Skip on its right', async () => {
    const now = Date.now();
    await mount(now, now + 90_000);
    const row = screen.getByTestId('rest-clock').parent;
    const kids = (row?.children ?? []) as { props: { testID?: string } }[];
    expect(kids.map((k) => k.props.testID)).toEqual(['rest-shifts', 'rest-clock', 'rest-exit']);
    const classes = (id: string) => String(screen.getByTestId(id).props.className).split(' ');
    expect(classes('rest-shifts')).toContain('flex-1');
    expect(classes('rest-exit')).toContain('flex-1');
    expect(classes('rest-clock')).toContain('shrink-0');
    expect(classes('rest-clock')).not.toContain('flex-1');
    const shifts = within(screen.getByTestId('rest-shifts'));
    expect(shifts.getAllByRole('button', { name: /^Rest [+−]/ })).toHaveLength(2);
    expect(
      within(screen.getByTestId('rest-exit')).getByRole('button', { name: 'Skip rest' }),
    ).toBeTruthy();
  });

  it('keeps the overrun in the middle and Ready on the right once the rest is over', async () => {
    const now = Date.now();
    await mount(now - 90_000, now - 12_000);
    expect(within(screen.getByTestId('rest-clock')).getByText('+0:12')).toBeTruthy();
    expect(
      within(screen.getByTestId('rest-exit')).getByRole('button', { name: 'Ready' }),
    ).toBeTruthy();
  });

  it('a hold opens the shifts: a tap applies one once, the preset stays', async () => {
    const now = Date.now();
    const { onExtend } = await mount(now, now + 90_000);
    await fireEvent(button('Rest +30 s'), 'longPress');
    await fireEvent.press(button('Rest +2 min'));
    expect(onExtend).toHaveBeenLastCalledWith(120);
    expect(settings.getRestStep()).toBe(30);
    await fireEvent.press(button('Rest +30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(30);
  });

  it('a hold on a shift keeps it as the preset, remembered', async () => {
    const now = Date.now();
    const { onExtend } = await mount(now, now + 90_000);
    await fireEvent(button('Rest −30 s'), 'longPress');
    await fireEvent(button('Rest −45 s'), 'longPress');
    expect(settings.getRestStep()).toBe(45);
    expect(onExtend).not.toHaveBeenCalled();
    await fireEvent.press(button('Rest +45 s'));
    expect(onExtend).toHaveBeenLastCalledWith(45);
  });

  it('gives a screen reader the shifts as actions', async () => {
    const now = Date.now();
    const { onExtend } = await mount(now, now + 90_000);
    const plus = button('Rest +30 s');
    await fireEvent(plus, 'accessibilityAction', { nativeEvent: { actionName: 'once:60' } });
    expect(onExtend).toHaveBeenLastCalledWith(60);
    await fireEvent(plus, 'accessibilityAction', { nativeEvent: { actionName: 'keep:15' } });
    expect(settings.getRestStep()).toBe(15);
  });

  // Owner's call, 2026-12-02: once the rest is over the clock's zone says so
  // in words, beside a glyph and the overrun counting up, and Ready takes
  // Skip's place.
  it('says the rest is over where the countdown was, with the overrun', async () => {
    const now = Date.now();
    await mount(now - 90_000, now - 12_000);
    expect(screen.getByText('Rest over')).toBeTruthy();
    expect(screen.getByText('+0:12')).toBeTruthy();
    expect(screen.getByLabelText('Rest over, 0:12 over')).toBeTruthy();
    expect(screen.queryByText(/^\d+:\d\d$/)).toBeNull();
  });

  it('turns Skip into Ready once the rest is over', async () => {
    const now = Date.now();
    const { onDone, onExtend } = await mount(now - 90_000, now - 1_000);
    expect(screen.queryByRole('button', { name: 'Skip rest' })).toBeNull();
    // "−" could only end the rest: it stays, dimmed; "+" still buys time.
    expect(button('Rest −30 s').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button('Rest +30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(30);
    await fireEvent.press(button('Ready'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('says "Rest over" once, and nothing while the rest runs', async () => {
    const now = Date.now();
    await mount(now, now + 90_000);
    expect(mockAnnounce).not.toHaveBeenCalled();
    await cleanup();
    await mount(now - 90_000, now - 1_000);
    expect(mockAnnounce).toHaveBeenCalledTimes(1);
    expect(mockAnnounce).toHaveBeenCalledWith('Rest over');
  });

  it('keeps Ready beside an open strip once the rest is over', async () => {
    const now = Date.now();
    const { onDone } = await mount(now - 90_000, now - 1_000);
    await fireEvent(button('Rest +30 s'), 'longPress');
    expect(button('Rest +2 min')).toBeTruthy();
    await fireEvent.press(button('Ready'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('speaks Spanish: "Omitir descanso", then "Descanso terminado" and "Listo"', async () => {
    settings.setLocale('es');
    const now = Date.now();
    await mount(now, now + 90_000);
    expect(button('Omitir descanso')).toBeTruthy();
    await cleanup();
    await mount(now - 90_000, now - 5_000);
    expect(screen.getByText('Descanso terminado')).toBeTruthy();
    expect(button('Listo')).toBeTruthy();
  });
});
