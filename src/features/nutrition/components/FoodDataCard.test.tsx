import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { planFoodImport, type FoodFile, type FoodImportPlan } from '../food-import';
import { FoodDataCard } from './FoodDataCard';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPick = jest.fn<() => Promise<string | null>>();
jest.mock('@/features/plan/file-transfer', () => ({
  pickFileText: () => mockPick(),
  useShareExport: () => () => async () => {},
}));
jest.mock('@/features/plan/export', () => ({
  exportFileName: () => 'f.csv',
  writeCacheFile: jest.fn(),
  writeExportFile: jest.fn(),
}));
// The database stays out: the preview is the real plan against what the test says is logged.
const mockPreview = jest.fn<(userId: string, file: FoodFile) => FoodImportPlan>();
const mockImport = jest.fn();
jest.mock('../food-data.repo', () => ({
  previewFoodImport: (userId: string, file: FoodFile) => mockPreview(userId, file),
  importFoodFile: () => mockImport(),
  diaryRows: () => [],
}));
jest.mock('@/lib/telemetry', () => ({ captureError: jest.fn() }));
const mockConfirm = jest.fn();
const mockShow = jest.fn();
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useDialog: () => ({ confirm: mockConfirm, show: mockShow }),
  useToast: () => mockToast,
}));

const CSV = [
  'date,meal,food,grams,kcal',
  '2026-03-02,breakfast,Oats,60,227',
  '2026-03-03,lunch,Rice,150,195',
  '2026-03-03,brunch,Rice,150,195',
].join('\n');

const pick = async (text: string | null) => {
  mockPick.mockResolvedValue(text);
  await renderWithProviders(<FoodDataCard userId="u-1" />);
  await fireEvent.press(screen.getByText('Import food history (.csv or .json)'));
};

describe('FoodDataCard', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
    mockPreview.mockImplementation((_userId, file) => planFoodImport(file, [], [], () => 'id'));
  });

  it('shows what the file holds and writes nothing before the confirm', async () => {
    await pick(CSV);

    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    const [{ title, message }] = mockConfirm.mock.calls[0] as [{ title: string; message: string }];
    expect(title).toBe('Import food history?');
    expect(message).toContain('New entries: 2');
    expect(message).toMatch(/^From .+ to .+$/m);
    expect(message).toContain("Rows that can't be read: 4");
    expect(mockImport).not.toHaveBeenCalled();
  });

  it('says so when everything is already logged, with nothing to confirm', async () => {
    mockPreview.mockImplementation((_userId, file) => ({
      entries: [],
      skipped: file.entries.length,
      foods: [],
    }));

    await pick(CSV);

    await waitFor(() => expect(mockShow).toHaveBeenCalledTimes(1));
    const [{ title, message }] = mockShow.mock.calls[0] as [{ title: string; message: string }];
    expect(title).toBe('Nothing new to import');
    expect(message).toContain('Already in your diary, skipped: 2');
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it('names a CSV without the columns it needs', async () => {
    await pick('day,what\n2026-03-02,oats');

    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        'That CSV needs at least the date, meal, food and kcal columns.',
      ),
    );
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it('does nothing when the picker is closed', async () => {
    await pick(null);

    await waitFor(() => expect(mockPick).toHaveBeenCalledTimes(1));
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
  });
});
