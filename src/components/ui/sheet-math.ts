/**
 * Pure geometry for `<Sheet>`: height stops, the full-screen stop and the
 * keyboard terms. Kept out of the component so the arithmetic that drives the
 * worklet is unit-tested. The helpers the worklets call carry the `'worklet'`
 * directive because `useAnimatedStyle` and the pan run them on the UI thread;
 * under Node the directive is an inert string.
 */

/**
 * The screen a sheet rises over: its whole `height` and the status bar's
 * `top` inset. A sheet's content never goes above `height - top` (its
 * ceiling); only the full stop's surface runs on under the status bar.
 */
export type SheetFrame = { height: number; top: number };

export type Bounds = {
  /** The first stop: where a sheet rests unless it opened full, and the least it shrinks to. */
  min: number;
  /** The top stop: `full` once the sheet can grow, else `min`. */
  max: number;
  /** Every resting height, smallest first. */
  stops: number[];
  /** The whole screen: the full stop, where the sheet reads as a screen of its own. */
  full: number;
  /** The height a sheet rises at: its first stop, or `full` for an `openFull` sheet. */
  open: number;
};

/** Content-sized sheets show ALL of their content up to this share of the
 * screen before they offer the full stop. Capping them at half hid a form's own
 * action buttons below the fold on first open (the plate calculator's Cancel / Apply). */
export const FIT_CAP = 0.92;

/** The least height the keyboard may squeeze a sheet to: the header plus a
 * couple of rows, so a field stays reachable above a tall keyboard. */
export const MIN_LIMIT = 160;

/** The sheet's top corners: they square off as it reaches the full stop. */
export const SHEET_RADIUS = 28;

/** A pull faster than this (dp/s) is a swipe: it closes from the first stop, or
 * moves a stop from anywhere else. */
export const FLING_VELOCITY = 900;

/** A snap point as a 0.2–1 share of the screen ('55%' → 0.55). */
export const pct = (stop: string): number => Math.min(1, Math.max(0.2, parseFloat(stop) / 100));

/** Where a sheet's content stops: the status bar's edge. */
export const ceilingOf = ({ height, top }: SheetFrame): number => {
  'worklet';
  return height - top;
};

/**
 * The height stops. `snapPoints` gives them explicitly; otherwise it is the fit
 * cap (the sheet hugs its content up to it). A stop that would reach under the
 * status bar IS the full stop (`'100%'`): there the sheet is a screen.
 *
 * The full stop is only offered once the content is known to overflow the
 * first one (`overflows`): the sheet sizes to its content, so on a short list
 * growing would stretch nothing. Gating here is what keeps the header's chevron
 * honest — it shows only when there is something to grow into. Any sheet that
 * overflows gets it, a single-stop one included (owner's call, 2026-12-03:
 * the weight sheet had no way to full size); `expandable: false` opts out.
 *
 * The top stop of a sheet that can grow is FULL, the whole screen, whatever
 * percentage the caller wrote for it: the chevron's ^ means "full screen" on
 * every sheet (owner's call, 2026-12-02).
 */
export const computeStops = (
  snapPoints: string[] | undefined,
  frame: SheetFrame,
  {
    expandable,
    overflows,
    openFull,
  }: { expandable: boolean; overflows: boolean; openFull: boolean },
): Bounds => {
  const full = frame.height;
  const ceiling = ceilingOf(frame);
  const at = (share: number) => {
    const px = Math.round(full * share);
    return px >= ceiling ? full : px;
  };
  const written = snapPoints
    ? [...new Set(snapPoints.map((s) => at(pct(s))))].sort((a, b) => a - b)
    : [at(FIT_CAP)];
  const min = written[0];
  const open = openFull && expandable ? full : min;
  if (!expandable || !overflows || min >= full) return { min, max: min, stops: [min], full, open };
  const below = written.length > 1 ? written.slice(0, -1) : written;
  return { min, max: full, stops: [...below, full], full, open };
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

/** The stop nearest a height: where a slow drag on the header comes to rest. */
export const nearestStop = (height: number, stops: number[]): number => {
  'worklet';
  let target = stops[0];
  for (const s of stops) if (Math.abs(s - height) < Math.abs(target - height)) target = s;
  return target;
};

/**
 * Where a drag on the header comes to rest: a swipe down lands on the stop
 * below where it was let go (from full, the first stop), a swipe up on the one
 * above; a slow drag on the nearest.
 */
export const restStop = (height: number, velocityY: number, stops: number[]): number => {
  'worklet';
  if (velocityY > FLING_VELOCITY) {
    let target = stops[0];
    for (const s of stops) if (s < height - 0.5) target = s;
    return target;
  }
  if (velocityY < -FLING_VELOCITY) {
    for (const s of stops) if (s > height + 0.5) return s;
    return stops[stops.length - 1];
  }
  return nearestStop(height, stops);
};

/**
 * Whether the sheet rests at the full stop, stretched to it: a screen of its
 * own, which only its X (and the system back) closes — a pull on its header
 * collapses it and never closes it, as no scrim shows to tap.
 */
export const atFullStop = (limit: number, full: number, stretch: number): boolean => {
  'worklet';
  return stretch >= 1 && limit >= full - 0.5;
};

/**
 * The sheet's max height with the keyboard up. `kb` is keyboard-controller's
 * `height`: 0 when closed, NEGATIVE (minus the keyboard's height) while open.
 * The sheet rides the keyboard at its own limit while that still fits under
 * `ceiling` (the status bar's edge) and shrinks only past it: taking the whole
 * keyboard off every limit squeezed the spotlight's 60 % sheet to the floor,
 * one result under its search, with half the screen free above. `cover` is
 * the bottom safe area the lift tucks behind the keyboard (`keyboardCover`):
 * that much more fits, so a sheet at the ceiling keeps its top there instead of
 * dropping by the inset and showing a strip of scrim above it. The floor keeps
 * a field reachable over a tall keyboard.
 */
export const keyboardLimit = (limit: number, kb: number, ceiling: number, cover = 0): number => {
  'worklet';
  return Math.max(MIN_LIMIT, Math.min(limit, ceiling + kb + cover));
};

/**
 * The surface's padding under the status bar: a stretched sheet whose limit
 * runs past the ceiling paints the status bar's strip itself, so its header
 * stays below it and nothing of the screen behind shows above the full stop.
 */
export const statusPad = (limit: number, frame: SheetFrame, stretch: number): number => {
  'worklet';
  return stretch * Math.min(frame.top, Math.max(0, limit - ceilingOf(frame)));
};

/**
 * How far the sheet has become a screen: 0 a corner's height short of the full
 * stop, 1 at it — its top corners square off and its top hairline fades by
 * this much, so at full it reads as a page, not a card over one.
 */
export const screenShare = (limit: number, full: number, stretch: number): number => {
  'worklet';
  return stretch * Math.min(1, Math.max(0, 1 - (full - limit) / SHEET_RADIUS));
};

type SizeInput = {
  /** The stop the sheet is at or moving through: its surface height with the keyboard down. */
  limit: number;
  kb: number;
  /** The bottom safe area under the keyboard (`keyboardCover`). */
  cover: number;
  frame: SheetFrame;
  /** 0 hugs the content, 1 takes the limit as the surface's height. */
  stretch: number;
  fill: boolean;
};

/**
 * The sheet's size. `maxHeight` alone hugs the content up to the cap; a
 * sheet whose content overflowed its first stop STRETCHES to the stop
 * (`minHeight`), so ^ fills the screen even when the content ends sooner and a
 * drag resizes what is seen. A `fill` sheet takes the cap as its HEIGHT from
 * the first frame, for a body with no height of its own — a virtualized list
 * fills whatever room it is given, so in a content-sized sheet it got none and
 * the sheet opened as its header alone. The content never passes the ceiling;
 * past it the surface grows `paddingTop` under the status bar. All of it
 * shrinks with the keyboard (`keyboardLimit`). The keys never change between
 * frames: a key a worklet stops returning keeps its last value on the view.
 */
export const sheetSize = ({
  limit,
  kb,
  cover,
  frame,
  stretch,
  fill,
}: SizeInput): { maxHeight: number; minHeight: number; paddingTop: number; height?: number } => {
  'worklet';
  const s = fill ? 1 : stretch;
  const ceiling = ceilingOf(frame);
  const pad = statusPad(limit, frame, s);
  const cap = keyboardLimit(Math.min(limit, ceiling), kb, ceiling, cover) + pad;
  return fill
    ? { maxHeight: cap, minHeight: cap, paddingTop: pad, height: cap }
    : { maxHeight: cap, minHeight: cap * s, paddingTop: pad };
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
