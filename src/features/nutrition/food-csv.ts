import type { FoodLog } from '@/db/schema';
import { formatNumber } from '@/lib/numbers';
import { fold } from '@/lib/text';

/**
 * The food diary as CSV: the friendly way a history comes in from a spreadsheet,
 * another app or an AI, and the way the diary goes out. One row per entry.
 *
 * RFC 4180 both ways — a field holding the delimiter, a quote or a line break is
 * quoted, and a quote inside it is doubled. Reading forgives what spreadsheets do
 * differently: a UTF-8 BOM, CRLF or LF, Spanish headers, and `;` as the
 * delimiter (Excel in Spanish locales writes it, with decimal commas — the
 * numbers are read in `food-import.ts`). Writing is strict and machine-shaped:
 * comma, CRLF, the English header, dot decimals with no grouping, and a BOM so a
 * spreadsheet reads the accents as UTF-8.
 *
 * Water rides in the same file (2026-12-01): a row with `water_ml` and no food is one drink,
 * its `meal`, `food`, `grams` and nutrients left empty — one file for the whole diary, and a
 * column an older build simply does not read.
 */

/** The columns, in the order the export and the template write them. */
export const FOOD_CSV_COLUMNS = [
  'date',
  'meal',
  'food',
  'grams',
  'kcal',
  'protein_g',
  'carbs_g',
  'fat_g',
  'fiber_g',
  'water_ml',
] as const;

export type FoodCsvColumn = (typeof FOOD_CSV_COLUMNS)[number];

/** A file must name these to hold food; every other column may be left out. */
export const REQUIRED_COLUMNS: readonly FoodCsvColumn[] = ['date', 'meal', 'food', 'kcal'];

/** …or these, to hold only water. */
export const WATER_COLUMNS: readonly FoodCsvColumn[] = ['date', 'water_ml'];

// Header spellings, normalised by `headerKey`. A Map, not an object literal: a
// header (or a JSON key) named `constructor` must not find Object's own.
const ALIASES = new Map<string, FoodCsvColumn>(
  (
    [
      ['date', ['date', 'day', 'fecha', 'dia']],
      ['meal', ['meal', 'meal_type', 'comida', 'tiempo', 'tiempo_de_comida']],
      ['food', ['food', 'food_name', 'name', 'alimento', 'nombre']],
      [
        'grams',
        ['grams', 'grams_g', 'g', 'weight_g', 'amount_g', 'gramos', 'peso_g', 'cantidad_g'],
      ],
      [
        'kcal',
        [
          'kcal',
          'calories',
          'calories_kcal',
          'energy_kcal',
          'calorias',
          'calorias_kcal',
          'energia_kcal',
        ],
      ],
      [
        'protein_g',
        ['protein_g', 'protein', 'proteins', 'proteina_g', 'proteina', 'proteinas', 'proteinas_g'],
      ],
      [
        'carbs_g',
        [
          'carbs_g',
          'carbs',
          'carbohydrates',
          'carbohydrates_g',
          'carbohidratos_g',
          'carbohidratos',
          'hidratos',
          'hidratos_g',
          'hidratos_de_carbono',
        ],
      ],
      ['fat_g', ['fat_g', 'fat', 'fats', 'grasa_g', 'grasa', 'grasas', 'grasas_g']],
      ['fiber_g', ['fiber_g', 'fiber', 'fibre', 'fibre_g', 'fibra_g', 'fibra']],
      ['water_ml', ['water_ml', 'water', 'agua_ml', 'agua']],
    ] as const
  ).flatMap(([column, names]) => names.map((name) => [name, column] as const)),
);

/** "Protein (g)", "proteína_g", "proteinG" → `protein_g`; anything else → null. */
export const headerKey = (header: string): string =>
  fold(header.replace(/([a-z])([A-Z])/g, '$1_$2'))
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

/** The column a header (or a JSON entry's key) names, in English or Spanish. */
export const columnOf = (header: string): FoodCsvColumn | null =>
  ALIASES.get(headerKey(header)) ?? null;

/** One record as a spreadsheet numbers it: the header is row 1, and a blank line is a row too. */
export type CsvRecord = { row: number; fields: string[] };

const BOM = '\uFEFF';

/** `;` when the first line holds more of them than commas outside quotes, else `,`. */
const delimiterOf = (text: string): ',' | ';' => {
  let commas = 0;
  let semicolons = 0;
  let quoted = false;
  for (const c of text) {
    if (c === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (c === '\n' || c === '\r') break;
    else if (c === ',') commas += 1;
    else if (c === ';') semicolons += 1;
  }
  return semicolons > commas ? ';' : ',';
};

/** Every record of a CSV text. A quoted field keeps its delimiters, quotes (doubled) and line
 * breaks; an unclosed quote runs to the end rather than failing the file. */
export const readCsv = (text: string): CsvRecord[] => {
  const src = text.startsWith(BOM) ? text.slice(1) : text;
  const delimiter = delimiterOf(src);
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let row = 1;
  const endRecord = () => {
    fields.push(field);
    records.push({ row, fields });
    fields = [];
    field = '';
    row += 1;
  };
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (src[i + 1] === '"') {
        field += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && field.trim() === '') {
      // Opens a quoted field — after spaces too: `2026-03-02, lunch, "Rice, white"` is
      // how an assistant writes one, and splitting it on its comma lost the row.
      quoted = true;
      field = '';
    } else if (c === delimiter) {
      fields.push(field);
      field = '';
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && src[i + 1] === '\n') i += 1;
      endRecord();
    } else field += c;
  }
  // The last line needs no line break.
  if (field !== '' || fields.length) endRecord();
  return records;
};

type Cell = string | number | null;

// `;` too: Excel in a Spanish locale splits on it even in a comma file.
const NEEDS_QUOTES = /[",;\r\n]/;

const cell = (value: Cell): string => {
  const text = value == null ? '' : typeof value === 'number' ? formatNumber(value) : value;
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const writeCsv = (rows: readonly (readonly Cell[])[]): string =>
  `${BOM}${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;

export type DiaryRow = Pick<
  FoodLog,
  'date' | 'meal' | 'name' | 'grams' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG'
>;

export type WaterRow = { date: string; ml: number };

const foodCells = (r: DiaryRow): Cell[] => [
  r.date,
  r.meal,
  r.name,
  r.grams,
  r.kcal,
  r.proteinG,
  r.carbsG,
  r.fatG,
  r.fiberG,
  null,
];

const waterCells = (r: WaterRow): Cell[] => [
  r.date,
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  null,
  r.ml,
];

/**
 * The diary as the CSV export writes it: the English header, then one row per entry, day by
 * day — each day's food in the order given (by meal, as `diaryRows` sorts it), then its water.
 */
export const diaryCsv = (rows: readonly DiaryRow[], water: readonly WaterRow[] = []): string => {
  const byDay = new Map<string, Cell[][]>();
  const push = (day: string, cells: Cell[]) => {
    const list = byDay.get(day);
    if (list) list.push(cells);
    else byDay.set(day, [cells]);
  };
  for (const r of rows) push(r.date, foodCells(r));
  for (const w of water) push(w.date, waterCells(w));
  const days = [...byDay.keys()].sort();
  return writeCsv([FOOD_CSV_COLUMNS, ...days.flatMap((day) => byDay.get(day) ?? [])]);
};

/** The template to fill: the header alone, exactly as the export writes it. */
export const foodCsvTemplate = (): string => writeCsv([FOOD_CSV_COLUMNS]);
