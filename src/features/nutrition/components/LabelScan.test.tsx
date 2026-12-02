import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { readLabel, type LabelReading } from '../label-parse';
import { LabelScan } from './LabelScan';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
type Permission = { granted: boolean; canAskAgain: boolean };
let mockPermission: Permission = { granted: true, canAskAgain: true };
const mockRequest = jest.fn<() => Promise<Permission>>();
const mockTake = jest.fn<() => Promise<{ uri: string }>>();
// The camera is native: a view that is ready at once and takes the picture it is told to.
jest.mock('expo-camera', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const CameraView = ({
    ref,
    onCameraReady,
  }: {
    ref?: React.Ref<unknown>;
    onCameraReady?: () => void;
  }) => {
    React.useImperativeHandle(ref, () => ({ takePictureAsync: () => mockTake() }));
    React.useEffect(() => onCameraReady?.(), [onCameraReady]);
    return React.createElement(View, { testID: 'label-camera' });
  };
  return { CameraView, useCameraPermissions: () => [mockPermission, mockRequest] };
});
const mockPick = jest.fn<() => Promise<string | null>>();
jest.mock('@/features/photos/capture', () => ({ pickFromLibrary: () => mockPick() }));
jest.mock('@/features/app-lock/lock', () => ({
  keepUnlockedWhile: (work: () => unknown) => work(),
}));
const mockRead = jest.fn<(uri: string) => Promise<LabelReading>>();
jest.mock('../label-ocr', () => ({ readLabelPhoto: (uri: string) => mockRead(uri) }));
// The overlay's frame never comes under Jest: the read runs on the press.
jest.mock('@/lib/useBlockingTask', () => ({
  useBlockingTask: () => ({
    busy: null,
    start: (_kind: string, work: () => void) => work(),
    onShow: () => {},
  }),
}));
const mockCapture = jest.fn();
jest.mock('@/lib/telemetry', () => ({ captureError: (e: unknown) => mockCapture(e) }));

/** A Mexican cookie label with no fiber line. */
const COOKIE = readLabel(
  [
    'Tamaño de la porción 30 g',
    'Por 100 g Por porción',
    'Contenido energético 1966 kJ (470 kcal) 590 kJ (141 kcal)',
    'Proteínas 6.8 g 2.0 g',
    'Grasas totales 23 g 6.9 g',
    'Hidratos de carbono disponibles 59 g 17.7 g',
  ].map((text) => ({ text })),
);

const onRead = jest.fn<(reading: LabelReading) => void>();

describe('LabelScan', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockPermission = { granted: true, canAskAgain: true };
    jest.clearAllMocks();
  });

  it('reads a photo from the gallery, hands it over and says what to check', async () => {
    mockPick.mockResolvedValue('file:///cache/ImagePicker/label.jpeg');
    mockRead.mockResolvedValue(COOKIE);
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));

    await waitFor(() => expect(onRead).toHaveBeenCalledWith(COOKIE));
    expect(mockRead).toHaveBeenCalledWith('file:///cache/ImagePicker/label.jpeg');
    expect(
      screen.getByText(
        'Read from the label: calories, protein, carbs, fat, serving. Check each number against the package before you save.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Not found in the photo: fiber. Type them from the label.'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Scan again' })).toBeTruthy();
    // Its heading was read: the basis is the label's, not a guess.
    expect(screen.queryByText(/shows no “per 100 g” heading/)).toBeNull();
  });

  // A photo that cut off the heading: a lone column was taken as per 100 g, never silently.
  it('says when it took the numbers as per 100 g with no heading to tell it', async () => {
    mockPick.mockResolvedValue('file:///cache/ImagePicker/label.jpeg');
    mockRead.mockResolvedValue(
      readLabel([{ text: 'Contenido energético 141 kcal' }, { text: 'Proteínas 2.0 g' }]),
    );
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));

    await screen.findByText('The photo shows no “per 100 g” heading: check these are per 100 g.');
  });

  it('takes the photo with the camera', async () => {
    mockTake.mockResolvedValue({ uri: 'file:///cache/Camera/shot.jpg' });
    mockRead.mockResolvedValue(COOKIE);
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open the camera' }));
    expect(screen.getByTestId('label-camera')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Take the photo' }));

    await waitFor(() => expect(mockRead).toHaveBeenCalledWith('file:///cache/Camera/shot.jpg'));
    expect(onRead).toHaveBeenCalledWith(COOKIE);
    // The camera closes once the still is taken.
    expect(screen.queryByTestId('label-camera')).toBeNull();
  });

  it('fills nothing from a photo without a table', async () => {
    mockPick.mockResolvedValue('file:///cache/ImagePicker/wall.jpeg');
    mockRead.mockResolvedValue(readLabel([{ text: 'Hecho en México' }]));
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));

    await screen.findByText(
      'No nutrition table found in that photo. Try again closer, straight on and in good light, or type the numbers.',
    );
    expect(onRead).not.toHaveBeenCalled();
  });

  it('says a failed read failed, and reports it', async () => {
    mockPick.mockResolvedValue('file:///cache/ImagePicker/label.jpeg');
    mockRead.mockRejectedValue(new Error('RECOGNITION_FAILED'));
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));

    await screen.findByText("The photo couldn't be read. Try again.");
    expect(mockCapture).toHaveBeenCalledTimes(1);
    expect(onRead).not.toHaveBeenCalled();
  });

  it('reads nothing when the gallery is left without a pick', async () => {
    mockPick.mockResolvedValue(null);
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a photo' }));

    await waitFor(() => expect(mockPick).toHaveBeenCalled());
    expect(mockRead).not.toHaveBeenCalled();
  });

  it('explains the camera and points to settings once access was refused for good', async () => {
    mockPermission = { granted: false, canAskAgain: false };
    await renderWithProviders(<LabelScan onRead={onRead} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open the camera' }));

    expect(
      screen.getByText(
        'metri needs the camera to read the label. The photo is read on this phone and deleted right after.',
      ),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Take the photo' })).toBeDisabled();
    expect(mockRequest).not.toHaveBeenCalled();
  });
});
