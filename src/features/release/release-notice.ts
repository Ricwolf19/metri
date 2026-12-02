import type { UpdateKind } from './update-kind';
import { isNewerVersion } from './version';

/**
 * Whether `version` has not been announced yet, given the last version that
 * was: never the same one twice, and never one older than it (a server rolled
 * back below the last announcement stays quiet).
 */
export const isUnannounced = (version: string, lastVersion: string | null): boolean =>
  lastVersion !== version &&
  // An unreadable stored value (older build, corruption) must not mute every future release.
  (lastVersion === null || !isNewerVersion(version, lastVersion));

/**
 * Whether a discovered release earns the one system notification it is
 * allowed: only an update this install can act on, and only a version newer
 * than the last one announced — so the daily check never repeats itself.
 */
export const shouldNotifyRelease = ({
  kind,
  version,
  notifiedVersion,
}: {
  kind: UpdateKind;
  version: string;
  notifiedVersion: string | null;
}): boolean => kind !== 'none' && isUnannounced(version, notifiedVersion);
