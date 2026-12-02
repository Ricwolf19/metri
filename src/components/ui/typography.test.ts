import { describe, expect, it } from 'vitest';

import { THEME_VARS } from '@/theme/tokens';

import {
  BODY_TEXT,
  CARD_TITLE,
  HINT_TEXT,
  ITEM_TITLE,
  LABEL_TEXT,
  LARGE_TITLE,
  LEAD_TEXT,
  META_TEXT,
  SECTION_TITLE,
  VALUE_TEXT,
} from './typography';

type Rgb = [number, number, number];

/** The one `text-ink-*` class a role carries, as its token. */
const inkOf = (classes: string): string => {
  const inks = classes.split(' ').filter((c) => /^text-ink-\d+$/.test(c));
  expect(inks).toHaveLength(1);
  return `--${inks[0].slice('text-'.length)}`;
};

const rgbOf = (token: string): Rgb => THEME_VARS[token].split(' ').map(Number) as Rgb;

/** WCAG 2.x relative luminance and contrast. */
const luminance = ([r, g, b]: Rgb): number => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// The page, a sheet and a card: every surface text sits on.
const SURFACES = ['--ink-900', '--ink-850', '--ink-800'];

const TITLES = { LARGE_TITLE, SECTION_TITLE, CARD_TITLE, ITEM_TITLE, VALUE_TEXT };
// Copy a lifter reads: sentences, and the names fields and stats go by.
const READ = { BODY_TEXT, LEAD_TEXT, HINT_TEXT, LABEL_TEXT };

describe('the text hierarchy', () => {
  it('draws titles and values at full contrast', () => {
    for (const classes of Object.values(TITLES)) expect(inkOf(classes)).toBe('--ink-50');
  });

  it('gives each role one ink: body 200, lead, hint and label 300, meta 400', () => {
    expect(inkOf(BODY_TEXT)).toBe('--ink-200');
    expect(inkOf(LEAD_TEXT)).toBe('--ink-300');
    expect(inkOf(HINT_TEXT)).toBe('--ink-300');
    expect(inkOf(LABEL_TEXT)).toBe('--ink-300');
    expect(inkOf(META_TEXT)).toBe('--ink-400');
  });

  it('never sets copy a lifter reads in the meta or faint ink', () => {
    for (const classes of Object.values(READ)) {
      expect(['--ink-400', '--ink-500']).not.toContain(inkOf(classes));
    }
  });

  it('steps down from title to body to lead to meta, each one told apart', () => {
    const steps = [CARD_TITLE, BODY_TEXT, LEAD_TEXT, META_TEXT].map((c) =>
      luminance(rgbOf(inkOf(c))),
    );
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThan(steps[i - 1]);
  });

  it('keeps read copy at 7:1 and meta at 4.5:1 on every surface', () => {
    for (const surface of SURFACES) {
      for (const classes of Object.values(READ)) {
        expect(contrast(rgbOf(inkOf(classes)), rgbOf(surface))).toBeGreaterThanOrEqual(7);
      }
      expect(contrast(rgbOf(inkOf(META_TEXT)), rgbOf(surface))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('weighs a value and a title above their label', () => {
    expect(VALUE_TEXT).toContain('font-sans-bold');
    expect(CARD_TITLE).toContain('font-sans-semibold');
    expect(LABEL_TEXT).not.toMatch(/font-sans-(semibold|bold)/);
  });
});
