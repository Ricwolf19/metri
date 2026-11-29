import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, screen } from '@testing-library/react-native';

import type { Program } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ProgramSection } from './ProgramSection';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be captured.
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
  createdAt: new Date(0),
  updatedAt: new Date(0),
});

describe('ProgramSection', () => {
  beforeEach(() => {
    settings.setLocale('es');
  });
  afterEach(async () => {
    await cleanup();
  });

  // The Train tab draws its three lists through this, and leaves out the empty ones.
  it('renders nothing without programs', async () => {
    await renderWithProviders(<ProgramSection label="Tus programas" programs={[]} />);
    expect(screen.queryByText('Tus programas')).toBeNull();
  });

  it('labels the list and draws one card per program, a preset in the app language', async () => {
    await renderWithProviders(
      <ProgramSection
        label="Entrena en casa"
        hint="Mancuernas, un banco, una barra de dominadas y bandas"
        programs={[program('metri-home-3', 'Metri Home · 3 days'), program('mine', 'Mi plan')]}
      />,
    );
    expect(screen.getByText('Entrena en casa')).toBeTruthy();
    expect(screen.getByText('Mancuernas, un banco, una barra de dominadas y bandas')).toBeTruthy();
    expect(screen.getByText('Metri Casa · 3 días')).toBeTruthy();
    expect(screen.getByText('Mi plan')).toBeTruthy();
  });
});
