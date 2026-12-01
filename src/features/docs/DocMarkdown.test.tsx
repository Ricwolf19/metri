import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { DocMarkdown } from './DocMarkdown';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));

const BODY = [
  'Read [the guide](/docs/progressive-overload) first.',
  '',
  '| Food | kcal | Protein | Carbs | Fat |',
  '| --- | --- | --- | --- | --- |',
  '| [Oats](/food/oats) | 379 | 13 g | 68 g | 6.5 g |',
  '',
  'Values: USDA.',
].join('\n');

describe('DocMarkdown', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockPush.mockClear();
  });

  it('hands a prose link and a table link to the same handler', async () => {
    const onLinkPress = jest.fn(() => false);
    await renderWithProviders(<DocMarkdown onLinkPress={onLinkPress}>{BODY}</DocMarkdown>);

    await fireEvent.press(screen.getByText('the guide'));
    await fireEvent.press(screen.getByText('Oats'));

    expect(onLinkPress.mock.calls).toEqual([['/docs/progressive-overload'], ['/food/oats']]);
  });

  it('draws the table as cards, never as its source pipes', async () => {
    await renderWithProviders(<DocMarkdown>{BODY}</DocMarkdown>);

    expect(screen.getByText('379')).toBeTruthy();
    expect(screen.getByText('Protein')).toBeTruthy();
    expect(screen.queryByText(/\|/)).toBeNull();
  });

  it('routes a link through openContentLink when the screen passes no handler', async () => {
    await renderWithProviders(<DocMarkdown>{BODY}</DocMarkdown>);

    await fireEvent.press(screen.getByText('the guide'));
    await fireEvent.press(screen.getByText('Oats'));

    expect(mockPush.mock.calls).toEqual([
      [{ pathname: '/docs/[id]', params: { id: 'progressive-overload' } }],
      [{ pathname: '/food/[id]', params: { id: 'oats' } }],
    ]);
  });
});
