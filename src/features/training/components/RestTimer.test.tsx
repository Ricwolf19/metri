import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { RestTimer } from './RestTimer';

const mount = async (startedAt: number, endsAt: number) => {
  const onExtend = jest.fn();
  const onDone = jest.fn();
  await renderWithProviders(
    <RestTimer startedAt={startedAt} endsAt={endsAt} onExtend={onExtend} onDone={onDone} />,
  );
  return { onExtend, onDone };
};

describe('RestTimer', () => {
  beforeEach(() => settings.setLocale('en'));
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

  it('shifts the rest from its shortcuts and ends it from Skip', async () => {
    const now = Date.now();
    const { onExtend, onDone } = await mount(now, now + 90_000);
    await fireEvent.press(screen.getByRole('button', { name: '+30 s' }));
    expect(onExtend).toHaveBeenCalledWith(30);
    await fireEvent.press(screen.getByRole('button', { name: '−30 s' }));
    expect(onExtend).toHaveBeenLastCalledWith(-30);
    await fireEvent.press(screen.getByRole('button', { name: /Skip/ }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('says the rest is over and offers Ready', async () => {
    const now = Date.now();
    const { onDone } = await mount(now - 90_000, now - 1_000);
    expect(screen.getByText('Rest over')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Ready/ }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
