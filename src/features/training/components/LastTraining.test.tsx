import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import type { SetLog } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { PreviousSession } from '../session.repo';
import { LastTraining } from './LastTraining';

const logged: SetLog = {
  id: 's1',
  workoutLogId: 'l1',
  exerciseId: 'bench',
  setNumber: 1,
  weightKg: 80,
  reps: 8,
  rpe: null,
  rir: 2,
  isWarmup: false,
  isFailure: false,
  notes: null,
  restBeforeSeconds: null,
  load: null,
  createdAt: new Date(2026, 10, 20, 18, 30),
  updatedAt: null,
};

const previous = (
  otherPhase: PreviousSession['otherPhase'],
  otherProgram = false,
): PreviousSession => ({
  logId: 'l1',
  finishedAt: new Date(2026, 10, 20, 19, 0),
  sets: [logged],
  otherProgram,
  otherPhase,
});

describe('LastTraining', () => {
  it('names the phase the sets come from when it is not the session’s own', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LastTraining
        previous={previous({ name: 'Phase 2 — Sides A/B/C', orderIndex: 2 })}
        unit="kg"
        effortMode="rir"
      />,
    );
    expect(screen.getByText(/^Last training · Phase 2 — Sides A\/B\/C · \S/)).toBeTruthy();
  });

  it('an unnamed phase reads as its slot, in either language', async () => {
    settings.setLocale('es');
    await renderWithProviders(
      <LastTraining previous={previous({ name: '', orderIndex: 0 })} unit="kg" effortMode="rir" />,
    );
    expect(screen.getByText(/^Último entreno · fase-1 · \S/)).toBeTruthy();
  });

  // Another plan's "Phase 3" read as this plan's phase 3: from another enrollment
  // (another program, or an earlier run of this one) the caption says only that
  // the plan was a previous one, in either language.
  it('says previous plan, never that plan’s phase', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LastTraining previous={previous(null, true)} unit="kg" effortMode="rir" />,
    );
    expect(screen.getByText(/^Last training · previous plan · [^·]+$/)).toBeTruthy();
  });

  it('says plan anterior in Spanish', async () => {
    settings.setLocale('es');
    await renderWithProviders(
      <LastTraining previous={previous(null, true)} unit="kg" effortMode="rir" />,
    );
    expect(screen.getByText(/^Último entreno · plan anterior · [^·]+$/)).toBeTruthy();
  });

  it('from the session’s own phase it says only when', async () => {
    settings.setLocale('en');
    await renderWithProviders(
      <LastTraining previous={previous(null)} unit="kg" effortMode="rir" />,
    );
    // "Last training · <date>": one separator, no phase between.
    expect(screen.getByText(/^Last training · [^·]+$/)).toBeTruthy();
  });
});
