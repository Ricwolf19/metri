import { describe, expect, it, vi } from 'vitest';

import { anySheetOpen, holdSheetOpen } from '@/components/ui/sheet-open';

import { whenNoSheet } from './sheet-job';

describe('whenNoSheet', () => {
  it('runs at once when no sheet is up', () => {
    const job = vi.fn();
    whenNoSheet(job);
    expect(job).toHaveBeenCalledTimes(1);
  });

  // The data sheet's option: its toast and its overlay come once the sheet is gone.
  it('waits until the last sheet is gone, then runs once', () => {
    const job = vi.fn();
    const sheet = holdSheetOpen();
    const picker = holdSheetOpen();
    whenNoSheet(job);
    expect(job).not.toHaveBeenCalled();

    sheet();
    expect(job).not.toHaveBeenCalled();
    picker();
    expect(job).toHaveBeenCalledTimes(1);

    // A later sheet coming and going does not run it again.
    holdSheetOpen()();
    expect(job).toHaveBeenCalledTimes(1);
    expect(anySheetOpen()).toBe(false);
  });

  it('reads the count it is given', () => {
    let open = true;
    let listener = () => {};
    const stop = vi.fn();
    const job = vi.fn();
    whenNoSheet(
      job,
      () => open,
      (next) => {
        listener = next;
        return stop;
      },
    );
    listener();
    expect(job).not.toHaveBeenCalled();
    open = false;
    listener();
    expect(job).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
