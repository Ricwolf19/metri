import type { Locale } from '@/i18n';

import { FOOD_CSV_COLUMNS } from './food-csv';

/** LLM prompt that interviews the lifter about what they ate and writes the food CSV the
 * Nutrition tab imports. Out of the i18n dictionaries for the same reason as the training one
 * (`plan/import-prompt.ts`). The header and the meal words stay English in both languages:
 * they are the file's keys, and the importer reads them in either. */

const HEADER = FOOD_CSV_COLUMNS.join(',');

/** The CSV the prompt ends on — a real file (a test imports it), quoting, an empty cell, the
 * Other meal and a drink of water included. */
export const FOOD_EXAMPLE = `${HEADER}
2026-03-02,breakfast,Rolled oats,60,227,8,40,4,6,
2026-03-02,breakfast,Whole milk,250,153,8,12,8,0,
2026-03-02,lunch,"Chicken breast, grilled",150,248,46,0,5.4,0,
2026-03-02,snack,Protein bar,,210,20,22,7,3,
2026-03-02,other,Whey shake,30,120,24,3,1.5,0,
2026-03-02,,,,,,,,,500`;

const RULES_EN = `Rules:
- Output ONLY the CSV, no prose, no markdown fences. If you can create files, give me one named metri-food.csv.
- The first line is exactly this header: ${HEADER}
- One row per food eaten, and one row per drink of water.
- date: the day it was eaten or drunk, as YYYY-MM-DD.
- meal: exactly one of breakfast, lunch, dinner, snack, other (anything that fits no meal, like a shake before training).
- food: a short name; wrap it in double quotes when it contains a comma.
- grams: the amount eaten in grams; leave it empty when unknown.
- kcal, protein_g, carbs_g, fat_g, fiber_g: totals for THAT amount (not per 100 g), plain numbers with a dot for decimals and no thousands separator; fiber_g may be empty.
- water_ml: empty on a food row. A drink of water is its own row: the date and water_ml (the millilitres drunk), every other column empty. Drinks with calories (milk, juice, a shake) are food rows.
- When I don't know the values, estimate them from standard nutrition tables. Never add food I did not mention.`;

const RULES_ES = `Reglas:
- Devuelve SOLO el CSV, sin prosa ni bloques markdown. Si puedes crear archivos, dame uno llamado metri-food.csv.
- La primera línea es exactamente este encabezado, en inglés: ${HEADER}
- Una fila por alimento consumido y una fila por cada vez que tomé agua; los nombres de los alimentos, en español.
- date: el día en que se comió o se tomó, como YYYY-MM-DD.
- meal: exactamente uno de breakfast (desayuno), lunch (comida), dinner (cena), snack (colación), other (lo que no cae en ninguna comida, como un licuado antes de entrenar).
- food: un nombre corto; ponlo entre comillas dobles si lleva una coma.
- grams: la cantidad consumida en gramos; déjalo vacío si no se sabe.
- kcal, protein_g, carbs_g, fat_g, fiber_g: totales de ESA cantidad (no por 100 g), números simples con punto decimal y sin separador de miles; fiber_g puede ir vacío.
- water_ml: vacío en las filas de comida. El agua va en su propia fila: la fecha y water_ml (los mililitros que tomé), todas las demás columnas vacías. Las bebidas con calorías (leche, jugo, un licuado) son filas de comida.
- Si no sé los valores, estímalos con tablas de nutrición estándar. Nunca agregues comida que no te haya mencionado.`;

export const buildFoodPrompt = (locale: Locale): string =>
  locale === 'es'
    ? `Eres un asistente que genera un archivo de diario de comidas para metri (una app de entrenamiento y nutrición). Pregúntame qué comí y cuánta agua tomé, día por día y comida por comida, con las cantidades que recuerde. Cuando tengas suficiente información, genera el CSV siguiendo exactamente estas reglas y este ejemplo.\n\n${RULES_ES}\n\nEjemplo:\n${FOOD_EXAMPLE}`
    : `You are an assistant that writes a food diary file for metri (a training and nutrition app). Ask me what I ate and how much water I drank, day by day and meal by meal, with the amounts I remember. Once you have enough information, produce the CSV following exactly these rules and this example.\n\n${RULES_EN}\n\nExample:\n${FOOD_EXAMPLE}`;
