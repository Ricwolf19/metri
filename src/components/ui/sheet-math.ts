/**
 * Pure geometry for `<Sheet>`: height stops and the keyboard terms. Kept out of
 * the component so the arithmetic that drives the worklet is unit-tested. The
 * keyboard helpers carry the `'worklet'` directive because `useAnimatedStyle`
 * calls them on the UI thread; under Node the directive is an inert string.
 */

export type Bounds = { min: number; max: number; stops: number[] };

/** Content-sized sheets show ALL of their content up to this share of the
 * screen, then scroll. Capping them at half hid a form's own action buttons
 * below the fold on first open (the plate calculator's Cancel / Apply). */
export const FIT_CAP = 0.92;

/** The least height the keyboard may squeeze a sheet to: the header plus a
 * couple of rows, so a field stays reachable above a tall keyboard. */
export const MIN_LIMIT = 160;

/** A snap point as a 0.2–1 share of the window ('55%' → 0.55). */
export const pct = (stop: string): number => Math.min(1, Math.max(0.2, parseFloat(stop) / 100));

/**
 * The height stops. `snapPoints` gives them explicitly; otherwise it is the fit
 * cap alone (one stop: the sheet already hugs its content up to it).
 *
 * Taller stops are only offered once the content is known to overflow the
 * first one: the sheet sizes to its content, so on a short list growing would
 * stretch nothing. Gating here is what keeps the header's chevron honest — it
 * shows only when there is something to grow into.
 *
 * The top stop of a sheet that can grow is FULL height, `ceiling` (the status
 * bar's edge), whatever percentage the caller wrote for it: the chevron's ^
 * means "full screen" on every sheet (owner's call, 2026-12-02).
 */
export const computeStops = (
  snapPoints: string[] | undefined,
  windowHeight: number,
  expandable: boolean,
  overflows: boolean,
  ceiling: number,
): Bounds => {
  const cap = (px: number) => Math.min(px, ceiling);
  const stops = snapPoints
    ? [...new Set(snapPoints.map((s) => cap(Math.round(windowHeight * pct(s)))))].sort(
        (a, b) => a - b,
      )
    : [cap(Math.round(windowHeight * FIT_CAP))];
  const min = stops[0];
  if (!expandable || !overflows || stops.length < 2) return { min, max: min, stops: [min] };
  return { min, max: ceiling, stops: [...stops.slice(0, -1), ceiling] };
};

/**
 * Where the header's chevron sends the sheet: down to the first stop from the
 * upper half of its range, else up to full height. Read from where the sheet
 * IS, so a drag on the header that left it anywhere still toggles the right way.
 */
export const toggleTarget = (limit: number, { min, max }: Bounds): number => {
  'worklet';
  return limit > (min + max) / 2 ? min : max;
};

/** Whether a resting height reads as expanded — the chevron then points down. */
export const isExpanded = (limit: number, { min, max }: Bounds): boolean => {
  'worklet';
  return max > min && limit > (min + max) / 2;
};

/** The stop nearest a height: where a drag on the header comes to rest. */
export const nearestStop = (height: number, stops: number[]): number => {
  'worklet';
  let target = stops[0];
  for (const s of stops) if (Math.abs(s - height) < Math.abs(target - height)) target = s;
  return target;
};

/**
 * The sheet's max height with the keyboard up. `kb` is keyboard-controller's
 * `height`: 0 when closed, NEGATIVE (minus the keyboard's height) while open.
 * The sheet rides the keyboard at its own limit while that still fits under
 * `ceiling` (the full-height cap) and shrinks only past it: taking the whole
 * keyboard off every limit squeezed the spotlight's 60 % sheet to the floor,
 * one result under its search, with half the screen free above. The floor
 * keeps a field reachable over a tall keyboard.
 */
export const keyboardLimit = (limit: number, kb: number, ceiling: number): number => {
  'worklet';
  return Math.max(MIN_LIMIT, Math.min(limit, ceiling + kb));
};

/**
 * The sheet's size: `maxHeight` alone hugs the content up to the cap. A `fill`
 * sheet takes the cap as its HEIGHT too, for a body with no height of its own —
 * a virtualized list fills whatever room it is given, so in a content-sized
 * sheet it got none and the sheet opened as its header alone. Both shrink with
 * the keyboard (`keyboardLimit`).
 */
export const sheetSize = (
  limit: number,
  kb: number,
  ceiling: number,
  fill: boolean,
): { maxHeight: number; height?: number } => {
  'worklet';
  const cap = keyboardLimit(limit, kb, ceiling);
  return fill ? { maxHeight: cap, height: cap } : { maxHeight: cap };
};

/**
 * How much of the sheet's bottom safe-area padding sits under the keyboard
 * right now: all of it once the keyboard is up, since `keyboardLift` tucks the
 * padding behind it. A list that runs through that padding keeps its bottom
 * fade this far up, at the keyboard's edge.
 */
export const keyboardCover = (bottomInset: number, progress: number): number => {
  'worklet';
  return bottomInset * progress;
};

/**
 * The sheet's translateY with the keyboard up: the rise/fall `offset` plus the
 * keyboard lift. The sheet pads its own `bottomInset` for the nav bar; once the
 * keyboard covers that area the padding is dead space, so `progress` (0..1)
 * cancels it as the keyboard comes up.
 */
export const keyboardLift = (
  offset: number,
  kb: number,
  bottomInset: number,
  progress: number,
): number => {
  'worklet';
  return offset + kb + keyboardCover(bottomInset, progress);
};

/**
 * The sheet's translateY before the keyboard: `shown` (0 closed … 1 open)
 * slides it over `travel`, its height CAP — the sheet can never be taller, so
 * 0 is fully below the edge whatever the content and nothing waits on a
 * measurement — and `drag` adds the finger's pull below the smallest stop.
 */
export const sheetTranslate = (shown: number, travel: number, drag: number): number => {
  'worklet';
  return (1 - shown) * travel + drag;
};

/**
 * The scrim's opacity: it follows the rise/fall alone, fading further as a
 * drag pulls the sheet away. It used to divide the slide by the MEASURED
 * height, which lands a frame after mount, so every first open dimmed,
 * cleared and dimmed again.
 */
export const scrimOpacity = (shown: number, drag: number, height: number, max: number): number => {
  'worklet';
  const pulled = height > 0 ? Math.min(1, Math.max(0, drag) / height) : 0;
  return max * shown * (1 - pulled);
};
