import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { WEB_URL } from '@/lib/env';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { KnowledgeCheckCard } from './KnowledgeCheckCard';

jest.mock('@/lib/open-external', () => ({
  openExternal: (url: string) => mockOpenExternal(url),
}));

const mockOpenExternal = jest.fn();

describe('KnowledgeCheckCard', () => {
  beforeEach(() => {
    mockOpenExternal.mockClear();
  });
  afterEach(async () => {
    await cleanup();
  });

  it('opens the knowledge check on metrifitness.com', async () => {
    settings.setLocale('en');
    await renderWithProviders(<KnowledgeCheckCard />);
    await fireEvent.press(screen.getByRole('link', { name: /^Knowledge check/ }));
    expect(mockOpenExternal).toHaveBeenCalledWith(`${WEB_URL}/quiz`);
  });

  // Owner's call, 2026-12-01: the roadmap is one tap from the knowledge check.
  it('links the roadmap in the app language', async () => {
    settings.setLocale('en');
    await renderWithProviders(<KnowledgeCheckCard />);
    await fireEvent.press(screen.getByRole('link', { name: /^Your roadmap/ }));
    expect(mockOpenExternal).toHaveBeenCalledWith(`${WEB_URL}/roadmap`);
  });

  it('opens the Spanish roadmap for a Spanish app', async () => {
    settings.setLocale('es');
    await renderWithProviders(<KnowledgeCheckCard />);
    await fireEvent.press(screen.getByRole('link', { name: /^Tu ruta/ }));
    expect(mockOpenExternal).toHaveBeenCalledWith(`${WEB_URL}/es/ruta`);
  });
});
