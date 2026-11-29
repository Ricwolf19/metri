import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import type { ShareOutcome } from '@/lib/share-file';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { DataCard } from './DataCard';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockShare = jest.fn<(uri: string) => Promise<ShareOutcome>>();
jest.mock('@/lib/share-file', () => ({
  ...jest.requireActual<object>('@/lib/share-file'),
  shareFile: (uri: string) => mockShare(uri),
}));
// The database stays out: the backup is a file already written, and nothing is imported.
jest.mock('./export', () => ({ writeExportFile: async () => 'file:///cache/metri-export.json' }));
jest.mock('./import', () => ({ importJsonText: jest.fn() }));
// The overlay's frame never comes under Jest: the card's work runs on the press.
jest.mock('@/lib/useBlockingTask', () => ({
  useBlockingTask: () => ({
    busy: null,
    start: (_kind: string, work: () => void) => work(),
    onShow: () => {},
  }),
}));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
}));

/** Export, then let the share sheet's answer land. */
const exportWith = async (outcome: ShareOutcome) => {
  mockShare.mockResolvedValue(outcome);
  await renderWithProviders(<DataCard userId="u-1" />);
  await fireEvent.press(screen.getByText('Export my data'));
  await waitFor(() => expect(mockShare).toHaveBeenCalledWith('file:///cache/metri-export.json'));
  await mockShare.mock.results[0]?.value;
};

describe('DataCard — the full backup out', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Android resolves the share when the chooser is backed out too: "Your data was
  // exported." showed over an export that went nowhere.
  it('confirms nothing once the share sheet closes', async () => {
    await exportWith('shared');
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it('still says so when the sheet could not open', async () => {
    await exportWith('unavailable');
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith('Could not share right now.'));
  });
});
