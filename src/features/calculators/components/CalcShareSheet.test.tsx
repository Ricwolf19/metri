import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings, SettingKeys, storage } from '@/lib/storage';
import type { ShareOutcome } from '@/lib/share-file';
import type { CaptureSize } from '@/lib/useShareCard';
import { renderWithProviders } from '@/test/render';

import { Calculator } from './Calculator';

// A sheet reads the safe area and hosts gestures: their own mocks stand in.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: () => {} }),
}));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [] }) }));
jest.mock('@/features/calculators/history.repo', () => ({
  calculationHistoryQuery: () => null,
  keptValue: () => '',
  recordCalculation: () => {},
}));
jest.mock('@/features/calculators/energy-snapshot.repo', () => ({ storeEnergySnapshot: () => {} }));
// A local lifter with no data: the calculator opens on its defaults.
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, updateMyProfile: () => {}, reload: () => {} }),
}));
jest.mock('@/features/calculators/facts.repo', () => ({ readCalcFacts: () => null }));
// Sentry starts a timer at import that would keep Jest running.
jest.mock('@/lib/telemetry', () => ({ captureError: jest.fn() }));
// Jest has no SVG transformer (the mark's asset imports as a plain object): the mark draws nothing here.
jest.mock('@/components/ui/BrandMark', () => ({ BrandMark: () => null }));
const mockShare = jest.fn<(size?: CaptureSize) => Promise<ShareOutcome | null>>();
jest.mock('@/lib/useShareCard', () => ({
  useShareCard: () => ({ ref: { current: null }, share: mockShare, busy: false }),
}));
const mockOpen = jest.fn<(url: string) => void>();
jest.mock('@/lib/open-external', () => ({ openExternal: (url: string) => mockOpen(url) }));
const mockCopy = jest.fn<(text: string) => Promise<boolean>>();
jest.mock('expo-clipboard', () => ({ setStringAsync: (text: string) => mockCopy(text) }));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
}));

const openSheet = async () => {
  await renderWithProviders(<Calculator id="onerm" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Share result' }));
};

describe("a calculator's Share result", () => {
  beforeEach(() => {
    settings.setLocale('en');
    storage.remove(SettingKeys.units);
    storage.remove(SettingKeys.equipmentUnits);
    jest.clearAllMocks();
    mockShare.mockResolvedValue('shared');
    mockCopy.mockResolvedValue(true);
  });

  it("shares the result's card: the result, the inputs it read, the web page", async () => {
    await openSheet();
    expect(screen.getByText('Share this result')).toBeOnTheScreen();
    expect(screen.getByText('My result')).toBeOnTheScreen();
    expect(screen.getByText('metrifitness.com/tools/1rm-calculator')).toBeOnTheScreen();
    expect(screen.getAllByText('116.7').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Share' }));
    expect(mockShare).toHaveBeenCalledWith({ width: 1080, height: 1920 });
  });

  it('opens the web calculator on the same inputs, in kg whatever the lifter reads', async () => {
    storage.set(SettingKeys.equipmentUnits, 'lb');
    await openSheet();
    await fireEvent.press(screen.getByRole('button', { name: 'Open on the web' }));
    expect(mockOpen).toHaveBeenCalledTimes(1);
    const url = new URL(mockOpen.mock.calls[0][0]);
    expect(`${url.origin}${url.pathname}`).toBe('https://metrifitness.com/tools/1rm-calculator');
    // 225 lb, the lb field's opening value, held and sent as kg.
    expect(Number(url.searchParams.get('weight'))).toBeCloseTo(225 * 0.45359237, 3);
    expect(url.searchParams.get('reps')).toBe('5');
    expect(url.searchParams.get('formula')).toBe('epley');
  });

  it('copies the link to its result page and says so, the clipboard being out of sight', async () => {
    settings.setLocale('es');
    await renderWithProviders(<Calculator id="onerm" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Compartir resultado' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Copiar enlace' }));
    expect(mockCopy).toHaveBeenCalledWith(
      'https://metrifitness.com/s/onerm?locale=es&weight=100&reps=5&formula=epley',
    );
    expect(mockToast.success).toHaveBeenCalledWith(
      'Enlace copiado. Pégalo donde quieras para compartir el resultado.',
    );
  });
});
