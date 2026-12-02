# Food data attribution

The nutrient values and household portions in [`foods.data.ts`](./foods.data.ts) and
[`fndds.data.ts`](./fndds.data.ts) come from [USDA FoodData Central](https://fdc.nal.usda.gov),
published by the U.S. Department of Agriculture, Agricultural Research Service, and released
into the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/):

- **FNDDS 2021–2023** (Food and Nutrient Database for Dietary Studies, FoodData Central release
  of October 2024): the foods and drinks "as eaten", Mexican and US dishes among them, and their
  portion weights — `fndds.data.ts`.
- **SR Legacy** (April 2018): the curated staples — `foods.data.ts`.

> U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019.
> fdc.nal.usda.gov.
>
> U.S. Department of Agriculture, Agricultural Research Service. 2024. Food and Nutrient Database
> for Dietary Studies 2021–2023. Food Surveys Research Group Home Page,
> http://www.ars.usda.gov/nea/bhnrc/fsrg

Changes made for metri:

- **Selection.** 146 SR Legacy foods were picked by hand (`scripts/foods/curated.ts`). Every FNDDS
  food ships except infant formula and baby food, plain water, USDA's recipe components ("… as
  ingredient", "… for use with vegetables") and any food without an energy value; an FNDDS
  food with the same name as a curated one is folded into it (its portions kept).
- **Values.** Energy, protein, carbohydrate, fat, fiber, sugars, saturated fat and sodium per
  100 g, rounded to one decimal (sodium to the milligram); a nutrient USDA does not list is left
  out, never written as 0. Otherwise unmodified.
- **Names.** Each food got a metri id (an FNDDS food's is `fndds-<USDA food code>`). The English
  names are USDA's descriptions ("NFS" dropped where that leaves names unique); the curated ones
  are rewritten. **The Spanish (es-MX) names are metri's own translations**
  (`scripts/foods/es-names.json`, written with the glossary in `scripts/foods/glossary.ts`), not
  USDA's. Portion descriptions are USDA's English, written in Spanish by metri's rules
  (`portions.ts`); a portion those rules cannot write, a weight in disguise ("1 oz") or one USDA
  only uses for its own sums ("1 oz yields") is left out.
- Every row keeps its USDA `fdcId` so it can be traced back to the source record.

To regenerate (it downloads both datasets into a cache, or reads the paths given):

```bash
bun scripts/build-foods.ts
bun scripts/build-foods.ts --fndds /path/to/surveyDownload.json --sr /path/to/FoodData_Central_sr_legacy_food_json_2018-04.json
```

The meal ideas and day plans (`meals.ts`, `plans.ts`) are metri's own: they
reference catalogue foods by id and carry no USDA text.

## Packaged foods: Open Food Facts

The packaged foods the barcode scanner finds, in
[`packaged.data.ts`](./packaged.data.ts), come from
[Open Food Facts](https://world.openfoodfacts.org):

> © Open Food Facts contributors. Made available under the
> [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
> (ODbL); the individual contents under the
> [Database Contents License 1.0](https://opendatacommons.org/licenses/dbcl/1-0/).

No product image is used (those are CC BY-SA).

The extract is a derivative database, and it is made available under the same
ODbL 1.0: it is that file, public in this repository, with the script that
builds it. Changes made for metri, and nothing else:

- Kept: products sold in Mexico (OFF lists them there, or their code carries
  GS1 Mexico's prefix, 750) with a valid EAN-13, EAN-8, UPC-A or UPC-E code, a
  name and its energy per 100 g or 100 ml. 536 of them lack a macro (protein,
  carbohydrate or fat) and only prefill a new food; the rest log as they are.
- Left out: products whose numbers cannot be right — over 900 kcal or 105 g of
  macros per 100 g, or energy their macros cannot make (4 kcal per gram of
  protein and carbohydrate, 2.4 for polyols, 9 for fat, 7 for alcohol, ±40 %).
- Codes written once, as EAN-13 (a UPC-A gains its leading 0, a UPC-E becomes
  the UPC-A it stands for) or as EAN-8.
- The Spanish name when OFF has one, else the product's main name; a name in
  capitals lowered to a sentence; one brand, the first that is not a company
  name.
- kJ converted to kcal (÷ 4.184) only where the kcal are missing; sodium worked
  out from salt (× 400 mg per gram) only where the sodium is missing.
- Values rounded to a tenth of a gram, kcal and sodium (mg) to whole numbers.
  What a product does not state stays unknown, never 0.

Built on 2026-12-02 from OFF's CSV export of 2026-12-01
(`en.openfoodfacts.org.products.csv.gz`): 15,492 products, about 1.2 MB. The
rules are [`scripts/off/normalise.ts`](../../../scripts/off/normalise.ts),
tested beside it. To regenerate:

```bash
bun scripts/build-off-mx.ts   # downloads the ~1.5 GB export once into the temp dir
bun run format
```

Where it is credited: the scanner and every packaged food's detail show
"Product data: Open Food Facts contributors (ODbL)", linking to
openfoodfacts.org. A food the lifter makes or copies from a package is theirs,
kept on their phone and in their own exports.

The app's source code is licensed separately and is not a derivative of either
dataset.
