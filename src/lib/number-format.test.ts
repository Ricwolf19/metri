import { describe, expect, it } from 'vitest';

import {
  compactNumberText,
  fieldText,
  listSeparator,
  NUMBER_FORMATS,
  numberText,
  parseNumberFormat,
  resolveNumberStyle,
  type NumberStyle,
} from './number-format';
import { parseDecimal } from './numbers';

const NBSP = '\u00a0';

describe('numberText', () => {
  it.each([
    ['comma-point', '1,234.5', '1,234,567.891'],
    ['point-comma', '1.234,5', '1.234.567,891'],
    ['space-comma', `1${NBSP}234,5`, `1${NBSP}234${NBSP}567,891`],
  ] as const)('%s groups thousands and writes its decimal', (style, small, large) => {
    expect(numberText(1234.5, style)).toBe(small);
    expect(numberText(1234567.891, style)).toBe(large);
  });

  it('groups from 1,000 on, never below', () => {
    expect(numberText(999, 'comma-point')).toBe('999');
    expect(numberText(1000, 'comma-point')).toBe('1,000');
    expect(numberText(23000, 'point-comma')).toBe('23.000');
    expect(numberText(999.5, 'point-comma')).toBe('999,5');
  });

  it("keeps the number's own decimals, float noise trimmed", () => {
    expect(numberText(13.37, 'comma-point')).toBe('13.37');
    expect(numberText(0.1 + 0.2, 'comma-point')).toBe('0.3');
    expect(numberText(80, 'point-comma')).toBe('80');
  });

  it('caps decimals without trailing zeros, or fixes them', () => {
    expect(numberText(12.345, 'comma-point', { maxDecimals: 1 })).toBe('12.3');
    expect(numberText(12.5, 'point-comma', { maxDecimals: 2 })).toBe('12,5');
    expect(numberText(18, 'comma-point', { decimals: 1 })).toBe('18.0');
    expect(numberText(1234, 'space-comma', { decimals: 2 })).toBe(`1${NBSP}234,00`);
  });

  it('writes a negative with the typographic minus', () => {
    expect(numberText(-1234.5, 'comma-point')).toBe('−1,234.5');
    expect(numberText(-2.5, 'point-comma')).toBe('−2,5');
  });

  it('signs a change, and a zero carries no sign', () => {
    expect(numberText(1200, 'comma-point', { sign: true })).toBe('+1,200');
    expect(numberText(1200, 'point-comma', { sign: true })).toBe('+1.200');
    expect(numberText(-1200, 'space-comma', { sign: true })).toBe(`−1${NBSP}200`);
    expect(numberText(0, 'comma-point', { sign: true })).toBe('0');
    // A value that rounds away reads as zero, never "−0".
    expect(numberText(-0.04, 'comma-point', { maxDecimals: 1, sign: true })).toBe('0');
    expect(numberText(-0.04, 'comma-point', { decimals: 1 })).toBe('0.0');
  });

  it('leaves what is not a number as String() would', () => {
    expect(numberText(Number.NaN, 'comma-point')).toBe('NaN');
  });
});

describe('compactNumberText', () => {
  it('shortens four digits to thousands with the style decimal', () => {
    expect(compactNumberText(23400, 'comma-point')).toBe('23.4k');
    expect(compactNumberText(23400, 'point-comma')).toBe('23,4k');
    expect(compactNumberText(23000, 'space-comma')).toBe('23,0k');
    expect(compactNumberText(1234567, 'comma-point')).toBe('1,234.6k');
    expect(compactNumberText(-23400, 'comma-point')).toBe('−23.4k');
  });

  it('writes anything under a thousand in full', () => {
    expect(compactNumberText(999, 'comma-point')).toBe('999');
    expect(compactNumberText(132.5, 'point-comma')).toBe('132,5');
  });
});

describe('listSeparator', () => {
  // A comma between numbers only where it cannot be read as their decimal.
  it('lists with a comma where the decimal is a point, a semicolon where it is a comma', () => {
    expect(listSeparator('comma-point')).toBe(', ');
    expect(listSeparator('point-comma')).toBe('; ');
    expect(listSeparator('space-comma')).toBe('; ');
  });
});

describe('resolveNumberStyle', () => {
  it('reads system as the app language does: Spanish the Mexican way, like the dates', () => {
    expect(resolveNumberStyle('system', 'en')).toBe('comma-point');
    expect(resolveNumberStyle('system', 'es')).toBe('comma-point');
  });

  it('keeps an explicit style in either language', () => {
    for (const locale of ['en', 'es'] as const) {
      expect(resolveNumberStyle('point-comma', locale)).toBe('point-comma');
      expect(resolveNumberStyle('space-comma', locale)).toBe('space-comma');
    }
  });
});

describe('parseNumberFormat', () => {
  it('reads every known format back and anything else as system', () => {
    for (const format of NUMBER_FORMATS) expect(parseNumberFormat(format)).toBe(format);
    expect(parseNumberFormat('1.234,5')).toBe('system');
    expect(parseNumberFormat(undefined)).toBe('system');
  });
});

describe('fieldText', () => {
  it('writes a field with the style decimal, whichever one it holds', () => {
    expect(fieldText('62.5', 'point-comma')).toBe('62,5');
    expect(fieldText('62,5', 'comma-point')).toBe('62.5');
    expect(fieldText('62', 'space-comma')).toBe('62');
  });

  it('never groups, so the text parses back to the same number', () => {
    for (const style of ['comma-point', 'point-comma', 'space-comma'] as NumberStyle[]) {
      expect(parseDecimal(fieldText('1102.5', style))).toBe(1102.5);
    }
  });
});
