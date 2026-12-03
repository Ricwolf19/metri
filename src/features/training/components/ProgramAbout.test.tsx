import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ProgramAbout } from './ProgramAbout';

describe('ProgramAbout', () => {
  beforeEach(() => {
    settings.setLocale('en');
  });
  afterEach(async () => {
    await cleanup();
  });

  // Owner's call, 2026-12-02: a short lead and the facts, the rest on demand.
  it('leads a preset with its facts and keeps the rest behind Read more', async () => {
    await renderWithProviders(<ProgramAbout programId="metri-home-3" lead="Short lead." />);
    expect(screen.getByText('Short lead.')).toBeTruthy();
    expect(screen.getByText('3 days a week')).toBeTruthy();
    expect(screen.getByText('12 weeks')).toBeTruthy();
    expect(screen.queryByTestId('program-more')).toBeNull();

    // Owner's call, 2026-12-03: a toggle, never a link — the home plans' guide link sits under it.
    expect(screen.queryByRole('link', { name: 'Read more' })).toBeNull();
    const more = screen.getByRole('button', { name: 'Read more' });
    expect(more.props.accessibilityState?.expanded).toBe(false);
    await fireEvent.press(more);
    expect(
      screen.getByRole('button', { name: 'Read less' }).props.accessibilityState?.expanded,
    ).toBe(true);
    expect(screen.getByRole('header', { name: "Who it's for" })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'What you need' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'How it runs' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Said plainly' })).toBeTruthy();
    expect(screen.getByText('Every working set goes to failure.')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Read less' }));
    expect(screen.queryByTestId('program-more')).toBeNull();
  });

  it('has nothing to say plainly for a gym plan', async () => {
    await renderWithProviders(<ProgramAbout programId="metri-foundations" lead="Lead." />);
    await fireEvent.press(screen.getByRole('button', { name: 'Read more' }));
    expect(screen.getByRole('header', { name: 'How it runs' })).toBeTruthy();
    expect(screen.queryByRole('header', { name: 'Said plainly' })).toBeNull();
  });

  it('speaks Spanish', async () => {
    settings.setLocale('es');
    await renderWithProviders(<ProgramAbout programId="metri-progression" lead="Guía." />);
    expect(screen.getByText('4 días por semana')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Leer más' }));
    expect(screen.getByRole('header', { name: 'Para quién es' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Cómo funciona' })).toBeTruthy();
  });

  // The lifter's own description is theirs: whole, with no facts and no parts.
  it('shows a program of the lifter’s own whole, with nothing to expand', async () => {
    await renderWithProviders(<ProgramAbout programId="mine" lead="My own plan, my words." />);
    expect(screen.getByText('My own plan, my words.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Read more' })).toBeNull();
  });
});
