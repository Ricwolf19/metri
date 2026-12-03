import { PRINT } from './palette';

/**
 * The printed document's building blocks — the same structure as metrifitness.com's
 * body page in print (header with an eyebrow, title and subtitle, a "printed
 * on" mono line, stat tiles, then sections of title + hint that never split
 * across a page). Pure string builders: every user-supplied string goes
 * through `esc`; parameters named `html` are markup a builder already made.
 */

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Text → safe inside an element or a quoted attribute. */
export const esc = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** What a browser breaks a line AFTER inside a word: a hyphen ("T-bar", "RIR 3-4" — Chromium
 * cut "3-" / "4"), a dash ("6–8") or a slash. */
const BREAKS_INSIDE = /[-‐–—/]/;

/**
 * Text → safe markup that wraps at spaces only: a word holding a hyphen, a dash
 * or a slash is kept whole (`nw`). Paper never cuts a word — owner's report,
 * 2026-12-01: "10–" / "12" and "RIR 3-" / "4" split across lines. Use it for
 * every name a column may wrap.
 */
export const words = (text: string): string =>
  text
    .split(/(\s+)/)
    .map((part) =>
      part.length > 1 && BREAKS_INSIDE.test(part)
        ? `<span class="nw">${esc(part)}</span>`
        : esc(part),
    )
    .join('');

/** Text that never wraps — a prescription ("3 × 8–10"), an effort, a cue. */
export const unbroken = (text: string): string => `<span class="nw">${esc(text)}</span>`;

export type Tile = { label: string; value: string; unit?: string; tone?: 'brand' | 'warn' };

/** Up to four to a row; fewer share the row, so a lone tile's label never wraps in a quarter of
 * it ("WORKING" / "SETS"). */
export const statTiles = (tiles: readonly Tile[]): string =>
  `<dl class="tiles" style="grid-template-columns:repeat(${Math.min(4, Math.max(1, tiles.length))},minmax(0,1fr))">${tiles
    .map(
      (tile) =>
        `<div class="tile"><dt>${esc(tile.label)}</dt><dd class="${tile.tone ?? ''}">${esc(tile.value)}${
          tile.unit ? `<span class="unit">${esc(tile.unit)}</span>` : ''
        }</dd></div>`,
    )
    .join('')}</dl>`;

/** A titled block. It never splits across pages unless `flow` (a long one — a program phase —
 * whose rows refuse to split instead). */
export const section = (s: {
  title: string;
  hint?: string;
  html: string;
  flow?: boolean;
}): string =>
  `<section${s.flow ? ' class="flow"' : ''}><h2>${words(s.title)}</h2>${s.hint ? `<p class="hint">${esc(s.hint)}</p>` : ''}<div class="section-body">${s.html}</div></section>`;

/** A line of muted copy, for an empty state or a note. */
export const note = (text: string): string => `<p class="note">${esc(text)}</p>`;

const STYLES = `
@page { size: A4; margin: 14mm 12mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: ${PRINT.paper}; color: ${PRINT.ink}; }
body { font-family: -apple-system, 'Roboto', 'Helvetica Neue', Arial, sans-serif; font-size: 12px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; hyphens: none; -webkit-hyphens: none; overflow-wrap: normal; word-break: normal; }
.nw { white-space: nowrap; }
.mono { font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; }
header { border-bottom: 1px solid ${PRINT.rule}; padding-bottom: 14px; margin-bottom: 18px; }
.brand { font-weight: 700; letter-spacing: -0.02em; font-size: 15px; }
.eyebrow { margin: 10px 0 0; font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: ${PRINT.brandText}; }
h1 { margin: 4px 0 0; font-size: 24px; line-height: 1.2; font-weight: 700; text-wrap: balance; }
.subtitle { margin: 6px 0 0; color: ${PRINT.muted}; font-size: 12px; max-width: 46em; text-wrap: pretty; }
.printed { margin: 10px 0 0; font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 10px; color: ${PRINT.faint}; }
.tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 0; }
.tile { border: 1px solid ${PRINT.rule}; border-radius: 10px; padding: 10px 12px; break-inside: avoid; }
.tile dt { font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 9px; letter-spacing: 0.06em; text-transform: uppercase; color: ${PRINT.muted}; }
.tile dd { margin: 4px 0 0; font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 20px; font-weight: 700; }
.tile dd.brand { color: ${PRINT.brandText}; }
.tile dd.warn { color: ${PRINT.under}; }
.unit { margin-left: 4px; font-size: 11px; font-weight: 400; color: ${PRINT.muted}; }
section { margin-top: 22px; break-inside: avoid; page-break-inside: avoid; }
section.flow { break-inside: auto; page-break-inside: auto; }
h2 { margin: 0; font-size: 15px; font-weight: 600; text-wrap: balance; break-after: avoid; }
h3 { margin: 14px 0 6px; font-size: 13px; font-weight: 600; text-wrap: balance; break-after: avoid; }
.hint { margin: 2px 0 0; color: ${PRINT.muted}; font-size: 11px; text-wrap: pretty; break-after: avoid; }
.section-body { margin-top: 10px; }
.card { border: 1px solid ${PRINT.rule}; border-radius: 12px; padding: 12px 14px; break-inside: avoid; }
.note { margin: 6px 0 0; color: ${PRINT.muted}; font-size: 11px; text-wrap: pretty; }
.axis { display: flex; justify-content: space-between; margin-top: 4px; font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 9px; color: ${PRINT.faint}; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid ${PRINT.rule}; }
th { font-family: ui-monospace, 'Roboto Mono', Menlo, monospace; font-size: 9px; letter-spacing: 0.06em; text-transform: uppercase; color: ${PRINT.muted}; font-weight: 500; }
tr { break-inside: avoid; page-break-inside: avoid; }
.legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 8px; font-size: 10px; color: ${PRINT.muted}; }
.legend i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; vertical-align: -1px; }
footer { margin-top: 26px; padding-top: 10px; border-top: 1px solid ${PRINT.rule}; color: ${PRINT.faint}; font-size: 9px; }
`;

export type DocumentInput = {
  lang: string;
  /** The document's <title> and the file a "save as" would suggest. */
  title: string;
  eyebrow: string;
  subtitle?: string | null;
  printedOn: string;
  footer: string;
  /** Extra document-specific CSS, appended after the shared sheet. */
  css?: string;
  html: string;
};

/** The whole printable page around `html`. */
export const documentHtml = (doc: DocumentInput): string =>
  `<!doctype html><html lang="${esc(doc.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(
    doc.title,
  )}</title><style>${STYLES}${doc.css ?? ''}</style></head><body><header><div class="brand">metri</div><p class="eyebrow">${esc(
    doc.eyebrow,
  )}</p><h1>${words(doc.title)}</h1>${
    doc.subtitle ? `<p class="subtitle">${words(doc.subtitle)}</p>` : ''
  }<p class="printed">${esc(doc.printedOn)}</p></header>${doc.html}<footer>${esc(
    doc.footer,
  )}</footer></body></html>`;
