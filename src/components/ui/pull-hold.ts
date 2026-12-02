/**
 * The pull at the top of a tab that opens the spotlight (Obsidian mobile's
 * "pull down to open the command palette"): drag down at the very top, and let
 * go once it says so. A pure state machine, so the gesture is testable without
 * a scroll view:
 *
 *   idle ──drag begins at the top──▶ pulling ──armed──▶ armed ──let go──▶ released
 *
 * Fed by the scroll view's own drag events (@see src/components/AGENTS.md
 * "Spotlight" for why never a gesture handler). It ARMS two ways, because the
 * platforms report a pull differently: iOS bounces, so a pull is a negative
 * offset and arms once it is `ARM_PULL` deep (and disarms when pushed back);
 * Android moves nothing at the top (`overScrollMode="never"`, no negative
 * offset, and no scroll event at all while the finger pulls), so there a pull
 * arms after `ARM_MS` of a drag that never moved the content. Letting go
 * armed opens; letting go sooner, or scrolling the content, does nothing.
 *
 * It used to fire on a 1 s still HOLD, and a release before that cancelled: on
 * Android, where the pull shows nothing under the finger, people pulled and let
 * go — the one gesture it threw away — so it "never got active".
 */
type PullPhase = 'idle' | 'pulling' | 'armed' | 'released';

export type PullHold = {
  phase: PullPhase;
  /** The indicator is up ("Pull to search" / "Release to search"). */
  shown: boolean;
  /** The platform reported the pull as a negative offset (iOS): it arms by depth, not time. */
  overscrolled: boolean;
};

export type PullHoldEvent =
  | { type: 'beginDrag'; atTop: boolean }
  | { type: 'scroll'; y: number }
  /** `SHOW_MS` into the drag: still a pull, so the indicator comes up. */
  | { type: 'show' }
  /** `ARM_MS` into the drag: a pull that never moved the content arms (Android). */
  | { type: 'arm' }
  | { type: 'endDrag' }
  /** The drag never reported its end (the system took the touch): let it go. */
  | { type: 'cancel' };

/** A drag still at the top this long is a pull, not a scroll's first instant: the indicator shows. */
export const SHOW_MS = 80;
/** How long a pull lasts before letting go opens (where the platform reports no depth). */
export const ARM_MS = 300;
/** How deep an iOS pull goes before letting go opens; pushed back past half of it, it disarms. */
export const ARM_PULL = 40;
/** A drag that has not ended this long after it began lost its end: the indicator goes. */
export const STALE_MS = 6000;
/** Offsets up to this still read as the top (a sub-pixel rest is not a scroll). */
const TOP_SLOP = 1;

export const INITIAL_PULL: PullHold = { phase: 'idle', shown: false, overscrolled: false };

const live = (s: PullHold) => s.phase === 'pulling' || s.phase === 'armed';

const onScroll = (s: PullHold, y: number): PullHold => {
  // The content moved: the finger is scrolling the page, not pulling.
  if (y > TOP_SLOP) return INITIAL_PULL;
  if (y < 0) {
    const depth = -y;
    const armed = depth >= ARM_PULL || (s.phase === 'armed' && depth > ARM_PULL / 2);
    return { phase: armed ? 'armed' : 'pulling', shown: true, overscrolled: true };
  }
  // Back at the top after a bounce (iOS): pushed all the way back, it disarms.
  // At the top with no bounce (Android's one overscroll event) nothing changes.
  return s.overscrolled ? { ...s, phase: 'pulling' } : s;
};

export const reducePullHold = (s: PullHold, e: PullHoldEvent): PullHold => {
  switch (e.type) {
    case 'beginDrag':
      return e.atTop ? { phase: 'pulling', shown: false, overscrolled: false } : INITIAL_PULL;
    case 'scroll':
      return live(s) ? onScroll(s, e.y) : s;
    case 'show':
      return live(s) ? { ...s, shown: true } : s;
    case 'arm':
      return s.phase === 'pulling' && !s.overscrolled ? { ...s, phase: 'armed', shown: true } : s;
    case 'endDrag':
      return s.phase === 'armed' ? { ...INITIAL_PULL, phase: 'released' } : INITIAL_PULL;
    case 'cancel':
      return INITIAL_PULL;
  }
};
