import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  recognize: vi.fn(),
  deleted: [] as string[],
  capture: vi.fn(),
}));

vi.mock('expo-mlkit-ocr', () => ({ recognizeText: mocks.recognize }));
vi.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///data/app/cache/' } },
  File: class {
    constructor(readonly uri: string) {}
    exists = true;
    delete() {
      mocks.deleted.push(this.uri);
    }
  },
}));
vi.mock('@/lib/telemetry', () => ({ captureError: mocks.capture }));

const { ocrLines, readLabelPhoto } = await import('./label-ocr');

const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });

/** What `recognizeText` resolves with: one block, a line per row, the words boxed. */
const RESULT = {
  text: 'Por 100 g\nProteínas 6.8 g',
  blocks: [
    {
      text: 'Por 100 g\nProteínas 6.8 g',
      boundingBox: box(40, 100, 400, 80),
      lines: [
        {
          text: 'Por 100 g',
          boundingBox: box(300, 100, 140, 28),
          elements: [
            { text: 'Por', boundingBox: box(300, 100, 40, 28) },
            { text: '100', boundingBox: box(350, 100, 40, 28) },
            { text: 'g', boundingBox: box(400, 100, 14, 28) },
          ],
        },
        {
          text: 'Proteínas 6.8 g',
          boundingBox: box(40, 146, 400, 28),
          // Android reports a box it could not compute as an empty map.
          elements: [
            { text: 'Proteínas', boundingBox: {} },
            { text: '6.8', boundingBox: box(340, 146, 40, 28) },
            { text: 'g', boundingBox: box(390, 146, 14, 28) },
          ],
        },
      ],
    },
  ],
};

describe('label-ocr', () => {
  beforeEach(() => {
    mocks.deleted.length = 0;
    mocks.recognize.mockReset();
    mocks.capture.mockReset();
  });

  it('hands the parser every line with its words, dropping the boxes Android left empty', () => {
    const lines = ocrLines(RESULT as never);
    expect(lines.map((l) => l.text)).toEqual(['Por 100 g', 'Proteínas 6.8 g']);
    expect(lines[1].words?.[0]).toEqual({ text: 'Proteínas', box: undefined });
    expect(lines[1].words?.[1].box).toEqual(box(340, 146, 40, 28));
  });

  it('reads the table, then deletes the photo', async () => {
    mocks.recognize.mockResolvedValue(RESULT);
    const reading = await readLabelPhoto('file:///data/app/cache/Camera/shot.jpg');
    expect(reading.values.protein).toBe(6.8);
    expect(mocks.deleted).toEqual(['file:///data/app/cache/Camera/shot.jpg']);
  });

  it('deletes the photo when the recognizer fails too', async () => {
    mocks.recognize.mockRejectedValue(new Error('RECOGNITION_FAILED'));
    await expect(readLabelPhoto('file:///data/app/cache/ImagePicker/pick.jpeg')).rejects.toThrow();
    expect(mocks.deleted).toEqual(['file:///data/app/cache/ImagePicker/pick.jpeg']);
  });

  it('never deletes a file outside the app cache (a gallery original)', async () => {
    mocks.recognize.mockResolvedValue(RESULT);
    await readLabelPhoto('file:///storage/emulated/0/DCIM/Camera/IMG_1.jpg');
    await readLabelPhoto('content://media/external/images/media/12');
    expect(mocks.deleted).toEqual([]);
  });
});
