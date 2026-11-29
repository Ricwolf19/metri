import { beforeEach, describe, expect, it, vi } from 'vitest';

// The pickers and the image pipeline are the native side; this is the order of
// the writes and what each outcome is called.
const picked = vi.fn<() => Promise<string | null>>();
const persisted = vi.fn<(src: string) => Promise<string>>();
const deleted = vi.fn();
const reported = vi.fn();
vi.mock('./capture', () => ({ pickFromCamera: () => picked(), pickFromLibrary: () => picked() }));
vi.mock('./media', () => ({
  persistAvatar: (src: string) => persisted(src),
  deletePhotoFiles: (...uris: unknown[]) => deleted(...uris),
}));
vi.mock('@/lib/telemetry', () => ({ captureError: (e: unknown) => reported(e) }));

const { replaceAvatar } = await import('./avatar');

describe('replaceAvatar', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves the new photo onto the profile, then removes the old file', async () => {
    picked.mockResolvedValue('file:///cache/pick.jpg');
    persisted.mockResolvedValue('file:///docs/progress/avatar-1.jpg');
    const apply = vi.fn();

    expect(await replaceAvatar('library', 'file:///docs/progress/avatar-0.jpg', apply)).toBe(
      'saved',
    );
    expect(persisted).toHaveBeenCalledWith('file:///cache/pick.jpg');
    expect(apply).toHaveBeenCalledWith('file:///docs/progress/avatar-1.jpg');
    expect(deleted).toHaveBeenCalledWith('file:///docs/progress/avatar-0.jpg');
  });

  it('treats a closed or refused picker as an answer, not a failure', async () => {
    picked.mockResolvedValue(null);
    const apply = vi.fn();

    expect(await replaceAvatar('camera', null, apply)).toBe('cancelled');
    expect(apply).not.toHaveBeenCalled();
    expect(reported).not.toHaveBeenCalled();
  });

  // The profile showed "Allow camera / photo access in system settings" for this:
  // a photo that could not be saved is a failure, reported, and the old one stays.
  it('reports a photo that could not be saved and keeps the old one', async () => {
    picked.mockResolvedValue('file:///cache/pick.jpg');
    const broken = new Error('cannot decode');
    persisted.mockRejectedValue(broken);
    const apply = vi.fn();

    expect(await replaceAvatar('library', 'file:///docs/progress/avatar-0.jpg', apply)).toBe(
      'failed',
    );
    expect(reported).toHaveBeenCalledWith(broken);
    expect(apply).not.toHaveBeenCalled();
    expect(deleted).not.toHaveBeenCalled();
  });
});
