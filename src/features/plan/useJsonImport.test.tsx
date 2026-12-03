import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { JsonImportOutcome } from './import';
import { DataCard } from './DataCard';
import { TrainingDataCard } from './TrainingDataCard';
import { IMPORT_TABLES, TRAINING_TABLES } from './validate-import';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPick = jest.fn<() => Promise<string | null>>();
jest.mock('@/lib/file-transfer', () => ({
  pickFileText: () => mockPick(),
  useShareExport: () => () => async () => {},
}));
const mockImport = jest.fn<(...args: unknown[]) => JsonImportOutcome>();
jest.mock('./import', () => ({
  importJsonText: (...args: unknown[]) => mockImport(...args),
}));
// The database stays out: the export is never pressed here, nor the AI prompt copied.
jest.mock('./export', () => ({ writeExportFile: jest.fn() }));
jest.mock('./import-prompt', () => ({ buildTrainingPrompt: () => 'prompt' }));
// The overlay's frame never comes under Jest: the card's work runs on the press.
jest.mock('@/lib/useBlockingTask', () => ({
  useBlockingTask: () => ({
    busy: null,
    start: (_kind: string, work: () => void) => work(),
    onShow: () => {},
  }),
}));
const mockCapture = jest.fn();
jest.mock('@/lib/telemetry', () => ({ captureError: (e: unknown) => mockCapture(e) }));
// The Train tab's card is a row whose options open in a sheet (owner's call, 2026-12-03).
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
}));

/** Press Import: on the Train tab's row, in its sheet, which closes before the picker opens. */
const pressImport = async () => {
  const row = screen.queryByRole('button', { name: /^Your training data/ });
  if (row) await fireEvent.press(row);
  await fireEvent.press(screen.getByText('Import a .json file'));
};

const pickIn = async (card: React.ReactElement, text: string | null) => {
  mockPick.mockResolvedValue(text);
  await renderWithProviders(card);
  await pressImport();
};

describe('useJsonImport, through the two JSON data cards', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  it("imports only the training share on the Train tab's card and counts what landed", async () => {
    mockImport.mockReturnValue({ ok: true, rows: 7 });
    await pickIn(<TrainingDataCard userId="u-1" />, '{}');

    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith('Imported 7 rows.'));
    expect(mockImport).toHaveBeenCalledWith('u-1', '{}', TRAINING_TABLES);
  });

  it('names a file with no training in it', async () => {
    mockImport.mockReturnValue({ ok: false, reason: 'empty' });
    await pickIn(<TrainingDataCard userId="u-1" />, '{}');

    await waitFor(() =>
      expect(mockToast.info).toHaveBeenCalledWith('That file has no training data.'),
    );
  });

  it('reads an empty full backup as nothing imported, over every table', async () => {
    mockImport.mockReturnValue({ ok: false, reason: 'empty' });
    await pickIn(<DataCard userId="u-1" />, '{}');

    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith('Imported 0 rows.'));
    expect(mockImport).toHaveBeenCalledWith('u-1', '{}', IMPORT_TABLES);
  });

  it('names an export too new to read, and a file that is none', async () => {
    mockImport.mockReturnValueOnce({ ok: false, reason: 'version' });
    await pickIn(<DataCard userId="u-1" />, '{}');
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith('That export version is not supported.'),
    );

    mockImport.mockReturnValueOnce({ ok: false, reason: 'invalid' });
    await pressImport();
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenLastCalledWith(
        "That file doesn't match the Metri export format.",
      ),
    );
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('reports a write that failed, and a file the device could not read', async () => {
    const broken = new Error('disk full');
    mockImport.mockImplementationOnce(() => {
      throw broken;
    });
    await pickIn(<TrainingDataCard userId="u-1" />, '{}');
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith('The import failed. Nothing was changed.'),
    );
    expect(mockCapture).toHaveBeenCalledWith(broken);

    const unreadable = new Error('cannot read');
    mockPick.mockRejectedValueOnce(unreadable);
    await pressImport();
    await waitFor(() => expect(mockCapture).toHaveBeenCalledWith(unreadable));
    expect(mockToast.error).toHaveBeenLastCalledWith(
      "That file doesn't match the Metri export format.",
    );
  });

  it('does nothing when the picker is closed, or with no lifter yet', async () => {
    await pickIn(<TrainingDataCard userId="u-1" />, null);
    await waitFor(() => expect(mockPick).toHaveBeenCalledTimes(1));

    await pickIn(<DataCard userId="" />, '{}');
    expect(mockPick).toHaveBeenCalledTimes(1);
    expect(mockImport).not.toHaveBeenCalled();
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
  });
});
