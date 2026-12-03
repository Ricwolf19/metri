# Printed documents (`src/features/print/`)

Read with the root `AGENTS.md`.

- **Printed documents** (`features/print/`, `expo-print` only in `pdf.ts`). The format is
  metrifitness.com's body page in print (`@media print` in its `globals.css`): ink on white, an eyebrow +
  title + subtitle header, a "Printed on" mono line, stat tiles, sections of title + hint that never
  split across a page (`flow` for a program phase, whose ROWS refuse to split instead). The HTML
  builders are pure and tested: every user string goes through `esc`, a parameter named `html` is
  markup a builder made, and the weight chart's guide values are HTML over the SVG (SVG text scales
  with the drawing). Two documents: the "Body & training report" (`BodyReportCard` on `/plan`) —
  the body log exactly as `useBodyLog` reads it, the latest body fat, and the body map's balance
  for 30 days — and the "Program sheet" (program screen, "Print / PDF") — every week read through
  `splitPreview`, the expansion a session opens, with a box per set (capped at 8) to write the
  weight in, four weeks to a table. `usePdfActions` builds behind the blocking overlay and then
  hands off: "Share PDF" (a cache-dir file named by `pdfFileName`) or the system "Print" dialog;
  a closed print dialog or share sheet is an answer, never a `captureError`; any other print
  failure (`printDocument` resolves `failed`) is reported and gets the `print.failed` toast.
  **Paper never cuts a word** (owner's report, 2026-12-01: "10–" / "12", "RIR 3-" / "4" and
  "Al" / "fallo" split across lines, names pushed onto a second one). Lines wrap at spaces only:
  the sheet sets `hyphens: none` and never `break-all`, `break-word` or `anywhere`; a name a
  column may wrap goes through `words` (a word holding a hyphen, a dash or a slash stays whole,
  since Chromium breaks after one even before a digit), and a prescription, an effort, a cue or a
  date through `unbroken`. Headings and names that must wrap balance (`text-wrap: balance`).
  Android's WebView scales the page's TEXT by the phone's font size and not its boxes, so both
  `expo-print` calls pass `textZoom: PAPER_TEXT_ZOOM` (100): at 130 % the body report took five
  pages instead of two. expo-print prints on US Letter by default (612 × 792 pt, no margins of
  its own) while the CSS asks for A4 with 14/12 mm margins; layouts are checked at A4's 186 mm,
  the narrowest. The program sheet's tables share ONE column grid (`tableGrid`): the exercise
  column is 34 % of the page, sized so every preset name fits one line (the longest is 209 px in
  Roboto, 229 in SF Pro), each week 16.5 %, and the tail of a phase longer than four weeks is a
  narrower table on the same grid, not one stretched across the page. A week's cell is the
  group's role and scheme, its effort under them and its boxes four to a row; a row writes
  "4 × 12 · Failure" on one line only when every week of it fits `INLINE_CHARS` (17 monospace
  characters), so a row's boxes stay level. A lone stat tile takes the whole row. A layout change
  is checked by printing every preset, in both languages, plus a custom program of long names,
  through Chromium with Android's fonts (Roboto, Droid Sans Mono) and WebKit, and looking at
  the pages.
