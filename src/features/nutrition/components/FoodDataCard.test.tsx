import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { entryKey, planFoodImport, type FoodFile, type FoodImportPlan } from '../food-import';
import { FoodDataCard } from './FoodDataCard';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPick = jest.fn<() => Promise<string | null>>();
jest.mock('@/lib/file-transfer', () => ({
  pickFileText: () => mockPick(),
  useShareExport: () => () => async () => {},
  writeCacheFile: jest.fn(),
}));
jest.mock('@/features/plan/export', () => ({
  exportFileName: () => 'f.csv',
  writeExportFile: jest.fn(),
}));
// The database stays out: the preview is the real plan against what the test says is logged.
const mockPreview = jest.fn<(userId: string, file: FoodFile) => FoodImportPlan>();
const mockImport =
  jest.fn<() => { added: number; skipped: number; foods: number; water: number }>();
jest.mock('../food-data.repo', () => ({
  previewFoodImport: (userId: string, file: FoodFile) => mockPreview(userId, file),
  importFoodFile: () => mockImport(),
  diaryRows: () => [],
}));
// The overlay's frame never comes under Jest: the card's work runs on the press.
jest.mock('@/lib/useBlockingTask', () => ({
  useBlockingTask: () => ({
    busy: null,
    start: (_kind: string, work: () => void) => work(),
    onShow: () => {},
  }),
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

const BAR = { id: 'f-1', name: 'Protein bar', kcal: 380, proteinG: 30, carbsG: 40, fatG: 10 };

/** A metri food export: the lifter's own foods, and the diary entries given. */
const exportOf = (foodLogs: object[]) =>
  JSON.stringify({ app: 'metri', exportVersion: 8, data: { customFoods: [BAR], foodLogs } });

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
      water: [],
      waterSkipped: 0,
      recipes: [],
      meals: [],
      favorites: [],
    }));

    await pick(CSV);

    await waitFor(() => expect(mockShow).toHaveBeenCalledTimes(1));
    const [{ title, message }] = mockShow.mock.calls[0] as [{ title: string; message: string }];
    expect(title).toBe('Nothing new to import');
    expect(message).toContain('Already in your diary, skipped: 2');
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  // A new food of the lifter's own is something to import: the dialog said "Nothing new to
  // import" over "Your own foods added: 1", and wrote nothing.
  it("imports a file whose only news is the lifter's own foods", async () => {
    const entry = { date: '2026-03-02', meal: 'snack', name: 'Protein bar', grams: 60, kcal: 228 };
    mockPreview.mockImplementation((_userId, file) =>
      planFoodImport(file, file.entries.map(entryKey), [], () => 'id'),
    );
    mockImport.mockReturnValue({ added: 0, skipped: 1, foods: 1, water: 0 });

    await pick(exportOf([entry]));

    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    const [{ message, onConfirm }] = mockConfirm.mock.calls[0] as [
      { message: string; onConfirm: () => void },
    ];
    expect(message).toContain('Already in your diary, skipped: 1');
    expect(message).toContain('Your own foods added: 1');
    expect(mockShow).not.toHaveBeenCalled();

    onConfirm();
    expect(mockImport).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledWith(
      'Food history imported. New entries: 0, already there: 1, your own foods added: 1.',
    );
  });

  // A file of foods and no diary was refused as "no food entries".
  it('reads a file that holds only foods', async () => {
    mockImport.mockReturnValue({ added: 0, skipped: 0, foods: 1, water: 0 });

    await pick(exportOf([]));

    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    const [{ message, onConfirm }] = mockConfirm.mock.calls[0] as [
      { message: string; onConfirm: () => void },
    ];
    expect(message).toBe('Your own foods added: 1');
    expect(mockToast.info).not.toHaveBeenCalled();
    onConfirm();
    expect(mockImport).toHaveBeenCalledTimes(1);
  });

  it('says nothing is new when the file only repeats foods already saved', async () => {
    mockPreview.mockImplementation(() => ({
      entries: [],
      skipped: 0,
      foods: [],
      water: [],
      waterSkipped: 0,
      recipes: [],
      meals: [],
      favorites: [],
    }));

    await pick(exportOf([]));

    await waitFor(() => expect(mockShow).toHaveBeenCalledTimes(1));
    const [{ title }] = mockShow.mock.calls[0] as [{ title: string }];
    expect(title).toBe('Nothing new to import');
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  // Water rides in the same file: a file of drinks alone is something to import.
  it('imports a file of water alone and says how much landed', async () => {
    mockImport.mockReturnValue({ added: 0, skipped: 0, foods: 0, water: 2 });

    await pick('date,water_ml\n2026-03-02,500\n2026-03-03,250');

    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    const [{ message, onConfirm }] = mockConfirm.mock.calls[0] as [
      { message: string; onConfirm: () => void },
    ];
    expect(message).toContain('Water entries: 2');
    onConfirm();
    expect(mockToast.success).toHaveBeenCalledWith(
      'Food history imported. New entries: 0, already there: 0. Water entries added: 2.',
    );
  });

  it('names a CSV without the columns it needs', async () => {
    await pick('day,what\n2026-03-02,oats');

    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        'That CSV needs at least the date, meal, food and kcal columns, or the date and water_ml.',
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
