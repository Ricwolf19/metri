import { captureError } from '@/lib/telemetry';

import { pickFromCamera, pickFromLibrary } from './capture';
import { deletePhotoFiles, persistAvatar } from './media';

/** What became of an avatar change; the profile words it. */
export type AvatarOutcome = 'saved' | 'cancelled' | 'failed';

/**
 * Pick a photo and make it the avatar: the copy is saved before `apply` writes
 * it to the profile, and the old file goes only after that. A picker closed or
 * refused is `cancelled`, an answer; a picker that could not open or a photo
 * that could not be saved is `failed` and reported — the profile once worded it
 * as a camera-access refusal. It never rejects (the profile's dialog would drop
 * the rejection), and a copy the profile never took is removed.
 */
export const replaceAvatar = async (
  source: 'camera' | 'library',
  previous: string | null,
  apply: (uri: string) => void,
): Promise<AvatarOutcome> => {
  let saved: string | null = null;
  try {
    const picked = source === 'camera' ? await pickFromCamera() : await pickFromLibrary();
    if (!picked) return 'cancelled';
    saved = await persistAvatar(picked);
    apply(saved);
  } catch (e) {
    if (saved) deletePhotoFiles(saved);
    captureError(e);
    return 'failed';
  }
  deletePhotoFiles(previous);
  return 'saved';
};
