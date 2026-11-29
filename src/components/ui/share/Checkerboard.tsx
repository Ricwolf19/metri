import { StyleSheet } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import { tokenHex } from '@/theme/tokens';

/** One square's side in dp, drawn at the preview's size: never scaled with the card. */
const CELL = 10;
const LIGHT = tokenHex('--ink-600');
const DARK = tokenHex('--ink-800');

/**
 * The image editors' sign for "nothing here": what a transparent card (the
 * sticker) is previewed over. One SVG pattern, never a view per square. Dark
 * squares, so the sticker's white words still read over it.
 */
export const Checkerboard = () => (
  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <Pattern id="checker" width={CELL * 2} height={CELL * 2} patternUnits="userSpaceOnUse">
        <Rect width={CELL * 2} height={CELL * 2} fill={DARK} />
        <Rect width={CELL} height={CELL} fill={LIGHT} />
        <Rect x={CELL} y={CELL} width={CELL} height={CELL} fill={LIGHT} />
      </Pattern>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#checker)" />
  </Svg>
);
