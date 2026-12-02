import { fold } from '@/lib/text';

/**
 * A nutrition table read from what the phone's text recognizer saw (`label-ocr.ts` runs it):
 * Mexico's NOM-051 declaration ("Contenido energético … kcal (kJ)", "Proteínas", "Grasas
 * totales", "Hidratos de carbono disponibles", "Sodio … mg", columns "por 100 g" and "por
 * porción") and the US Nutrition Facts panel ("Calories", "Total Fat", "Total Carbohydrate",
 * "Protein", per serving, "Serving size … (55g)"). Pure: lines in, numbers out.
 *
 * What it promises: a number is returned only where the table printed one. A nutrient the photo
 * does not show, or shows in a way that cannot be told apart (one number under two columns, a
 * "<1 g"), stays out of `found`; nothing is guessed to fill the form. Values are per 100 g (or
 * 100 ml), metri's own unit: the per-100 column when the table has one, else the per-serving
 * column scaled by the serving's grams (`fromServing`). Numbers are as printed — carbohydrates
 * are the label's own line ("disponibles" on a Mexican label, the total on a US one).
 */

/** A box in the photo's pixels, origin top-left. */
export type OcrBox = { x: number; y: number; width: number; height: number };
/** One word as the recognizer read it. */
type OcrWord = { text: string; box?: OcrBox };
/** One line as the recognizer read it; a table row may arrive as several (a label, its values). */
export type OcrLine = { text: string; box?: OcrBox; words?: OcrWord[] };

/** What a label can give; `sodium` is in mg, `kcal` in kcal, the rest in grams. */
const LABEL_NUTRIENTS = [
  'kcal',
  'protein',
  'fat',
  'satFat',
  'carbs',
  'sugars',
  'fiber',
  'sodium',
] as const;
type LabelNutrient = (typeof LABEL_NUTRIENTS)[number];

export type LabelReading = {
  /** Per 100 g (or 100 ml), only for the nutrients in `found`. */
  values: Partial<Record<LabelNutrient, number>>;
  /** What the table printed, in `LABEL_NUTRIENTS` order. */
  found: LabelNutrient[];
  /** The serving's weight, when the label states it in grams or ml. */
  servingG: number | null;
  /** Some value was worked out from the per-serving column and `servingG`. */
  fromServing: boolean;
  /** The table counts per 100 ml (a drink): metri reads its ml as grams. */
  perMl: boolean;
  /**
   * No column heading was read and nothing else told the basis: the numbers were TAKEN as per
   * 100 g (a lone column of them, most likely a per-serving one on a photo that cut its heading).
   * The scan says so, so the lifter checks them before saving.
   */
  basisAssumed: boolean;
};

/** Past these per 100 g a reading is a misread (pure fat is 900 kcal, table salt ~39 g sodium). */
const LIMIT: Record<LabelNutrient, number> = {
  kcal: 900,
  protein: 100,
  fat: 100,
  satFat: 100,
  carbs: 100,
  sugars: 100,
  fiber: 100,
  sodium: 40_000,
};

const KJ_PER_KCAL = 4.184;

// ── Rows ────────────────────────────────────────────────────────────────────

/** A word of a row and where its centre sits across the photo (null: no geometry, order only). */
type Cell = { text: string; cx: number | null };

const usable = (b: OcrBox | undefined): b is OcrBox =>
  b != null && [b.x, b.y, b.width, b.height].every(Number.isFinite) && b.width > 0 && b.height > 0;

const midX = (b: OcrBox): number => b.x + b.width / 2;
const midY = (b: OcrBox): number => b.y + b.height / 2;

/** A line's words, each at its own centre — spread across the line's box when the recognizer gave no word boxes. */
const cellsOf = (line: OcrLine): Cell[] => {
  const words = (line.words ?? []).filter((w) => w.text.trim());
  if (words.length && words.every((w) => usable(w.box))) {
    return words.map((w) => ({ text: w.text, cx: midX(w.box as OcrBox) }));
  }
  const parts = line.text.split(/\s+/).filter(Boolean);
  const box = line.box;
  if (!usable(box)) return parts.map((text) => ({ text, cx: null }));
  const total = Math.max(1, parts.reduce((n, p) => n + p.length, 0) + parts.length - 1);
  let at = 0;
  return parts.map((text) => {
    const cx = box.x + (box.width * (at + text.length / 2)) / total;
    at += text.length + 1;
    return { text, cx };
  });
};

/**
 * The page's tilt (dy per dx) from the lines' own words: a photo taken a little askew must not
 * split a row whose name and numbers the recognizer returned as separate lines.
 */
const tiltOf = (lines: OcrLine[]): number => {
  const slopes: number[] = [];
  for (const line of lines) {
    const boxes = (line.words ?? []).map((w) => w.box).filter(usable);
    if (boxes.length < 2) continue;
    const first = boxes[0];
    const last = boxes[boxes.length - 1];
    const dx = midX(last) - midX(first);
    if (dx < first.height * 2) continue;
    slopes.push((midY(last) - midY(first)) / dx);
  }
  if (!slopes.length) return 0;
  slopes.sort((a, b) => a - b);
  return Math.max(-0.2, Math.min(0.2, slopes[Math.floor(slopes.length / 2)]));
};

/**
 * The table's rows. The recognizer returns a label's columns as separate blocks ("Proteínas"
 * in one, "6.8 g" in another), so lines that share a height on the (de-tilted) page are joined
 * into one row and read left to right. Lines without boxes keep the order they came in.
 */
const rowsOf = (lines: OcrLine[]): Cell[][] => {
  const kept = lines.filter((l) => l.text.trim());
  if (!kept.every((l) => usable(l.box))) return kept.map(cellsOf);
  const tilt = tiltOf(kept);
  const placed = kept
    .map((line) => {
      const box = line.box as OcrBox;
      const mid = midY(box) - tilt * midX(box);
      return { line, top: mid - box.height / 2, bottom: mid + box.height / 2, mid };
    })
    .sort((a, b) => a.mid - b.mid);
  const rows: { top: number; bottom: number; members: typeof placed }[] = [];
  for (const p of placed) {
    const row = rows[rows.length - 1];
    if (row) {
      const overlap = Math.min(row.bottom, p.bottom) - Math.max(row.top, p.top);
      const shorter = Math.min(row.bottom - row.top, p.bottom - p.top);
      if (overlap >= shorter / 2) {
        row.members.push(p);
        row.top = row.members.reduce((s, m) => s + m.top, 0) / row.members.length;
        row.bottom = row.members.reduce((s, m) => s + m.bottom, 0) / row.members.length;
        continue;
      }
    }
    rows.push({ top: p.top, bottom: p.bottom, members: [p] });
  }
  return rows.map((r) =>
    r.members.flatMap((m) => cellsOf(m.line)).sort((a, b) => (a.cx ?? 0) - (b.cx ?? 0)),
  );
};

// ── Text ────────────────────────────────────────────────────────────────────

/**
 * A word that can only be a number with OCR's look-alike letters in it ("1O", "47o", "O,5",
 * "3l", "O,l"), and what may follow it on the same word (a unit, a bracket, a percent sign).
 * A word with any other letter ("sod1o", "oil") is left alone.
 */
const NUMBER_WORD = /^([<(]?)([\doil][\doil.,]*)((?:kcal|kj|mg|g|ml|%|\)|\()*)$/;

const fixNumberWord = (word: string): string => {
  const m = NUMBER_WORD.exec(word);
  if (!m || !/\d|[.,]/.test(m[2])) return word;
  return m[1] + m[2].replace(/o/g, '0').replace(/[il]/g, '1') + m[3];
};

/**
 * OCR's usual slips, fixed where only a number or a unit can stand, never changing the
 * text's length (a token's place in the row is how its column is found): "1O g", "O,5 g",
 * "O g", "l2 g", "kca1", "340 rng", table rules read as "|".
 */
const cleanRow = (text: string): string =>
  text
    .replace(/[|¦_~*•·]/g, ' ')
    .replace(/\S+/g, fixNumberWord)
    .replace(/(^|\s)o(?=\s?m?g(?![a-z]))/g, '$10')
    .replace(/kca[1il]/g, 'kcal')
    .replace(/(\d\s?)rng(?![a-z])/g, '$1mg ')
    .replace(/(\d\s?)grs(?![a-z])/g, '$1g  ')
    .replace(/(\d\s?)gr(?![a-z])/g, '$1g ');

type Span = { start: number; end: number; cx: number | null };
type Line = { text: string; spans: Span[] };

const lineOf = (cells: Cell[]): Line => {
  const spans: Span[] = [];
  let text = '';
  for (const cell of cells) {
    if (text) text += ' ';
    const word = fold(cell.text);
    spans.push({ start: text.length, end: text.length + word.length, cx: cell.cx });
    text += word;
  }
  return { text: cleanRow(text), spans };
};

/** The mean centre of the words a stretch of the row covers. */
const cxAt = (line: Line, start: number, end: number): number | null => {
  const hit = line.spans.filter((s) => s.cx != null && s.start < end && s.end > start);
  return hit.length ? hit.reduce((sum, s) => sum + (s.cx as number), 0) / hit.length : null;
};

// ── Keywords ────────────────────────────────────────────────────────────────

type Kind = LabelNutrient | 'skip' | 'servingSize' | 'col100' | 'colServing' | 'colPackage';

/**
 * Every name the table can print, on folded text. Order matters where two start at the same
 * place: "grasas saturadas" before "grasas", "azúcares añadidos" before "azúcares", "porciones
 * por envase" before "porción". `skip` names what metri does not read, so its numbers never
 * land on a neighbour's line.
 */
const KEYWORDS: readonly (readonly [Kind, string])[] = [
  ['skip', 'calories from fat|calorias de (?:la )?grasa|calorias de grasas?'],
  [
    'skip',
    'servings? per (?:container|package)|porciones (?:por|x) (?:envase|paquete|empaque)|porciones',
  ],
  ['skip', 'contenido neto|net wt|peso neto|peso drenado'],
  ['servingSize', 'tamano de (?:la )?porcion|tamano por porcion|serving size|porcion sugerida'],
  ['skip', 'azucares anadid[oa]s|azucar(?:es)? anadid[oa]s?|includes|incl\\.|added sugars?'],
  [
    'satFat',
    '(?:grasas?|acidos grasos) saturad[oa]s|saturated fat|saturates|saturad[oa]s|sat\\.? fat',
  ],
  [
    'skip',
    '(?:grasas?|acidos grasos) (?:trans|mono ?insaturad[oa]s|poli ?insaturad[oa]s)|trans fat|trans|(?:mono|poly)unsaturated(?: fat)?|colesterol|cholesterol',
  ],
  ['fat', 'grasas? totales|grasa total|total fat|grasas?(?: \\(lipidos\\))?|lipidos|fat'],
  ['sugars', 'azucares totales|total sugars|azucares|azucar|sugars'],
  [
    'carbs',
    'hidratos de carbono(?: disponibles)?|h\\. de carbono|carbohidratos(?: disponibles)?|total carbohydrates?|total carbs?\\.?|carbohydrates?|disponibles',
  ],
  ['fiber', 'fibra(?: dietetica| alimentaria| dietaria)?|dietary fib(?:er|re)|fib(?:er|re)'],
  ['protein', 'prote[il1]nas?|proteins?'],
  ['sodium', 'sod[il1]o|sodium'],
  [
    'skip',
    'sal|salt|potasio|potassium|calcio|calcium|hierro|iron|vitamina?|vitamin|zinc|magnesio|fosforo',
  ],
  ['skip', 'valor diario|daily value|vnr|% ?vd|edulcorantes?|cafeina'],
  ['kcal', 'contenido energetico|valor energetico|energia|energy|calorias|calories|calorie'],
  ['col100', '(?:por|per|cada|en) 100 ?(?:g|ml)|100 ?(?:g|ml)'],
  [
    'colServing',
    'amount per serving|cantidad por porcion|(?:por|per) (?:porcion|serving|racion)|porcion|serving|racion',
  ],
  ['colPackage', '(?:por|per) (?:envase|container|paquete|empaque)|envase|container'],
];

const KEYWORD_RE = new RegExp(KEYWORDS.map(([, src]) => `(${src})(?![a-z])`).join('|'), 'g');

type Hit = { kind: Kind; start: number; end: number };

const hitsIn = (text: string): Hit[] => {
  const hits: Hit[] = [];
  for (const m of text.matchAll(KEYWORD_RE)) {
    const start = m.index ?? 0;
    // A keyword starts a word: "sal" in "salsa" or "fat" in "fatty" is no keyword.
    if (start > 0 && /[a-z]/.test(text[start - 1])) continue;
    const group = m.slice(1).findIndex((g) => g !== undefined);
    hits.push({ kind: KEYWORDS[group][0], start, end: start + m[0].length });
  }
  return hits;
};

const NUTRIENT_KINDS: ReadonlySet<Kind> = new Set<Kind>(LABEL_NUTRIENTS);

// ── Numbers ─────────────────────────────────────────────────────────────────

type Unit = 'kcal' | 'kj' | 'mg' | 'g' | 'ml' | null;
type Token = { value: number; unit: Unit; approx: boolean; cx: number | null };

const TOKEN_RE =
  /(<\s?|menos de |less than )?(\d+(?:[.,]\d+)?|[.,]\d+)(?:\s?(kcal|kj|cal|mg|g|ml)(?![a-z]))?(\s?%)?/g;

const UNIT_WORD_RE = /(?:^|[^a-z])(kcal|kj|mg|g|ml)(?![a-z])/g;

/** "1,966" is a thousand and more where a count of kJ, kcal or mg stands; elsewhere a comma is a decimal. */
const numberOf = (raw: string, unit: Unit): number => {
  const thousands = unit === 'kj' || unit === 'kcal' || unit === 'mg';
  if (thousands && /^[1-9]\d{0,2}[.,]\d{3}$/.test(raw)) return Number(raw.replace(/[.,]/, ''));
  return Number(raw.replace(',', '.'));
};

/** The numbers in a stretch of a row, percentages dropped ("10 %" is a daily value, never an amount). */
const tokensIn = (line: Line, start: number, end: number): Token[] => {
  const part = line.text.slice(start, end);
  const found: { token: Token; at: number; length: number }[] = [];
  for (const m of part.matchAll(TOKEN_RE)) {
    if (m[4]) continue;
    const at = start + (m.index ?? 0);
    const unit: Unit = m[3] === 'cal' ? 'kcal' : ((m[3] as Unit | undefined) ?? null);
    const value = numberOf(m[2], unit);
    if (!Number.isFinite(value)) continue;
    const digitsAt = at + (m[1]?.length ?? 0);
    found.push({
      token: { value, unit, approx: !!m[1], cx: cxAt(line, digitsAt, digitsAt + m[2].length) },
      at: digitsAt,
      length: m[2].length,
    });
  }
  // "1 966 kJ": a thousands space splits one number in two.
  const tokens: Token[] = [];
  for (let i = 0; i < found.length; i++) {
    const a = found[i];
    const b = found[i + 1];
    const joins =
      b != null &&
      a.token.unit === null &&
      !a.token.approx &&
      /^[1-9]\d?$/.test(line.text.slice(a.at, a.at + a.length)) &&
      /^\d{3}$/.test(line.text.slice(b.at, b.at + b.length)) &&
      line.text.slice(a.at + a.length, b.at) === ' ' &&
      (b.token.unit === 'kj' || b.token.unit === 'kcal' || b.token.unit === 'mg');
    if (joins) {
      tokens.push({ ...b.token, value: a.token.value * 1000 + b.token.value, cx: a.token.cx });
      i++;
    } else {
      tokens.push(a.token);
    }
  }
  return tokens;
};

/** A row of numbers and units only: the rest of the line above it, wrapped. */
const valuesOnly = (line: Line): boolean =>
  /\d/.test(line.text) &&
  !/[a-z]/.test(line.text.replace(TOKEN_RE, ' ').replace(UNIT_WORD_RE, ' ').replace(/[()]/g, ' '));

// ── Columns ─────────────────────────────────────────────────────────────────

type ColumnKind = 'per100' | 'serving' | 'package';
type Column = { kind: ColumnKind; cx: number | null };

const COLUMN_OF: Partial<Record<Kind, ColumnKind>> = {
  col100: 'per100',
  colServing: 'serving',
  colPackage: 'package',
};

/**
 * One number per column. With word positions a number belongs to the column whose heading sits
 * nearest above it — one heading read over the RIGHT of two columns takes the right-hand number,
 * never the first; without them, in order — but only when every column has its number, since
 * one number under two headings could belong to either.
 */
const perColumn = (tokens: Token[], columns: Column[]): (Token | undefined)[] => {
  const placed = tokens.every((t) => t.cx != null) && columns.every((c) => c.cx != null);
  if (placed) {
    const best: { token: Token; distance: number }[] = [];
    for (const token of tokens) {
      let at = 0;
      columns.forEach((c, i) => {
        const d = Math.abs((c.cx as number) - (token.cx as number));
        if (d < Math.abs((columns[at].cx as number) - (token.cx as number))) at = i;
      });
      const distance = Math.abs((columns[at].cx as number) - (token.cx as number));
      if (!best[at] || distance < best[at].distance) best[at] = { token, distance };
    }
    return columns.map((_, i) => best[i]?.token);
  }
  if (columns.length === 1) return [tokens[0]];
  return tokens.length >= columns.length
    ? columns.map((_, i) => tokens[i])
    : columns.map(() => undefined);
};

// ── Reading ─────────────────────────────────────────────────────────────────

type Entry = { kind: LabelNutrient; tokens: Token[]; text: string };

const gramsOf = (t: Token): number | null => {
  if (t.approx) return null;
  if (t.unit === 'mg') return t.value / 1000;
  if (t.unit === 'g' || t.unit === null) return t.value;
  return null;
};

const sodiumOf = (t: Token): number | null => {
  if (t.approx) return null;
  if (t.unit === 'g') return t.value * 1000;
  if (t.unit === 'mg' || t.unit === null) return t.value;
  return null;
};

/** Energy per column: kcal as printed, else kJ converted, else bare numbers ("Calories 230"). */
const energyPerColumn = (entry: Entry, columns: Column[]): (number | null)[] => {
  const kcal = entry.tokens.filter((t) => t.unit === 'kcal');
  const kj = entry.tokens.filter((t) => t.unit === 'kj');
  let bare = entry.tokens.filter((t) => t.unit === null);
  // "Contenido energético kJ (kcal) 1966 (470) 590 (141)": the units head the line, pairs follow.
  const kjNamed = /(^|[^a-z])kj(?![a-z])/.test(entry.text);
  const kcalNamed = /kcal|calori/.test(entry.text);
  if (!kcal.length && !kj.length && kjNamed && kcalNamed && bare.length === columns.length * 2) {
    const kcalFirst = entry.text.search(/kcal/) < entry.text.search(/(^|[^a-z])kj(?![a-z])/);
    bare = bare.filter((_, i) => i % 2 === (kcalFirst ? 0 : 1));
  } else if (!kcal.length && !kj.length && kjNamed && !kcalNamed) {
    return perColumn(bare, columns).map((t) => (t && !t.approx ? t.value / KJ_PER_KCAL : null));
  }
  const pick = (tokens: Token[], scale: number): (number | null)[] | null => {
    if (!tokens.length) return null;
    return perColumn(tokens, columns).map((t) => (t && !t.approx ? t.value * scale : null));
  };
  return pick(kcal, 1) ?? pick(kj, 1 / KJ_PER_KCAL) ?? pick(bare, 1) ?? columns.map(() => null);
};

const round = (n: LabelNutrient, v: number, derived: boolean): number => {
  if (n === 'sodium') return Math.round(v);
  // A label prints whole kcal; one worked out from kJ or a serving is rounded the same way.
  if (n === 'kcal') return Math.round(v);
  return derived ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100;
};

/** Whether a per-serving amount is the per-100 g one for a serving of `grams` (within rounding). */
const fits = (perServing: number, per100: number, grams: number): boolean =>
  Math.abs(perServing - (per100 * grams) / 100) <= Math.max(0.6, ((per100 * grams) / 100) * 0.2);

/** Read a nutrition table from the recognizer's lines. */
export const readLabel = (input: OcrLine[]): LabelReading => {
  const lines = rowsOf(input).map(lineOf);
  const entries = new Map<LabelNutrient, Entry>();
  const headings: Column[] = [];
  let servingG: number | null = null;
  let servingFromHeading: number | null = null;
  let servingMl = false;
  let per100Ml = false;
  let firstNutrientRow = Infinity;

  /** Numbers after a keyword, or on the values-only rows under it when its own row has none. */
  const valuesAfter = (row: number, start: number, end: number, needs: (t: Token[]) => boolean) => {
    const line = lines[row];
    let tokens = tokensIn(line, start, end);
    let text = line.text.slice(start, end);
    for (let next = row + 1; next <= row + 2 && !needs(tokens) && lines[next]; next++) {
      if (!valuesOnly(lines[next])) break;
      tokens = [...tokens, ...tokensIn(lines[next], 0, lines[next].text.length)];
      text += ' ' + lines[next].text;
    }
    return { tokens, text };
  };

  lines.forEach((line, row) => {
    const hits = hitsIn(line.text);
    const hasNutrient = hits.some((h) => NUTRIENT_KINDS.has(h.kind));
    hits.forEach((hit, i) => {
      const end = hits[i + 1]?.start ?? line.text.length;
      if (hit.kind === 'servingSize') {
        if (servingG != null) return;
        const { tokens } = valuesAfter(row, hit.end, end, (ts) =>
          ts.some((t) => t.unit === 'g' || t.unit === 'ml'),
        );
        const weighed = tokens.filter((t) => !t.approx && (t.unit === 'g' || t.unit === 'ml'));
        const last = weighed[weighed.length - 1];
        if (last && last.value > 0 && last.value <= 2000) {
          servingG = last.value;
          servingMl = last.unit === 'ml';
        }
        return;
      }
      const column = COLUMN_OF[hit.kind];
      if (column) {
        // A heading row names columns and nothing else, and comes before the nutrients.
        if (hasNutrient || row > firstNutrientRow) return;
        const heading = line.text.slice(hit.start, hit.end);
        const grams =
          column === 'serving'
            ? tokensIn(line, hit.end, end).find((t) => t.unit === 'g' || t.unit === 'ml')
            : undefined;
        const weighed = grams != null && !grams.approx && grams.value > 0 && grams.value <= 2000;
        // "Porción: 30 g" alone on its row states the serving; "Por porción (30 g)" heads a column.
        const statement =
          weighed &&
          !/^(?:por|per|amount|cantidad)\s/.test(heading) &&
          hits.filter((h) => COLUMN_OF[h.kind]).length === 1;
        if (!statement && !headings.some((h) => h.kind === column)) {
          headings.push({ kind: column, cx: cxAt(line, hit.start, hit.end) });
        }
        if (column === 'per100' && /ml/.test(heading)) per100Ml = true;
        if (weighed && servingFromHeading == null) servingFromHeading = grams.value;
        return;
      }
      if (!NUTRIENT_KINDS.has(hit.kind)) return;
      const kind = hit.kind as LabelNutrient;
      if (entries.has(kind)) return;
      const needsKcal = (ts: Token[]) =>
        kind === 'kcal' ? ts.some((t) => t.unit === 'kcal') : ts.length > 0;
      const { tokens, text } = valuesAfter(row, hit.end, end, needsKcal);
      if (!tokens.length) return;
      firstNutrientRow = Math.min(firstNutrientRow, row);
      entries.set(kind, { kind, tokens, text });
    });
  });

  const serving = servingG ?? servingFromHeading;
  const usLike = lines.some((l) =>
    /nutrition facts|amount per serving|serving size|servings? per|daily value/.test(l.text),
  );

  // The columns: as headed (left to right), else what the panel's kind implies.
  let columns: Column[] = [...headings].sort((a, b) =>
    a.cx != null && b.cx != null ? a.cx - b.cx : 0,
  );
  if (!columns.length) {
    const counts = [...entries.values()]
      .filter((e) => e.kind !== 'kcal')
      .map((e) => e.tokens.length);
    const twoUp = counts.filter((c) => c >= 2).length > counts.length / 2;
    columns = usLike
      ? [{ kind: 'serving', cx: null }]
      : twoUp
        ? [
            { kind: 'per100', cx: null },
            { kind: 'serving', cx: null },
          ]
        : [{ kind: 'per100', cx: null }];
  }

  const raw = new Map<LabelNutrient, (number | null)[]>();
  for (const entry of entries.values()) {
    raw.set(
      entry.kind,
      entry.kind === 'kcal'
        ? energyPerColumn(entry, columns)
        : perColumn(entry.tokens, columns).map((t) =>
            t ? (entry.kind === 'sodium' ? sodiumOf(t) : gramsOf(t)) : null,
          ),
    );
  }

  // The serving's weight tells the two columns apart: per serving is per 100 g × grams / 100.
  // A heading misread (or the two swapped) is corrected by the numbers themselves.
  let at100 = columns.findIndex((c) => c.kind === 'per100');
  let atServing = columns.findIndex((c) => c.kind === 'serving');
  // Whether the numbers themselves told the columns apart (a per-serving one that fits).
  let told = false;
  if (serving != null && at100 >= 0 && atServing >= 0) {
    let agree = 0;
    let swapped = 0;
    for (const values of raw.values()) {
      const a = values[at100];
      const b = values[atServing];
      if (a == null || b == null || a <= 0 || b <= 0) continue;
      if (fits(b, a, serving)) agree++;
      if (fits(a, b, serving)) swapped++;
    }
    if (swapped > agree) [at100, atServing] = [atServing, at100];
    told = agree + swapped > 0;
  }

  const values: LabelReading['values'] = {};
  let fromServing = false;
  let fromPer100 = false;
  for (const n of LABEL_NUTRIENTS) {
    const cols = raw.get(n);
    if (!cols) continue;
    const direct = at100 >= 0 ? cols[at100] : null;
    const perServing = atServing >= 0 ? cols[atServing] : null;
    let value: number | null = null;
    let derived = false;
    if (direct != null) value = direct;
    else if (perServing != null && serving != null) {
      value = (perServing * 100) / serving;
      derived = true;
    }
    if (value == null || !(value >= 0) || value > LIMIT[n]) continue;
    values[n] = round(n, value, derived);
    if (derived) fromServing = true;
    else fromPer100 = true;
  }

  const found = LABEL_NUTRIENTS.filter((n) => values[n] !== undefined);
  return {
    values,
    found,
    servingG: serving,
    fromServing,
    perMl: per100Ml || (at100 < 0 && servingMl),
    basisAssumed: !headings.length && !usLike && !told && fromPer100,
  };
};

/** What the New food form takes from a reading, by its field names; absent where the label said nothing. */
export type LabelFields = Partial<
  Record<'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber' | 'serving', number>
>;

export const labelFields = (reading: LabelReading): LabelFields => {
  const { values } = reading;
  const fields: LabelFields = {};
  if (values.kcal !== undefined) fields.kcal = values.kcal;
  if (values.protein !== undefined) fields.protein = values.protein;
  if (values.carbs !== undefined) fields.carbs = values.carbs;
  if (values.fat !== undefined) fields.fat = values.fat;
  if (values.fiber !== undefined) fields.fiber = values.fiber;
  if (reading.servingG != null) fields.serving = reading.servingG;
  return fields;
};
