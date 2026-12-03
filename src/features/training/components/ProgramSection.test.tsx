import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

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
    mockPush.mockClear();
  });
  afterEach(async () => {
    await cleanup();
  });

  // The Train tab draws its lists through this, and leaves out the empty ones.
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
    expect(screen.getByRole('header', { name: 'Entrena en casa' })).toBeTruthy();
    expect(screen.getByText('Mancuernas, un banco, una barra de dominadas y bandas')).toBeTruthy();
    expect(screen.getByText('Metri Casa · 3 días')).toBeTruthy();
    expect(screen.getByText('Mi plan')).toBeTruthy();
  });

  // "Your programs" holds create and scan: with nothing of the lifter's yet, they
  // still sit under its heading.
  it('keeps its own actions under the heading when it has no program', async () => {
    await renderWithProviders(
      <ProgramSection label="Tus programas" programs={[]}>
        <Text>Crea el tuyo</Text>
      </ProgramSection>,
    );
    expect(screen.getByRole('header', { name: 'Tus programas' })).toBeTruthy();
    expect(screen.getByText('Crea el tuyo')).toBeTruthy();
  });

  // Owner's call, 2026-12-01: a compact Start beside the name, not a full-width block.
  it('starts a program from the Start beside its name, and opens it from the card', async () => {
    await renderWithProviders(
      <ProgramSection label="Entrena en casa" programs={[program('metri-home-3', 'x')]} />,
    );
    const start = screen.getByRole('button', { name: 'Iniciar Metri Casa · 3 días' });
    expect(screen.getByText('Iniciar')).toBeTruthy();
    await fireEvent.press(start);
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/training/start/[id]',
      params: { id: 'metri-home-3' },
    });
    await fireEvent.press(screen.getByText('Metri Casa · 3 días'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/training/program/[id]',
      params: { id: 'metri-home-3' },
    });
  });

  // Owner's call, 2026-12-02: a preset's card leads short, its facts as badges,
  // and "Read more" opens the program, where the rest is.
  it('shows a preset as a short lead, its facts and Read more', async () => {
    await renderWithProviders(
      <ProgramSection label="Entrena en casa" programs={[program('metri-home-3', 'x')]} />,
    );
    expect(
      screen.getByText(
        'Powerbuilding en casa para principiantes: full body, con mancuernas y series duras.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Principiante')).toBeTruthy();
    expect(screen.getByText('3 días por semana')).toBeTruthy();
    expect(screen.queryByText(/Sin rodeos|Necesita/)).toBeNull();
    // Named with its program, so a screen reader tells one card's Read more from the next.
    await fireEvent.press(screen.getByRole('button', { name: /^Leer más sobre / }));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/training/program/[id]',
      params: { id: 'metri-home-3' },
    });
  });

  it('keeps a program of the lifter’s own as its description, with no facts', async () => {
    const mine = { ...program('mine', 'Mi plan'), description: 'Mi descripción.', isCustom: true };
    await renderWithProviders(<ProgramSection label="Tus programas" programs={[mine]} />);
    expect(screen.getByText('Mi descripción.')).toBeTruthy();
    expect(screen.queryByText('Principiante')).toBeNull();
  });
});
