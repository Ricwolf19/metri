import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

import { useToast } from '@/components/ui';
import { useT } from '@/i18n';

import { shareFailed, shareFile, type SharedFileKind } from './share-file';
import { captureError } from './telemetry';

/**
 * How every data card's files come in and go out — the full backup on /plan and the
 * Train and Nutrition tabs' own. Files only: a picked document in, a file written to
 * the cache and handed to the OS share sheet out; never pasted text, which no real
 * export fits in.
 */

/** The native picker holds ONE pending pick per process: a second call while it is up
 * rejects ("Different document picking in progress"), which read as a broken file — an
 * error toast and a telemetry report for a double tap. */
let picking = false;

/** One picked file as text, or null when the lifter backed out (or tapped again while the
 * picker was up). Throws when the device cannot read it — a surprise the caller reports. */
export const pickFileText = async (type: string | string[]): Promise<string | null> => {
  if (picking) return null;
  picking = true;
  try {
    const res = await DocumentPicker.getDocumentAsync({ type, copyToCacheDirectory: true });
    const uri = res.assets?.[0]?.uri;
    if (res.canceled || !uri) return null;
    return await FileSystem.readAsStringAsync(uri);
  } finally {
    picking = false;
  }
};

/**
 * A text document as a FILE in the cache directory, never as text: `Share.share`
 * with a `message` put the whole JSON on the Android share sheet as plain
 * text (the `url` is iOS-only there), which is what made a big export hang
 * with no sign of life. Hand the uri to `shareFile`.
 */
export const writeCacheFile = async (fileName: string, text: string): Promise<string> => {
  const uri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(uri, text);
  return uri;
};

/**
 * The job a card hands `useBlockingTask` to send a file out: the overlay covers building
 * and writing it (a failure is reported and toasted), then the share sheet stands on its
 * own. Only a failure is told: nothing confirms a share, because `shared` is no proof one
 * happened — Android resolves it when the chooser is backed out too, so the full backup's
 * "Your data was exported." toast could lie.
 */
export const useShareExport = () => {
  const t = useT();
  const toast = useToast();
  return (write: () => Promise<string>, kind: SharedFileKind, title: string) => async () => {
    let uri: string;
    try {
      uri = await write();
    } catch (e) {
      captureError(e);
      toast.error(t('plan.exportErrFailed'));
      return;
    }
    void shareFile(uri, kind, title).then((outcome) => {
      if (shareFailed(outcome)) toast.error(t('share.failed'));
    });
  };
};
