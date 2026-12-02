import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { AiPromptCard } from './AiPromptCard';

const mockCopy = jest.fn<(text: string) => Promise<boolean>>();
jest.mock('expo-clipboard', () => ({ setStringAsync: (text: string) => mockCopy(text) }));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
}));

const card = (
  <AiPromptCard
    tell="Tell it what you ate."
    bring="Import the file it writes."
    prompt={(locale) => `prompt in ${locale}`}
  />
);

describe('AiPromptCard', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
    mockCopy.mockResolvedValue(true);
  });

  // Owner's call, 2026-12-02: three things to do, in order, rather than one paragraph.
  it('reads as three numbered steps, each spoken with its number', async () => {
    await renderWithProviders(card);
    expect(screen.getByLabelText(/^Step 1: Copy the prompt\./)).toBeTruthy();
    expect(screen.getByLabelText('Step 2: Tell it what you ate.')).toBeTruthy();
    expect(screen.getByLabelText('Step 3: Import the file it writes.')).toBeTruthy();
  });

  it("copies the prompt in the app's language and says it is on the clipboard", async () => {
    settings.setLocale('es');
    await renderWithProviders(card);
    await fireEvent.press(screen.getByRole('button', { name: 'Copiar el prompt de IA' }));
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledTimes(1));
    expect(mockCopy).toHaveBeenCalledWith('prompt in es');
  });

  // A module with a second prompt (Nutrition's foods and recipes) names it apart from the first.
  it("heads a module's second prompt with its own title and lead", async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <AiPromptCard
        title="Your foods and recipes, with AI"
        lead="A recipe in, a file out."
        tell="Paste your recipe."
        bring="Import the file it writes."
        prompt={() => 'foods prompt'}
      />,
    );
    expect(screen.getByText('Your foods and recipes, with AI')).toBeTruthy();
    expect(screen.getByText('A recipe in, a file out.')).toBeTruthy();
    expect(screen.queryByText('Fill it with AI')).toBeNull();
  });
});
