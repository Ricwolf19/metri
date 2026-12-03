import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { DueItem } from '../due';
import { BodyDueCard } from './BodyDueCard';

const onWeighIn = jest.fn();
const onCheckIn = jest.fn();

const show = (items: DueItem[]) =>
  renderWithProviders(<BodyDueCard items={items} onWeighIn={onWeighIn} onCheckIn={onCheckIn} />);

describe("Metrics' weigh-in and check-in", () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-03: where each stands, in words, with the last reading and the next day.
  it('says where each stands, its last reading and the next day asked for', async () => {
    await show([
      {
        kind: 'weighIn',
        status: { state: 'overdue', last: '2026-11-30', since: '2026-12-02', next: '2026-12-04' },
      },
      {
        kind: 'checkIn',
        status: { state: 'ok', last: '2026-12-01', since: null, next: '2026-12-07' },
      },
    ]);
    expect(screen.getByText(/^Overdue since /)).toBeTruthy();
    expect(screen.getByText('Up to date')).toBeTruthy();
    expect(screen.getByText(/^Last: .+ · Next: /)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Weigh in' }));
    expect(onWeighIn).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Check in' }));
    expect(onCheckIn).toHaveBeenCalledTimes(1);
  });

  it('says when nothing was ever logged, and when no reminder asks for it', async () => {
    await show([
      { kind: 'weighIn', status: { state: 'due', last: null, since: null, next: '2026-12-04' } },
      { kind: 'checkIn', status: { state: 'off', last: '2026-11-01', since: null, next: null } },
    ]);
    expect(screen.getByText('None logged yet')).toBeTruthy();
    expect(screen.getByText('No reminder set')).toBeTruthy();
    expect(screen.getByText(/^Last: /)).toBeTruthy();
  });

  it('reads in Spanish', async () => {
    settings.setLocale('es');
    await show([
      {
        kind: 'weighIn',
        status: { state: 'due', last: '2026-12-01', since: '2026-12-02', next: null },
      },
      {
        kind: 'checkIn',
        status: { state: 'ok', last: '2026-12-01', since: null, next: '2026-12-07' },
      },
    ]);
    expect(screen.getByText('Toca hoy')).toBeTruthy();
    expect(screen.getByText('Al día')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pesarme' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hacer check-in' })).toBeTruthy();
  });
});
