import { describe, expect, it } from 'vitest';

import { labelFields, readLabel, type OcrLine } from './label-parse';

/** OCR text with no geometry: one recognized line per text line, in reading order. */
const text = (s: string): OcrLine[] =>
  s
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ text: t }));

/**
 * A photo as ML Kit returns it: each cell of a row is its own line with word boxes, rows
 * 46 px apart. `byColumn` returns the lines block by block (every name, then every number of
 * a column), as the recognizer does with a ruled table; `tilt` slopes the page (dy per dx).
 */
const photo = (
  rows: [string, number][][],
  { tilt = 0, byColumn = false }: { tilt?: number; byColumn?: boolean } = {},
): OcrLine[] => {
  const lines: (OcrLine & { left: number; top: number })[] = [];
  rows.forEach((cells, r) =>
    cells.forEach(([cell, x]) => {
      const top = 100 + r * 46;
      let cursor = x;
      const words = cell.split(' ').map((w) => {
        const width = w.length * 14;
        const box = { x: cursor, y: top + tilt * (cursor + width / 2), width, height: 28 };
        cursor += width + 10;
        return { text: w, box };
      });
      const ys = words.map((w) => w.box.y);
      const y = Math.min(...ys);
      lines.push({
        text: cell,
        box: { x, y, width: cursor - 10 - x, height: 28 + Math.max(...ys) - y },
        words,
        left: x,
        top: y,
      });
    }),
  );
  const ordered = byColumn
    ? [...lines].sort(
        (a, b) => Math.round(a.left / 100) - Math.round(b.left / 100) || a.top - b.top,
      )
    : lines;
  return ordered.map(({ text: t, box, words }) => ({ text: t, box, words }));
};

describe('readLabel — Mexican NOM-051 tables', () => {
  it('reads the per-100 g column of a two-column table', () => {
    const r = readLabel(
      text(`
        DECLARACIÓN NUTRIMENTAL
        Tamaño de la porción 30 g
        Porciones por envase: aprox. 10
        Por 100 g Por porción
        Contenido energético 1966 kJ (470 kcal) 590 kJ (141 kcal)
        Proteínas 6.8 g 2.0 g
        Grasas totales 23 g 6.9 g
        Grasas saturadas 10 g 3.0 g
        Grasas trans 0 mg 0 mg
        Hidratos de carbono disponibles 59 g 17.7 g
        Azúcares 29 g 8.7 g
        Azúcares añadidos 27 g 8.1 g
        Fibra dietética 2.5 g 0.8 g
        Sodio 340 mg 102 mg
      `),
    );
    expect(r.values).toEqual({
      kcal: 470,
      protein: 6.8,
      fat: 23,
      satFat: 10,
      carbs: 59,
      sugars: 29,
      fiber: 2.5,
      sodium: 340,
    });
    expect(r.found).toEqual([
      'kcal',
      'protein',
      'fat',
      'satFat',
      'carbs',
      'sugars',
      'fiber',
      'sodium',
    ]);
    expect(r.servingG).toBe(30);
    expect(r.fromServing).toBe(false);
    expect(r.perMl).toBe(false);
  });

  it('joins a row the recognizer split into a name block and number blocks, on a tilted photo', () => {
    const rows: [string, number][][] = [
      [['Tamaño de la porción 40 g', 40]],
      [
        ['Por 100 g', 520],
        ['Por porción', 720],
      ],
      [
        ['Contenido energético', 40],
        ['1630 kJ (390 kcal)', 470],
        ['652 kJ (156 kcal)', 690],
      ],
      [
        ['Proteínas', 40],
        ['12.5 g', 540],
        ['5.0 g', 740],
      ],
      [
        ['Grasas totales', 40],
        ['8.0 g', 540],
        ['3.2 g', 740],
      ],
      [
        ['Hidratos de carbono disponibles', 40],
        ['64 g', 540],
        ['25.6 g', 740],
      ],
      [
        ['Fibra dietética', 40],
        ['6.0 g', 540],
        ['2.4 g', 740],
      ],
      [
        ['Sodio', 40],
        ['410 mg', 540],
        ['164 mg', 740],
      ],
    ];
    const r = readLabel(photo(rows, { tilt: 0.035, byColumn: true }));
    expect(r.values).toEqual({
      kcal: 390,
      protein: 12.5,
      fat: 8,
      carbs: 64,
      fiber: 6,
      sodium: 410,
    });
    expect(r.servingG).toBe(40);
  });

  it('tolerates the usual OCR slips: O for 0, l for 1, decimal commas, kca1, rng, a spaced thousand', () => {
    const r = readLabel(
      text(`
        Tamaño de la porción: 25 g
        Por 1OO g | Por porción
        Contenido energético 1 966 kJ (47O kca1) 49l kJ (118 kcal)
        Prote1nas 6,8 g 1,7 g
        Grasas totales 2O,5 g 5,1 g
        Grasas saturadas 1O g 2,5 g
        Hidratos de carbono disponibles 6O g 15 g
        Azúcares 3l g 7,8 g
        Fibra dietética O,5 g O,l g
        Sod1o 34O rng 85 rng
      `),
    );
    expect(r.values).toEqual({
      kcal: 470,
      protein: 6.8,
      fat: 20.5,
      satFat: 10,
      carbs: 60,
      sugars: 31,
      fiber: 0.5,
      sodium: 340,
    });
  });

  it('reads kcal printed before kJ', () => {
    const r = readLabel(
      text(`
        Por 100 g Por porción
        Contenido energético 245 kcal (1025 kJ) 74 kcal (308 kJ)
        Proteínas 3.1 g 0.9 g
      `),
    );
    expect(r.values.kcal).toBe(245);
    expect(r.values.protein).toBe(3.1);
  });

  it('turns kJ into kcal when the table prints only kJ', () => {
    const r = readLabel(
      text(`
        Por 100 g
        Contenido energético 1966 kJ
        Proteínas 6.8 g
      `),
    );
    expect(r.values.kcal).toBe(470);
  });

  it('pairs "kJ (kcal)" named once in the row with the bare numbers under each column', () => {
    const r = readLabel(
      text(`
        Por 100 g Por porción
        Contenido energético kJ (kcal) 1966 (470) 590 (141)
        Proteínas 6.8 g 2.0 g
      `),
    );
    expect(r.values.kcal).toBe(470);
  });

  it('reads a drink per 100 ml, with its serving in ml', () => {
    const r = readLabel(
      text(`
        Tamaño de la porción 355 ml
        Por 100 ml Por porción
        Contenido energético 176 kJ (42 kcal) 625 kJ (149 kcal)
        Proteínas 0 g 0 g
        Grasas totales 0 g 0 g
        Hidratos de carbono disponibles 10.6 g 37.6 g
        Azúcares 10.6 g 37.6 g
        Sodio 10 mg 36 mg
      `),
    );
    expect(r.values).toEqual({
      kcal: 42,
      protein: 0,
      fat: 0,
      carbs: 10.6,
      sugars: 10.6,
      sodium: 10,
    });
    expect(r.perMl).toBe(true);
    expect(r.servingG).toBe(355);
  });

  it('works out per 100 g from a per-serving table and its grams', () => {
    const r = readLabel(
      text(`
        Información nutrimental
        Tamaño de la porción 1 pieza (45 g)
        Cantidad por porción
        Contenido energético 836 kJ (200 kcal)
        Proteínas 3 g
        Grasas (lípidos) 9 g
        Carbohidratos 27 g
        Azúcares 14 g
        Fibra dietética 1 g
        Sodio 120 mg
      `),
    );
    expect(r.values).toEqual({
      kcal: 444,
      protein: 6.7,
      fat: 20,
      carbs: 60,
      sugars: 31.1,
      fiber: 2.2,
      sodium: 267,
    });
    expect(r.fromServing).toBe(true);
    expect(r.servingG).toBe(45);
  });

  it('follows the headings when the serving column comes first', () => {
    const rows: [string, number][][] = [
      [
        ['Por porción (30 g)', 470],
        ['Por 100 g', 700],
      ],
      [
        ['Contenido energético', 40],
        ['141 kcal', 490],
        ['470 kcal', 710],
      ],
      [
        ['Proteínas', 40],
        ['2.0 g', 500],
        ['6.8 g', 720],
      ],
      [
        ['Fibra dietética', 40],
        ['0.8 g', 500],
        ['2.5 g', 720],
      ],
    ];
    const r = readLabel(photo(rows));
    expect(r.values).toEqual({ kcal: 470, protein: 6.8, fiber: 2.5 });
    expect(r.servingG).toBe(30);
  });

  it('places a lone number under its own heading by position', () => {
    const rows: [string, number][][] = [
      [['Tamaño de la porción 30 g', 40]],
      [
        ['Por 100 g', 500],
        ['Por porción', 700],
      ],
      [
        ['Proteínas', 40],
        ['6.8 g', 520],
        ['2.0 g', 720],
      ],
      // The per-100 g number did not come out: the one there is the serving's.
      [
        ['Grasas totales', 40],
        ['6.9 g', 720],
      ],
    ];
    const r = readLabel(photo(rows));
    expect(r.values.protein).toBe(6.8);
    // Worked out from the serving instead (6.9 g in 30 g), never the serving's number as is.
    expect(r.values.fat).toBe(23);
    expect(r.fromServing).toBe(true);
  });

  // One heading read over the RIGHT of two columns: the per-serving numbers on its left used to
  // fill the form as if they were per 100 g.
  it('places every number under a lone heading by position, not by order', () => {
    const rows: [string, number][][] = [
      [['Por 100 g', 700]],
      [
        ['Contenido energético', 40],
        ['141 kcal', 520],
        ['470 kcal', 720],
      ],
      [
        ['Proteínas', 40],
        ['2.0 g', 520],
        ['6.8 g', 720],
      ],
    ];
    const r = readLabel(photo(rows));
    expect(r.values).toEqual({ kcal: 470, protein: 6.8 });
    expect(r.basisAssumed).toBe(false);
  });

  it('takes "Porción: 30 g" alone on its row as the serving, not as a column', () => {
    const r = readLabel(
      text(`
        Porción: 30 g
        Por 100 g
        Contenido energético 470 kcal
        Proteínas 6.8 g
      `),
    );
    expect(r.values).toEqual({ kcal: 470, protein: 6.8 });
    expect(r.servingG).toBe(30);
    expect(r.fromServing).toBe(false);
  });

  it('never guesses which column a lone number belongs to without positions', () => {
    const r = readLabel(
      text(`
        Por 100 g Por porción
        Proteínas 6.8 g 2.0 g
        Fibra dietética 2.5 g
      `),
    );
    expect(r.values.protein).toBe(6.8);
    expect(r.found).not.toContain('fiber');
  });

  it('tells the columns apart by the serving when the headings were not read', () => {
    const r = readLabel(
      text(`
        Tamaño de la porción 40 g
        Contenido energético 156 kcal 390 kcal
        Proteínas 5.0 g 12.5 g
        Grasas totales 3.2 g 8.0 g
        Hidratos de carbono 25.6 g 64 g
      `),
    );
    expect(r.values).toEqual({ kcal: 390, protein: 12.5, fat: 8, carbs: 64 });
    // The numbers themselves told the basis.
    expect(r.basisAssumed).toBe(false);
  });

  // A photo that cut the heading off: one column read as per 100 g, and the scan must say so.
  it('says when it took a lone column as per 100 g with no heading to tell it', () => {
    const r = readLabel(
      text(`
        Contenido energético 141 kcal
        Proteínas 2.0 g
      `),
    );
    expect(r.values).toEqual({ kcal: 141, protein: 2 });
    expect(r.basisAssumed).toBe(true);
    // A heading read, it is no assumption.
    const headed = readLabel(text('Por 100 g\nContenido energético 141 kcal\nProteínas 2.0 g'));
    expect(headed.basisAssumed).toBe(false);
  });

  it('reads the numbers wrapped onto the line under a name', () => {
    const r = readLabel(
      text(`
        Por 100 g Por porción
        Proteínas
        6.8 g 2.0 g
        Sodio
        0.34 g 0.10 g
      `),
    );
    expect(r.values.protein).toBe(6.8);
    expect(r.values.sodium).toBe(340);
  });

  it('ignores the package text around the table', () => {
    const r = readLabel(
      text(`
        GALLETAS DE AVENA
        Contenido neto 300 g
        Ingredientes: harina de trigo, azúcar, grasa vegetal, avena (12 %), sal, bicarbonato.
        Porciones por envase: 10
        Tamaño de la porción 30 g
        Por 100 g Por porción
        Contenido energético 1966 kJ (470 kcal) 590 kJ (141 kcal)
        Proteínas 6.8 g 2.0 g
        Consérvese en un lugar fresco y seco.
      `),
    );
    expect(r.values).toEqual({ kcal: 470, protein: 6.8 });
    expect(r.servingG).toBe(30);
  });

  it('drops a number no label could print (a lost decimal point)', () => {
    const r = readLabel(
      text(`
        Por 100 g
        Proteínas 68 g
        Grasas totales 230 g
      `),
    );
    expect(r.values.protein).toBe(68);
    expect(r.found).not.toContain('fat');
  });

  it('finds nothing in a photo without a table', () => {
    const r = readLabel(text('Hecho en México\nConsérvese en refrigeración\nLote 2026-11'));
    expect(r).toEqual({
      values: {},
      found: [],
      servingG: null,
      fromServing: false,
      perMl: false,
      basisAssumed: false,
    });
    expect(readLabel([])).toEqual(r);
  });
});

describe('readLabel — US Nutrition Facts', () => {
  it('works a per-serving panel out per 100 g, skipping daily values and added sugars', () => {
    const r = readLabel(
      text(`
        Nutrition Facts
        8 servings per container
        Serving size 2/3 cup (55g)
        Amount per serving
        Calories 230
        % Daily Value*
        Total Fat 8g 10%
        Saturated Fat 1g 5%
        Trans Fat 0g
        Cholesterol 0mg 0%
        Sodium 160mg 7%
        Total Carbohydrate 37g 13%
        Dietary Fiber 4g 14%
        Total Sugars 12g
        Includes 10g Added Sugars 20%
        Protein 3g
        Vitamin D 2mcg 10%
      `),
    );
    expect(r.values).toEqual({
      kcal: 418,
      fat: 14.5,
      satFat: 1.8,
      sodium: 291,
      carbs: 67.3,
      fiber: 7.3,
      sugars: 21.8,
      protein: 5.5,
    });
    expect(r.servingG).toBe(55);
    expect(r.fromServing).toBe(true);
  });

  it('reads a panel whose big calories and percentages came out as separate lines', () => {
    const rows: [string, number][][] = [
      [['Nutrition Facts', 40]],
      [['Serving size 1 bar (40g)', 40]],
      [['Amount per serving', 40]],
      [
        ['Calories', 40],
        ['190', 520],
      ],
      [['% Daily Value*', 500]],
      [
        ['Total Fat 7g', 40],
        ['9%', 600],
      ],
      [
        ['Sodium 95mg', 40],
        ['4%', 600],
      ],
      [
        ['Total Carbohydrate 29g', 40],
        ['11%', 600],
      ],
      [
        ['Dietary Fiber <1g', 40],
        ['2%', 600],
      ],
      [['Protein 4g', 40]],
    ];
    const r = readLabel(photo(rows, { byColumn: true }));
    expect(r.values).toEqual({ kcal: 475, fat: 17.5, sodium: 238, carbs: 72.5, protein: 10 });
    // "<1g" is a bound, not an amount: left for the lifter.
    expect(r.found).not.toContain('fiber');
  });
});

describe('labelFields', () => {
  it('maps what was read onto the New food form, and nothing else', () => {
    const r = readLabel(
      text(`
        Tamaño de la porción 30 g
        Por 100 g Por porción
        Contenido energético 1966 kJ (470 kcal) 590 kJ (141 kcal)
        Proteínas 6.8 g 2.0 g
        Grasas saturadas 10 g 3.0 g
        Sodio 340 mg 102 mg
      `),
    );
    expect(labelFields(r)).toEqual({ kcal: 470, protein: 6.8, serving: 30 });
  });
});
