import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { NearbyLinks } from './NearbyLinks';

jest.mock('@/lib/open-external', () => ({
  openExternal: (url: string) => mockOpenExternal(url),
}));

const mockOpenExternal = jest.fn();

describe('NearbyLinks', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockOpenExternal.mockClear();
  });
  afterEach(async () => {
    await cleanup();
  });

  it('draws one link per place, named in the app language', async () => {
    await renderWithProviders(<NearbyLinks places={['gym', 'sporting-goods']} />);
    expect(screen.getByText('Near you')).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Gyms' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sporting goods stores' })).toBeTruthy();
    // Whose results they are, said under the links.
    expect(screen.getByText(/metri doesn't see or store your location/)).toBeTruthy();
  });

  it('opens the Maps search for the place pressed, and only through openExternal', async () => {
    await renderWithProviders(<NearbyLinks places={['nutritionist']} />);
    await fireEvent.press(screen.getByRole('link', { name: 'Dietitians' }));
    expect(mockOpenExternal).toHaveBeenCalledWith(
      'https://www.google.com/maps/search/?api=1&query=registered%20dietitian%20near%20me',
    );
  });

  it('searches in Spanish when the app is in Spanish', async () => {
    settings.setLocale('es');
    await renderWithProviders(<NearbyLinks places={['gym']} />);
    await fireEvent.press(screen.getByRole('link', { name: 'Gimnasios' }));
    expect(mockOpenExternal).toHaveBeenCalledWith(
      'https://www.google.com/maps/search/?api=1&query=gimnasios%20cerca%20de%20m%C3%AD',
    );
  });

  it('renders nothing for an empty list', async () => {
    await renderWithProviders(<NearbyLinks places={[]} />);
    expect(screen.queryByText('Near you')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});
