import { File, Paths } from 'expo-file-system';
import { recognizeText, type RecognitionResult } from 'expo-mlkit-ocr';

import { captureError } from '@/lib/telemetry';

import { readLabel, type LabelReading, type OcrBox, type OcrLine } from './label-parse';

/**
 * The label scan's one native step: Google ML Kit's text recognition with its Latin model
 * BUNDLED in the APK (`expo-mlkit-ocr`), so it reads offline from the first scan, on a phone
 * without Google Play services too; iOS runs Apple's Vision (`iosEngine: "vision"` in
 * app.json). The photo is read on the phone and deleted right after, read or not: nothing is
 * kept and nothing leaves the device.
 */

/** Android reports a missing box as `{}`. */
const boxOf = (b: Partial<OcrBox> | undefined): OcrBox | undefined =>
  b && [b.x, b.y, b.width, b.height].every((n) => typeof n === 'number')
    ? (b as OcrBox)
    : undefined;

/** The recognizer's blocks as the parser's lines, each with its words and their boxes. */
export const ocrLines = (result: RecognitionResult): OcrLine[] =>
  result.blocks.flatMap((block) =>
    block.lines.map((line) => ({
      text: line.text,
      box: boxOf(line.boundingBox),
      words: line.elements.map((e) => ({ text: e.text, box: boxOf(e.boundingBox) })),
    })),
  );

/**
 * Delete the photo the scan read: the camera's still, or the copy the photo picker made.
 * Only ever a file in metri's own cache — a picked photo's original stays in the gallery.
 */
const discard = (uri: string): void => {
  if (!uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (e) {
    // The privacy copy promises the photo is gone: a failure here is a surprise.
    captureError(e);
  }
};

/** Read a nutrition table from a photo, then delete the photo. */
export const readLabelPhoto = async (uri: string): Promise<LabelReading> => {
  try {
    return readLabel(ocrLines(await recognizeText(uri)));
  } finally {
    discard(uri);
  }
};
