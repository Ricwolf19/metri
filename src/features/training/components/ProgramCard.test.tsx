import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import type { Program } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ProgramCard } from './ProgramCard';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));

const program = (id: string, name: string): Program => ({
  id,
  name,
  description: null,
  durationWeeks: 12,
  difficulty: null,
  goal: null,
  isCustom: false,
  userId: null,
  userProgramId: null,
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
});

describe('ProgramCard', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockPush.mockClear();
  });
  afterEach(async () => {
    await cleanup();
  });

  // The Train tab lists every preset as a card: a list of identical "Read more" links told a
  // screen reader nothing about where each one goes.
  it("names the program in each card's Read more", async () => {
    await renderWithProviders(
      <>
        <ProgramCard program={program('metri-foundations', 'Metri Foundations')} />
        <ProgramCard program={program('metri-home-3', 'Metri Home 3')} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Read more about Metri Foundations' })).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Read more about Metri Home · 3 days' }),
    );
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/training/program/[id]',
      params: { id: 'metri-home-3' },
    });
  });

  it('speaks Spanish', async () => {
    settings.setLocale('es');
    await renderWithProviders(
      <ProgramCard program={program('metri-progression', 'Metri Progression')} />,
    );
    expect(screen.getByRole('button', { name: /^Leer más sobre / })).toBeTruthy();
  });
});
