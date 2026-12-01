import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { RestTimer } from './RestTimer';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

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

  // Ticking never moves what sits beside the countdown: an unseen "5:00" (the
  // cap) sets the slot's width, whatever the countdown reads.
  it('sizes the countdown’s slot for its widest reading', async () => {
    const now = Date.now();
    await mount(now, now + 45_000);
    expect(screen.queryByText('5:00')).toBeNull();
    expect(screen.getByText('5:00', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shifts the rest by the preset from ONE − and ONE +, and ends it from Skip', async () => {
    const now = Date.now();
    const { onExtend, onDone } = await mount(now, now + 90_000);
    expect(screen.getAllByRole('button', { name: /^Rest [+−]/ })).toHaveLength(2);
    await fireEvent.press(button('Rest +30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(30);
    await fireEvent.press(button('Rest −30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(-30);
    await fireEvent.press(button(/Skip/));
    expect(onDone).toHaveBeenCalledTimes(1);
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

  // No "Rest over" words: the filled Ready takes the countdown's place.
  it('puts Ready in the countdown’s place once the rest is over', async () => {
    const now = Date.now();
    const { onDone, onExtend } = await mount(now - 90_000, now - 1_000);
    expect(screen.queryByText('Rest over')).toBeNull();
    expect(screen.queryByRole('button', { name: /Skip/ })).toBeNull();
    // "−" could only end the rest: it stays, dimmed; "+" still buys time.
    expect(button('Rest −30 s').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button('Rest +30 s'));
    expect(onExtend).toHaveBeenLastCalledWith(30);
    await fireEvent.press(button('Ready'));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
