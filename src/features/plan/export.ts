import * as FileSystem from 'expo-file-system/legacy';

import { localDateKey } from '@/features/training/dates';

import { buildExport, type ExportScope } from './export-data';

/** The file's name says what it holds: `metri-export-…` is the full backup, a module's
 * share is named after the module. */
const STEM: Record<ExportScope, string> = {
  all: 'metri-export',
  training: 'metri-training',
  food: 'metri-food',
};

export const exportFileName = (
  scope: ExportScope,
  extension: 'json' | 'csv',
  date = new Date(),
): string => `${STEM[scope]}-${localDateKey(date)}.${extension}`;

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

/** The export (everything, or one module's share) as a .json file. Building the document is
 * synchronous — run it behind `<BlockingOverlay>`; a failure arrives as a rejection. */
export const writeExportFile = async (
  userId: string,
  scope: ExportScope = 'all',
): Promise<string> =>
  writeCacheFile(exportFileName(scope, 'json'), JSON.stringify(buildExport(userId, scope)));
