import { SCREEN_GUTTER } from './ui/gutter';

/** The trigger's frame in window coordinates, as `measureInWindow` reports it. */
type Frame = { x: number; y: number; width: number; height: number };

type Anchor = { top: number; right: number };

/** Room between the trigger and the dropdown hanging under it. */
const DROP_GAP = 6;
/** The dropdown never touches the screen's edge. */
const EDGE_ROOM = 8;
/** A tab's first row at rest puts the trigger's bottom this far under the status bar. */
const RESTING_BOTTOM = 46;

/**
 * Where the header menu's dropdown hangs: right under its trigger, its right
 * edge on the trigger's. The trigger sits in a tab's first row, which scrolls
 * away with the content, so a fixed offset from the status bar (the old
 * `insets.top + 52`, written for the floating pill) left the dropdown adrift
 * as soon as the page had moved. Both the window and the dropdown's Modal are
 * edge to edge, so the trigger's window frame is the Modal's coordinate space.
 * A frame not laid out yet (all zeros) falls back to the row's resting place.
 */
export const menuAnchor = (frame: Frame, windowWidth: number, insetTop: number): Anchor => {
  if (frame.width <= 0 || frame.height <= 0) {
    return { top: insetTop + RESTING_BOTTOM + DROP_GAP, right: SCREEN_GUTTER };
  }
  return {
    top: frame.y + frame.height + DROP_GAP,
    right: Math.max(EDGE_ROOM, windowWidth - (frame.x + frame.width)),
  };
};
