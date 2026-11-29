import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { ExerciseNote } from './ExerciseNote';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockSave = jest.fn();
jest.mock('../exercise-notes.repo', () => ({
  exerciseNoteQuery: () => ({}),
  saveExerciseNote: (...args: unknown[]) => mockSave(...args),
}));
jest.mock('@/db/useLiveQuery', () => ({
  useLiveQuery: () => ({ data: [{ note: 'Straps over 140' }] }),
}));
jest.mock('@/lib/telemetry', () => ({ captureError: jest.fn() }));

describe('ExerciseNote', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // The saved note is on screen the moment the editor closes: a toast over it was
  // noise (owner's call). The render has no toast provider, so a toast throws here.
  it('saves the note and only announces it', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await renderWithProviders(<ExerciseNote userId="u1" exerciseId="deadlift" editing />);

    await fireEvent.changeText(screen.getByLabelText('My note'), 'Straps from 120');
    await fireEvent.press(screen.getByText('Save'));

    await waitFor(() => expect(mockSave).toHaveBeenCalledWith('u1', 'deadlift', 'Straps from 120'));
    expect(announce).toHaveBeenCalledWith('Note saved');
  });
});
