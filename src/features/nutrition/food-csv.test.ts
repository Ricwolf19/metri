import { describe, expect, it } from 'vitest';

import { columnOf, diaryCsv, foodCsvTemplate, readCsv, type DiaryRow } from './food-csv';

const HEADER = 'date,meal,food,grams,kcal,protein_g,carbs_g,fat_g,fiber_g,water_ml';

describe('readCsv', () => {
  it('keeps delimiters, doubled quotes and line breaks inside a quoted field', () => {
    const text = 'a,b,c\r\n"Rice, white","say ""hi""","two\nlines"\r\nx,y,z';
    expect(readCsv(text)).toEqual([
      { row: 1, fields: ['a', 'b', 'c'] },
      { row: 2, fields: ['Rice, white', 'say "hi"', 'two\nlines'] },
      { row: 3, fields: ['x', 'y', 'z'] },
    ]);
  });

  it('drops a UTF-8 BOM and takes LF, CRLF and CR alike', () => {
    expect(readCsv('\uFEFFdate,meal\na,b\r\nc,d\re,f').map((r) => r.fields)).toEqual([
      ['date', 'meal'],
      ['a', 'b'],
      ['c', 'd'],
      ['e', 'f'],
    ]);
  });

  it('splits on semicolons when the header does, leaving decimal commas whole', () => {
    expect(readCsv('fecha;kcal\n2026-03-02;12,5').map((r) => r.fields)).toEqual([
      ['fecha', 'kcal'],
      ['2026-03-02', '12,5'],
    ]);
  });

  it('numbers rows as a spreadsheet does: a blank line counts, a quoted line break does not', () => {
    expect(readCsv('h\n\n"a\nb"\nc').map((r) => r.row)).toEqual([1, 2, 3, 4]);
  });

  it('opens a quoted field after spaces, the way an assistant writes one', () => {
    expect(readCsv('a, "Rice, white", 3')[0].fields).toEqual(['a', 'Rice, white', ' 3']);
  });

  it('runs an unclosed quote to the end rather than failing the file', () => {
    expect(readCsv('a,"b,c')[0].fields).toEqual(['a', 'b,c']);
  });
});

describe('columnOf', () => {
  it.each([
    ['date', 'date'],
    ['Fecha', 'date'],
    ['MEAL', 'meal'],
    ['comida', 'meal'],
    ['Food', 'food'],
    ['alimento', 'food'],
    ['Gramos', 'grams'],
    ['Calories (kcal)', 'kcal'],
    ['calorías', 'kcal'],
    ['Protein (g)', 'protein_g'],
    ['proteína_g', 'protein_g'],
    ['proteinG', 'protein_g'],
    ['Carbohidratos', 'carbs_g'],
    ['Grasa (g)', 'fat_g'],
    ['fibra_g', 'fiber_g'],
    ['fiberG', 'fiber_g'],
  ])('reads %s as %s', (header, column) => {
    expect(columnOf(header)).toBe(column);
  });

  it("names no column for an unknown header, Object's own names included", () => {
    expect(columnOf('notes')).toBeNull();
    expect(columnOf('constructor')).toBeNull();
    expect(columnOf('__proto__')).toBeNull();
  });
});

describe('diaryCsv', () => {
  const rows: DiaryRow[] = [
    {
      date: '2026-03-02',
      meal: 'lunch',
      name: 'Chicken breast, grilled',
      grams: 150,
      kcal: 248,
      proteinG: 46.5,
      carbsG: 0,
      fatG: 5.4,
      fiberG: 0,
    },
    {
      date: '2026-03-02',
      meal: 'snack',
      name: 'Bar "max"',
      grams: null,
      kcal: 210,
      proteinG: 20,
      carbsG: 22.25,
      fatG: 7.000000000000001,
      fiberG: 3,
    },
  ];

  it('writes the English header, machine numbers, and quotes only what needs them', () => {
    expect(diaryCsv(rows)).toBe(
      `\uFEFF${HEADER}\r\n` +
        '2026-03-02,lunch,"Chicken breast, grilled",150,248,46.5,0,5.4,0,\r\n' +
        '2026-03-02,snack,"Bar ""max""",,210,20,22.25,7,3,\r\n',
    );
  });

  it("writes each day's water after its food, a drink as the date and its ml alone", () => {
    const water = [
      { date: '2026-03-01', ml: 500 },
      { date: '2026-03-02', ml: 250 },
    ];
    expect(diaryCsv(rows, water).split('\r\n').slice(1, -1)).toEqual([
      '2026-03-01,,,,,,,,,500',
      '2026-03-02,lunch,"Chicken breast, grilled",150,248,46.5,0,5.4,0,',
      '2026-03-02,snack,"Bar ""max""",,210,20,22.25,7,3,',
      '2026-03-02,,,,,,,,,250',
    ]);
  });

  it('reads back as it was written', () => {
    const [header, ...body] = readCsv(diaryCsv(rows));
    expect(header.fields.join(',')).toBe(HEADER);
    expect(body.map((r) => r.fields[2])).toEqual(['Chicken breast, grilled', 'Bar "max"']);
  });

  it('writes the template as the header alone', () => {
    expect(foodCsvTemplate()).toBe(`\uFEFF${HEADER}\r\n`);
  });
});
