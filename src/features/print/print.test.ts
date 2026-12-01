import { describe, expect, it, vi } from 'vitest';

import { bodyFront } from 'react-native-body-highlighter/dist/assets/bodyFront';

import { HIDDEN_REGIONS } from '@/features/training/body-regions';
import type { MuscleBalance } from '@/features/training/muscle-load';
import { MUSCLE_HEADS } from '@/features/training/muscles';
import type { TFunction } from '@/i18n';

import {
  BALANCE_PRINT_FILL,
  bodyReportHtml,
  weightChartHtml,
  type BodyReportInput,
} from './body-report';
import { figureSvg } from './figure';
import { esc, statTiles, words } from './html';
import {
  INLINE_CHARS,
  NAME_SHARE,
  programSheetHtml,
  rowInline,
  tableGrid,
  WEEK_SHARE,
  type ProgramSheetInput,
} from './program-sheet';

vi.mock('expo-print', () => ({}));
vi.mock('@/lib/telemetry', () => ({ captureError: vi.fn() }));
vi.mock('expo-file-system/legacy', () => ({}));
const { pdfFileName } = await import('./pdf');

/** Keys come back as themselves, so a test can find what was asked for. */
const t: TFunction = (key, vars) => (vars ? `${key}(${Object.values(vars).join(',')})` : key);

const balance = (over: Partial<Record<MuscleBalance['head'], MuscleBalance['status']>>) =>
  MUSCLE_HEADS.map((head) => ({
    head,
    sets: over[head] ? 12 : 0,
    status: over[head] ?? 'untrained',
  })) satisfies MuscleBalance[];

const report = (over: Partial<BodyReportInput> = {}): BodyReportInput => ({
  lang: 'en',
  numberStyle: 'comma-point',
  printedOn: 'Printed on 17 Nov 2026',
  weightUnit: 'kg',
  lengthUnit: 'cm',
  weekAverage: 82.4,
  weekDelta: -0.4,
  keySite: { label: 'Waist', delta: -1.2 },
  bodyFatPct: null,
  weight: {
    span: 20,
    points: [
      { day: 0, value: 83 },
      { day: 10, value: 82.6 },
      { day: 20, value: 82.1 },
    ],
    weekly: [
      { day: 3, value: 82.9 },
      { day: 17, value: 82.3 },
    ],
    fromLabel: '28 Oct',
    toLabel: '17 Nov',
  },
  needMore: 0,
  tape: [
    { label: 'Waist', key: true, when: '15 Nov', value: 84, previous: 85.2, delta: -1.2 },
    { label: 'Chest', key: false, when: '15 Nov', value: 102, previous: null, delta: null },
  ],
  map: {
    sex: 'male',
    windowDays: 30,
    sets: 48,
    balance: balance({ chest: 'optimal', quads: 'low' }),
    headName: (h) => `muscle.${h}`,
  },
  ...over,
});

describe('esc', () => {
  it('neutralises markup and quotes', () => {
    expect(esc(`<img src=x onerror="a('b')">&`)).toBe(
      '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;',
    );
  });
});

describe('bodyReportHtml', () => {
  it('lays out the web page: tiles, weight, tape, map', () => {
    const html = bodyReportHtml(report(), t);
    expect(html).toContain('print.bodyTitle');
    expect(html).toContain('Printed on 17 Nov 2026');
    // Four tiles; body fat unknown reads as a dash, the deltas carry their sign.
    expect(html.match(/class="tile"/g)).toHaveLength(4 + 1); // + the map's working-sets tile
    expect(html).toContain('—');
    // The typographic minus, as every signed change in the app writes it.
    expect(html).toContain('−0.4');
    expect(html).toContain('print.keySite');
    expect(html).toContain('print.sectionMapHint(30)');
    // The status is said in words, not only in colour.
    expect(html).toContain('stats.legendOptimal');
    expect(html).toContain('stats.legendLow');
  });

  it('says so when there is nothing to draw', () => {
    const html = bodyReportHtml(
      report({ weight: null, tape: [], map: { ...report().map, balance: balance({}), sets: 0 } }),
      t,
    );
    expect(html).toContain('print.noWeight');
    expect(html).toContain('print.noTape');
    expect(html).toContain('print.noSets');
  });

  it('asks for more weigh-ins when the week is thin', () => {
    expect(bodyReportHtml(report({ needMore: 2 }), t)).toContain('body.needMore(2)');
  });

  it("prints its numbers in the lifter's style, as the screen does", () => {
    const html = bodyReportHtml(report({ numberStyle: 'point-comma', bodyFatPct: 18 }), t);
    expect(html).toContain('82,4');
    expect(html).toContain('−0,4');
    expect(html).toContain('18,0');
    expect(html).toContain('print.previous(85,2 cm)');
  });
});

describe('weightChartHtml', () => {
  // SVG text scales with the drawing; the guide values must be HTML.
  it('draws dots and the weekly line, with the guides as HTML text', () => {
    const html = weightChartHtml(report().weight!, '3 readings', 'comma-point');
    expect(html.match(/<circle/g)).toHaveLength(3);
    expect(html).toMatch(/<path d="M[\d.]+,[\d.]+ L[\d.]+,[\d.]+"/);
    expect(html).not.toContain('<text');
    expect(html).toContain('>82.1</span>');
    expect(html).toContain('>83.0</span>');
  });

  it('writes the guides in the style, the drawing in machine numbers', () => {
    const html = weightChartHtml(report().weight!, '3 readings', 'point-comma');
    expect(html).toContain('>83,0</span>');
    expect(html).toMatch(/<path d="M[\d.]+,[\d.]+ L[\d.]+,[\d.]+"/);
  });
});

describe('figureSvg', () => {
  it('fills a region from the map and never draws the hidden ones', () => {
    const svg = figureSvg({
      sex: 'male',
      side: 'front',
      fills: new Map([['chest', BALANCE_PRINT_FILL.optimal]]),
      label: 'Front',
    });
    expect(svg).toContain(`fill="${BALANCE_PRINT_FILL.optimal}"`);
    expect(svg).toContain('viewBox="0 0 724 1448"');
    // `head`, `hair`, `feet`… are figure regions no exercise trains: one group per other region.
    const drawn = bodyFront.filter((p) => p.slug && !HIDDEN_REGIONS.includes(p.slug));
    expect(svg.match(/<g /g)).toHaveLength(drawn.length);
    expect(drawn.length).toBeLessThan(bodyFront.length);
    expect(svg).toContain(`fill="${BALANCE_PRINT_FILL.untrained}"`);
  });
});

type SheetGroup =
  ProgramSheetInput['phases'][number]['splits'][number]['exercises'][number]['weeks'][number]['groups'][number];

const group = (over: Partial<SheetGroup> = {}): SheetGroup => ({
  role: null,
  scheme: '3 × 8',
  effort: 'RIR 2',
  sets: 3,
  ...over,
});

const sheet = (
  weeks: number,
  groups = [
    group({ role: 'Top set', scheme: '1 × 5', effort: 'RIR 1-2', sets: 1 }),
    group({ role: 'Back-off', scheme: '12 × 8', effort: 'RIR 3-4', sets: 12 }),
  ],
): ProgramSheetInput => ({
  lang: 'en',
  numberStyle: 'comma-point',
  printedOn: 'Printed on today',
  name: 'My <b>plan</b>',
  description: null,
  phases: [
    {
      name: 'Phase 1',
      meta: `${weeks} weeks`,
      weeks,
      splits: [
        {
          name: 'Push',
          exercises: [
            {
              name: 'Bench press',
              rest: '3:00',
              cues: ['Pausa', 'Tempo 3-1-1'],
              weeks: Array.from({ length: weeks }, () => ({ groups })),
            },
          ],
        },
      ],
    },
  ],
});

describe('programSheetHtml', () => {
  it('splits a long phase into tables of four weeks', () => {
    const html = programSheetHtml(sheet(6), t);
    expect(html.match(/<table/g)).toHaveLength(2);
    expect(html).toContain('print.week(5)');
    expect(html).not.toContain('print.week(7)');
  });

  it('gives each set a box to write in, within reason', () => {
    const html = programSheetHtml(sheet(1), t);
    // 1 box for the top set, 12 back-off sets capped at 8.
    expect(html.match(/<span><\/span>/g)).toHaveLength(9);
    expect(html).toContain('training.rest');
  });

  it('escapes what the lifter typed', () => {
    const html = programSheetHtml(sheet(1), t);
    expect(html).toContain('My &lt;b&gt;plan&lt;/b&gt;');
    expect(html).not.toContain('<b>plan</b>');
  });

  // The tiles wrote `String(count)`: "1200" in a style that groups it as "1.200".
  it("writes the tiles' counts in the lifter's style", () => {
    const long: ProgramSheetInput = {
      ...sheet(1),
      numberStyle: 'point-comma',
      phases: [{ name: 'Base', meta: '', weeks: 1200, splits: [{ name: 'A', exercises: [] }] }],
    };
    const html = programSheetHtml(long, t);
    expect(html).toContain('1.200');
    expect(html).not.toContain('1200');
  });

  // Owner's report, 2026-12-01: the joined line "Back-off · 4 × 10–12 · RIR 2-3" wrapped
  // wherever the column ran out — "10–" / "12", "RIR 3-" / "4", "Al" / "fallo".
  it('keeps every part of a prescription and every cue whole', () => {
    const html = programSheetHtml(sheet(4), t);
    expect(html).toContain('<span class="rx nw">12 × 8</span>');
    expect(html).toContain('<span class="nw">RIR 3-4</span>');
    expect(html).toContain('<span class="role nw">Back-off</span>');
    // A cue never splits, and the separator ends the line it closes.
    expect(html).toContain('<span class="nw">Pausa ·</span> <span class="nw">Tempo 3-1-1</span>');
    expect(html).toContain('<span class="nw">3:00</span>');
    expect(html).not.toContain('Back-off · 12 × 8');
  });

  it('writes a row on one line per group only when every week fits', () => {
    const short = group({ scheme: '4 × 12', effort: 'Failure' });
    const long = group({ scheme: '3 × 12–20', effort: 'Al fallo' });
    expect(rowInline([[short], [short]])).toBe(true);
    // One week past the budget stacks the whole row, so its boxes stay at one height.
    expect('3 × 12–20 · Al fallo'.length).toBeGreaterThan(INLINE_CHARS);
    expect(rowInline([[short], [long]])).toBe(false);
    // A top set and its back-offs always stack.
    expect(rowInline([[group({ role: 'Top set', scheme: '1 × 5', effort: null })]])).toBe(false);

    const inline = programSheetHtml(sheet(2, [short]), t);
    expect(inline).toContain('<div class="rx"><span class="nw">4 × 12 · Failure</span></div>');
    const stacked = programSheetHtml(sheet(2, [long]), t);
    expect(stacked).toContain(
      '<span class="rx nw">3 × 12–20</span></div><div class="rx"><span class="nw">Al fallo</span>',
    );
  });

  it('draws every table on one column grid', () => {
    for (const weeks of [1, 2, 3, 4]) {
      const grid = tableGrid(weeks);
      const width = parseFloat(grid.width);
      const shares = grid.cols.map((c) => (parseFloat(c) * width) / 100);
      expect(grid.cols).toHaveLength(weeks + 1);
      // The exercise column and each week take the same share of the PAGE in every table…
      expect(shares[0]).toBeCloseTo(NAME_SHARE, 2);
      for (const share of shares.slice(1)) expect(share).toBeCloseTo(WEEK_SHARE, 2);
      // …and the columns fill their table.
      expect(grid.cols.reduce((n, c) => n + parseFloat(c), 0)).toBeCloseTo(100, 1);
    }
    expect(tableGrid(4).width).toBe('100%');
    const html = programSheetHtml(sheet(6), t);
    expect(html).toContain('<table class="sheet" style="width:100%">');
    expect(html).toContain(`<table class="sheet" style="width:${NAME_SHARE + 2 * WEEK_SHARE}%">`);
  });

  it('sets the boxes four to a row, never three and a straggler', () => {
    expect(programSheetHtml(sheet(1), t)).toMatch(
      /\.boxes \{[^}]*grid-template-columns: repeat\(4,/,
    );
  });
});

// Paper never cuts a word (owner's report, 2026-12-01).
describe('wrapping', () => {
  it('keeps a word with a hyphen, a dash or a slash whole, and escapes it', () => {
    expect(words('Chest-supported T-bar row')).toBe(
      '<span class="nw">Chest-supported</span> <span class="nw">T-bar</span> row',
    );
    expect(words('Sets 6–8, A/B <x>')).toBe(
      'Sets <span class="nw">6–8,</span> <span class="nw">A/B</span> &lt;x&gt;',
    );
    // A dash standing alone between spaces is a place to break, not a word.
    expect(words('Upper — push')).toBe('Upper — push');
  });

  it('never lets a document break inside a word', () => {
    for (const html of [bodyReportHtml(report(), t), programSheetHtml(sheet(6), t)]) {
      expect(html).toContain('hyphens: none');
      expect(html).toContain('overflow-wrap: normal');
      expect(html).toContain('word-break: normal');
      expect(html).toContain('.nw { white-space: nowrap; }');
      expect(html).not.toMatch(/break-all|break-word|anywhere|hyphens: auto/);
    }
  });

  it("keeps a tape reading's date, its previous value and the key-site tag whole", () => {
    const html = bodyReportHtml(report(), t);
    expect(html).toContain(
      '<span class="nw">15 Nov ·</span> <span class="nw">print.previous(85.2 cm)</span>',
    );
    expect(html).toMatch(/<span class="mono nw"[^>]*>print\.keySite<\/span>/);
  });

  it('gives a lone tile the row, so its label never wraps in a quarter of it', () => {
    expect(statTiles([{ label: 'Working sets', value: '48' }])).toContain(
      'grid-template-columns:repeat(1,minmax(0,1fr))',
    );
    expect(
      statTiles(Array.from({ length: 5 }, (_, i) => ({ label: `t${i}`, value: '1' }))),
    ).toContain('grid-template-columns:repeat(4,minmax(0,1fr))');
  });
});

describe('pdfFileName', () => {
  it('slugs the title and dates the file', () => {
    expect(pdfFileName('Fuerza básica: Fase 1', new Date(2026, 10, 17))).toBe(
      'metri-fuerza-basica-fase-1-2026-11-17.pdf',
    );
    expect(pdfFileName('***', new Date(2026, 10, 17))).toBe('metri-document-2026-11-17.pdf');
  });
});
