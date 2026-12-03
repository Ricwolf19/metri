/**
 * The index maths behind dragging a row or a chip to a new place
 * (`ReorderList`, the session's chip strip) and the screen reader's one-step
 * moves on the same items. The drag itself — the lift, the rows making room,
 * the phantom slot, the drop — is `react-native-reorderable-list`'s; what it
 * reports is a `from` → `to` pair, applied here.
 */

/**
 * `items` with the one at `from` taken out and put back at `to`, both read in
 * the list as it was: `to` is where the item ends up. A copy, even when
 * nothing moves; an index outside the list leaves the order as it was.
 */
export const moveItem = <T>(items: readonly T[], from: number, to: number): T[] => {
  const next = [...items];
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) {
    return next;
  }
  const [moving] = next.splice(from, 1);
  next.splice(to, 0, moving);
  return next;
};

/**
 * Where a screen reader's "move up / earlier" and "move down / later" take
 * item `index` of `count`, one place each way; null at an end, where that move
 * is not offered at all.
 */
export const stepTargets = (
  index: number,
  count: number,
): { earlier: number | null; later: number | null } => ({
  earlier: index > 0 && index < count ? index - 1 : null,
  later: index >= 0 && index < count - 1 ? index + 1 : null,
});

/** Whether two id lists hold the same ids in the same order. */
export const sameOrder = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * A drop the list shows before its live source has caught up: the order the
 * source held when the item was let go (`before`) and the order it was dropped
 * into (`after`).
 */
export type PendingDrop = { before: readonly string[]; after: readonly string[] };

/**
 * Whether a drop still has to stand in for the source: only while the source
 * holds exactly the order it had at the drop. Once it changes — to the dropped
 * order, or to anything else (an exercise added, a set moving one up) — the
 * source is the truth again. Without the stand-in, the dropped item jumped back
 * to its old place for the frame between the drop and the live query's answer.
 */
export const dropPending = (source: readonly string[], pending: PendingDrop | null): boolean =>
  pending != null && sameOrder(source, pending.before);

/** The order to draw: the drop while it is pending, else the source's. */
export const shownOrder = (
  source: readonly string[],
  pending: PendingDrop | null,
): readonly string[] => (pending && dropPending(source, pending) ? pending.after : source);

/**
 * The scroll offset that puts content x `x` in the middle of a `frame` wide
 * window over `content`, kept inside the scroll range — how a strip keeps the
 * chip in view centred.
 */
export const centredOffset = (x: number, frame: number, content: number): number =>
  Math.max(0, Math.min(content - frame, x - frame / 2));

/**
 * The content x of the middle of item `index` in a row of items laid out one
 * after another from `start`, each as wide as `widths` says (a width not yet
 * measured counts as 0).
 */
export const itemCentre = (
  start: number,
  widths: readonly (number | undefined)[],
  index: number,
): number => {
  let x = start;
  for (let i = 0; i < index; i++) x += widths[i] ?? 0;
  return x + (widths[index] ?? 0) / 2;
};
