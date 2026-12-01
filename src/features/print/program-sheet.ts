import type { TFunction } from '@/i18n';
import { numberText, type NumberStyle } from '@/lib/number-format';

import { documentHtml, esc, note, section, statTiles, unbroken, words } from './html';
import { PRINT } from './palette';

/**
 * "Program sheet" — a program to carry on paper: every phase, every split, the
 * exercises with their cues and rest, and per week the prescription with an
 * empty box per set to write the weight in by hand. Same page shell as the
 * body report. Strings arrive resolved (`program-sheet-data.ts`).
 */

type SheetGroup = {
  /** "Top set" / "Back-off" when the week prescribes several groups, else null. */
  role: string | null;
  /** "3 × 8–10". */
  scheme: string;
  /** "RIR 2", "Failure", "RPE 8", "75 % 1RM"; null when the plan names none. */
  effort: string | null;
  /** An empty box each. */
  sets: number;
};

type SheetWeek = { groups: SheetGroup[] };

type SheetExercise = {
  name: string;
  rest: string | null;
  cues: string[];
  /** Index = week − 1. */
  weeks: SheetWeek[];
};

export type ProgramSheetInput = {
  lang: string;
  /** How the paper writes numbers: the lifter's style, as on screen. */
  numberStyle: NumberStyle;
  printedOn: string;
  name: string;
  description: string | null;
  phases: {
    name: string;
    meta: string;
    weeks: number;
    splits: { name: string; exercises: SheetExercise[] }[];
  }[];
};

/** Weeks per table: four fit a portrait page with room to write. */
const WEEKS_PER_TABLE = 4;
/** More boxes than this in one group would not fit a column; the line still says the count. */
const MAX_BOXES = 8;
/** Boxes per row: four sets sit on one line, eight on two — never three and a straggler. */
const BOXES_PER_ROW = 4;

/**
 * The exercise column's share of the page: every preset name on one line. The
 * longest, "Remo con mancuernas en banco inclinado", is 209 px in Roboto and
 * 229 px in SF Pro; 34 % leaves 223 px of text on A4 and 230 px on iOS's
 * Letter page. Longer names (a lifter's own) wrap between words, balanced.
 */
export const NAME_SHARE = 34;
/** Each week's share: the rest, four ways — "Back-off 10 × 12–15" and four boxes fit. */
export const WEEK_SHARE = (100 - NAME_SHARE) / WEEKS_PER_TABLE;

const percent = (n: number): string => `${Number(n.toFixed(3))}%`;

/**
 * Every table of the sheet draws on ONE grid: a table is as wide as its weeks,
 * so the tail of a six-week phase (weeks 5–6) sits under weeks 1–2 with the
 * same column widths, rather than stretching each week across the page.
 */
export const tableGrid = (weeks: number): { width: string; cols: string[] } => {
  const width = NAME_SHARE + weeks * WEEK_SHARE;
  return {
    width: percent(width),
    cols: [
      percent((NAME_SHARE / width) * 100),
      ...Array.from({ length: weeks }, () => percent((WEEK_SHARE / width) * 100)),
    ],
  };
};

const CSS = `
.sheet + .sheet { margin-top: 10px; }
.sheet th { white-space: nowrap; }
.sheet th + th, .sheet td + td { padding-left: 6px; padding-right: 6px; }
.sheet td { font-size: 10px; }
.sheet .ex { font-weight: 600; font-size: 11px; text-wrap: balance; }
.sheet .meta { color: ${PRINT.muted}; font-size: 9.5px; margin-top: 2px; }
.sheet .rx { font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 9.5px; color: ${PRINT.ink}; }
.sheet .role { color: ${PRINT.muted}; font-size: 9px; margin-right: 2px; }
.sheet .grp + .grp { margin-top: 3px; }
.sheet .boxes { display: grid; grid-template-columns: repeat(${BOXES_PER_ROW}, minmax(0, 26px)); gap: 3px; margin: 3px 0 5px; }
.sheet .boxes span { height: 18px; border: 1px solid ${PRINT.outline}; border-radius: 3px; }
`;

/**
 * How long, in monospace characters, a "4 × 12 · Failure" may run and still
 * share one line: 17 × 5.9 px (SF Mono at 9.5 px; Droid Sans Mono is 5.7)
 * stays inside a week's 104 px of text on A4.
 */
export const INLINE_CHARS = 17;

const inlineText = (group: SheetGroup): string =>
  [group.scheme, group.effort].filter(Boolean).join(' · ');

/**
 * A row writes each scheme and its effort on one line only when every week's
 * fits — so its boxes sit at one height across the row. A group with a role
 * (top set, back-off) always stacks.
 */
export const rowInline = (groups: readonly (readonly SheetGroup[])[]): boolean =>
  groups.every((week) => week.every((g) => !g.role && inlineText(g).length <= INLINE_CHARS));

/**
 * One set group, the same shape in every week of its row: the role and the
 * scheme, the effort beside them (`inline`) or under them, then the boxes.
 * Each part is unbreakable — the joined line "Back-off · 4 × 10–12 · RIR 2-3"
 * wrapped wherever it ran out, "10–" / "12" included.
 */
const groupHtml = (group: SheetGroup, inline: boolean): string =>
  `<div class="grp">${
    inline
      ? `<div class="rx">${unbroken(inlineText(group))}</div>`
      : `<div>${group.role ? `<span class="role nw">${esc(group.role)}</span> ` : ''}<span class="rx nw">${esc(
          group.scheme,
        )}</span></div>${group.effort ? `<div class="rx">${unbroken(group.effort)}</div>` : ''}`
  }<div class="boxes">${'<span></span>'.repeat(Math.min(MAX_BOXES, Math.max(0, group.sets)))}</div></div>`;

/** Cues wrap between cues, never inside one; the separator ends the line it closes. */
const cueList = (cues: readonly string[]): string =>
  cues.map((cue, i) => unbroken(i < cues.length - 1 ? `${cue} ·` : cue)).join(' ');

const exerciseCell = (ex: SheetExercise, t: TFunction): string =>
  `<td><div class="ex">${words(ex.name)}</div>${
    ex.rest ? `<div class="meta">${esc(t('training.rest'))} ${unbroken(ex.rest)}</div>` : ''
  }${ex.cues.length ? `<div class="meta">${cueList(ex.cues)}</div>` : ''}</td>`;

const splitTables = (
  split: ProgramSheetInput['phases'][number]['splits'][number],
  weeks: number,
  t: TFunction,
): string => {
  const chunks: number[][] = [];
  for (let start = 1; start <= weeks; start += WEEKS_PER_TABLE) {
    chunks.push(
      Array.from({ length: Math.min(WEEKS_PER_TABLE, weeks - start + 1) }, (_, i) => start + i),
    );
  }
  return chunks
    .map((chunk) => {
      const grid = tableGrid(chunk.length);
      return `<table class="sheet" style="width:${grid.width}"><colgroup>${grid.cols
        .map((width) => `<col style="width:${width}">`)
        .join('')}</colgroup><thead><tr><th>${esc(t('print.exercise'))}</th>${chunk
        .map((w) => `<th>${esc(t('print.week', { n: w }))}</th>`)
        .join('')}</tr></thead><tbody>${split.exercises
        .map((ex) => {
          const cells = chunk.map((w) => ex.weeks[w - 1]?.groups ?? []);
          const inline = rowInline(cells);
          return `<tr>${exerciseCell(ex, t)}${cells
            .map((groups) => `<td>${groups.map((g) => groupHtml(g, inline)).join('')}</td>`)
            .join('')}</tr>`;
        })
        .join('')}</tbody></table>`;
    })
    .join('');
};

export const programSheetHtml = (input: ProgramSheetInput, t: TFunction): string => {
  const weeks = input.phases.reduce((n, p) => n + p.weeks, 0);
  const splits = input.phases.reduce((n, p) => n + p.splits.length, 0);
  const exercises = new Set(
    input.phases.flatMap((p) => p.splits.flatMap((s) => s.exercises.map((e) => e.name))),
  ).size;
  const count = (n: number) => numberText(n, input.numberStyle);
  const tiles = statTiles([
    { label: t('print.phases'), value: count(input.phases.length) },
    { label: t('print.weeks'), value: count(weeks) },
    { label: t('print.splits'), value: count(splits) },
    { label: t('print.exercises'), value: count(exercises) },
  ]);
  const phases = input.phases
    .map((phase) =>
      section({
        title: phase.name,
        hint: phase.meta,
        flow: true,
        html: phase.splits
          .map(
            (split) =>
              `<h3>${words(split.name)}</h3>${
                split.exercises.length
                  ? splitTables(split, phase.weeks, t)
                  : note(t('training.empty'))
              }`,
          )
          .join(''),
      }),
    )
    .join('');
  return documentHtml({
    lang: input.lang,
    title: input.name,
    eyebrow: t('print.programEyebrow'),
    subtitle: input.description,
    printedOn: input.printedOn,
    footer: t('print.footer'),
    css: CSS,
    html: `${tiles}<p class="note" style="margin-top:12px">${esc(t('print.writeHint'))}</p>${phases}`,
  });
};
