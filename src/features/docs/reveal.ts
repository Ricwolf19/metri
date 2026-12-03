/**
 * Quiet time after the last piece of a body lays out before it is shown. The
 * native markdown text lays out first and draws a beat later (Android renders
 * each block's spans on a background thread and posts them; iOS keeps the text
 * view hidden until its attributed string is in), and a block whose drawn
 * height differs from its measured one lays out again: every layout restarts
 * the wait, so the body is shown once nothing has moved for this long.
 */
export const SETTLE_MS = 150;

/**
 * The longest a reader waits behind the skeleton, from the page's mount,
 * whatever is still laying out (owner's call, 2026-12-03: "be forgiving"): a
 * slow phone sees the rest arrive in place rather than a skeleton that stays.
 */
export const REVEAL_CAP_MS = 1500;

export type Reveal = {
  /** A piece reported a layout (its first, or a later one when it moved). */
  laidOut: (index: number) => void;
  /** The screen left: nothing fires any more. */
  dispose: () => void;
};

/**
 * When a body cut in `count` pieces is ready to show, in one piece: every piece
 * has laid out and none has moved for `settleMs`, or `capMs` have passed since
 * it started. `show` runs once; an empty body shows at once.
 */
export const makeReveal = (
  count: number,
  show: () => void,
  { settleMs = SETTLE_MS, capMs = REVEAL_CAP_MS } = {},
): Reveal => {
  const seen = new Set<number>();
  let done = false;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  let cap: ReturnType<typeof setTimeout> | undefined;

  const stop = () => {
    done = true;
    clearTimeout(quiet);
    clearTimeout(cap);
  };
  const finish = () => {
    if (done) return;
    stop();
    show();
  };

  if (count <= 0) finish();
  else cap = setTimeout(finish, capMs);

  return {
    laidOut: (index) => {
      if (done) return;
      seen.add(index);
      if (seen.size < count) return;
      clearTimeout(quiet);
      quiet = setTimeout(finish, settleMs);
    },
    dispose: stop,
  };
};
