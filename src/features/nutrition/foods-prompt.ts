import type { Locale } from '@/i18n';

import { FOODS_FILE_VERSION } from './food-import';

/** LLM prompt that turns a recipe, or a list of products with their labels, into the foods and
 * recipes file the Nutrition tab imports (`food-import.ts`, the fourth shape). Out of the i18n
 * dictionaries like the other prompts (`food-prompt.ts`, `plan/import-prompt.ts`). The keys stay
 * English in both languages: they are the file's, and the importer reads them. */

/** The file the prompt ends on — a real one (a test imports it): a packaged food per 100 g with
 * its serving, and a recipe whose ingredients carry the totals of their amounts. */
export const FOODS_EXAMPLE = JSON.stringify(
  {
    metri: 'foods',
    version: FOODS_FILE_VERSION,
    foods: [
      {
        name: 'Corn tortillas',
        serving_g: 30,
        kcal_100g: 218,
        protein_100g: 5.7,
        carbs_100g: 44.6,
        fat_100g: 2.9,
        fiber_100g: 6.3,
      },
    ],
    recipes: [
      {
        name: 'Chicken tinga',
        servings: 4,
        cooked_g: 800,
        ingredients: [
          {
            food: 'Chicken breast, raw',
            grams: 500,
            kcal: 600,
            protein_g: 112.5,
            carbs_g: 0,
            fat_g: 13,
            fiber_g: 0,
          },
          {
            food: 'Tomato',
            grams: 300,
            kcal: 54,
            protein_g: 2.6,
            carbs_g: 11.7,
            fat_g: 0.6,
            fiber_g: 3.6,
          },
          {
            food: 'Onion',
            grams: 100,
            kcal: 40,
            protein_g: 1.1,
            carbs_g: 9.3,
            fat_g: 0.1,
            fiber_g: 1.7,
          },
          {
            food: 'Chipotle in adobo',
            grams: 30,
            kcal: 25,
            protein_g: 0.6,
            carbs_g: 3.9,
            fat_g: 1,
            fiber_g: 1.5,
          },
          {
            food: 'Vegetable oil',
            grams: 15,
            kcal: 133,
            protein_g: 0,
            carbs_g: 0,
            fat_g: 15,
            fiber_g: 0,
          },
        ],
      },
    ],
  },
  null,
  2,
);

const RULES_EN = `Rules:
- Output ONLY the JSON, no prose, no markdown fences. If you can create files, give me one named metri-foods.json.
- The top level is exactly {"metri": "foods", "version": ${FOODS_FILE_VERSION}, "foods": [...], "recipes": [...]}; either list may be empty.
- foods: one per product or single food I list, with its values PER 100 g, as a label's 100 g column prints them: name, serving_g (the label's serving or portion in grams; 100 when there is none), kcal_100g, protein_100g, carbs_100g, fat_100g, fiber_100g.
- recipes: one per dish: name, servings (how many portions the whole dish makes, a whole number), cooked_g (what the whole dish weighs once cooked; only when I tell you, otherwise leave it out), ingredients.
- ingredients: one per ingredient of the WHOLE dish: food (a short name), grams (turn cups, spoons and pieces into grams), and kcal, protein_g, carbs_g, fat_g, fiber_g as totals for THAT amount, not per 100 g.
- Numbers are plain numbers with a dot for decimals and no thousands separator.
- When a label or a recipe leaves a value out, estimate it from standard nutrition tables. Never add a food or an ingredient I did not mention.`;

const RULES_ES = `Reglas:
- Devuelve SOLO el JSON, sin prosa ni bloques markdown. Si puedes crear archivos, dame uno llamado metri-foods.json.
- El nivel superior es exactamente {"metri": "foods", "version": ${FOODS_FILE_VERSION}, "foods": [...], "recipes": [...]}; cualquiera de las dos listas puede ir vacía. Las claves van en inglés; los nombres de los alimentos, en español.
- foods: uno por cada producto o alimento suelto que te dé, con sus valores POR 100 g, como los imprime la columna de 100 g de la etiqueta: name, serving_g (la porción de la etiqueta en gramos; 100 si no trae), kcal_100g, protein_100g, carbs_100g, fat_100g, fiber_100g.
- recipes: una por platillo: name, servings (cuántas porciones rinde el platillo completo, un número entero), cooked_g (lo que pesa el platillo completo ya cocinado; solo si te lo digo, si no, omítelo), ingredients.
- ingredients: uno por ingrediente del platillo COMPLETO: food (un nombre corto), grams (convierte tazas, cucharadas y piezas a gramos), y kcal, protein_g, carbs_g, fat_g, fiber_g como totales de ESA cantidad, no por 100 g.
- Los números van sin formato: punto decimal y sin separador de miles.
- Si la etiqueta o la receta no trae algún valor, estímalo con tablas de nutrición estándar. Nunca agregues un alimento o un ingrediente que no te haya mencionado.`;

export const buildFoodsPrompt = (locale: Locale): string =>
  locale === 'es'
    ? `Eres un asistente que genera un archivo de alimentos y recetas para metri (una app de entrenamiento y nutrición). Te voy a pegar una receta (o varias) o una lista de productos con su etiqueta nutrimental. Si no te doy ninguna de las dos, pídemelas primero. Luego genera el JSON siguiendo exactamente estas reglas y este ejemplo.\n\n${RULES_ES}\n\nEjemplo:\n${FOODS_EXAMPLE}`
    : `You are an assistant that writes a file of foods and recipes for metri (a training and nutrition app). I will paste a recipe (or several), or a list of products with their nutrition labels. If I give you neither, ask me for them first. Then produce the JSON following exactly these rules and this example.\n\n${RULES_EN}\n\nExample:\n${FOODS_EXAMPLE}`;
