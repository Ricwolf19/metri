import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { DialogProvider } from '@/components/ui';
import type { Routine, UserProgram } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { RecoveryWarning } from './recovery-warning';
import { useStartSplit } from './useStartSplit';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be captured.
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: () => {} }),
}));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/lib/telemetry', () => ({ captureError: () => {} }));
let mockWarning: RecoveryWarning | null = null;
jest.mock('./recovery.repo', () => ({ recoveryWarningFor: () => mockWarning }));
jest.mock('./session.repo', () => ({ startWorkout: () => ({ id: 'log' }) }));
jest.mock('./enroll', () => ({ setEnrollmentPosition: () => {} }));

const ENROLLMENT = { id: 'up1', currentRoutineId: 'r', currentWeek: 1 } as UserProgram;
const ROUTINE = { id: 'r' } as Routine;

/** A screen with one Start, as the Train tab and Home use the hook. */
const Harness = ({ onGo }: { onGo: () => void }) => {
  const starter = useStartSplit('u1');
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => starter.start(ENROLLMENT, ROUTINE, 'upper-b', { onGo })}
      >
        <Text>Go</Text>
      </Pressable>
      <Text>{starter.starting ? 'starting' : 'idle'}</Text>
    </>
  );
};

const open = (onGo: () => void) =>
  renderWithProviders(
    <DialogProvider>
      <Harness onGo={onGo} />
    </DialogProvider>,
  );

describe('useStartSplit', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockWarning = null;
  });
  afterEach(async () => {
    await cleanup();
  });

  it('starts at once when the muscles have rested', async () => {
    const onGo = jest.fn();
    await open(onGo);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onGo).toHaveBeenCalledTimes(1);
    expect(screen.getByText('starting')).toBeTruthy();
    expect(screen.queryByText('Train the same muscles again?')).toBeNull();
  });

  // Owner's request, 2026-12-03: the lifter can still do it, but with a warning.
  it('asks first when they have not, and starts anyway on the lifter’s word', async () => {
    mockWarning = { kind: 'overlap', daysAgo: 1, shared: ['chest', 'lats'] };
    const onGo = jest.fn();
    await open(onGo);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByText('Train the same muscles again?')).toBeTruthy();
    expect(screen.getByText(/you trained yesterday: chest, lats\./)).toBeTruthy();
    expect(onGo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Start anyway' }));
    expect(onGo).toHaveBeenCalledTimes(1);
    expect(screen.getByText('starting')).toBeTruthy();
  });

  it('never blocks: Cancel only leaves things as they were', async () => {
    mockWarning = { kind: 'fullBody', daysAgo: 0, shared: ['quads'] };
    const onGo = jest.fn();
    await open(onGo);
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onGo).not.toHaveBeenCalled();
    expect(screen.getByText('idle')).toBeTruthy();
  });
});
