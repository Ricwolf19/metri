/**
 * Whether a `SegmentedControl`'s segments share its track: `count` equal
 * shares, each as wide as the WIDEST label at its natural width. Otherwise the
 * track scrolls, each segment at its own width — never a label shrunk on its
 * own to fit its share, which drew "Breakfast" smaller than "Lunch" beside it.
 * Unknown (0) until both are measured, and fitted meanwhile: two or three
 * short options, the common case, draw right on the first frame. Half a dp of
 * slack for the layout's rounding.
 */
export const segmentsFit = (widest: number, count: number, track: number): boolean =>
  widest <= 0 || track <= 0 || widest * count <= track + 0.5;
