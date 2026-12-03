# Nutrition (`src/features/nutrition/`)

Read with the root `AGENTS.md`, whose "What this is" holds the export/import promise the food
data card keeps. A phase and its targets are in `src/features/body/AGENTS.md`.

## The food diary

- **Food diary** (`features/nutrition/`). The catalogue is GENERATED (The catalogue, below —
  never hand-edit a value; food ids are written into `food_logs.foodId`, never rename one). Only
  user-made foods live in the DB (`custom_foods`). A `food_logs` row SNAPSHOTS its totals, so regenerating the catalogue or
  deleting a custom food never rewrites what was eaten; catalogue entries re-resolve their name
  at render so the language follows the app. Meals are `MEALS` in that order — breakfast, lunch,
  dinner, snack, `other` (the catch-all, owner's call 2026-12-01); `meal` is stored text, so a
  reader meets one it does not know as Other (`mealOf`, checked against `MEALS`: indexing an
  object found `constructor`), never drops it. **The tab has four
  sections** (owner's call 2026-12-01, after FatSecret's reports, read on one screen), in this
  order since 2026-12-02 (owner's call: the phase and its targets up, the reports last): while no
  phase runs, START YOUR PHASE (`StartPhaseCard`) leads under the header, since every target on
  the tab comes from one — and is then ALL the tab says about phases (owner's call, 2026-12-02):
  the numbers a phase starts from (the weight it plans on, maintenance, body fat), the phase
  they suggest, where a missing one comes from, and the dietitians near you; then TODAY (its title IS the day, with the stepper beside it; the
  calories as a ring and the macros and fiber as bars against the phase, `DayTotalsCard`; water;
  the meals; meal ideas), PHASE & TARGETS (only while a phase runs: the phase, its weekly weight
  check, the energy card; the jump row drops its chip otherwise), REPORTS
  (`NutritionReports`, a calendar week at a time, Monday first: calories per day with the goal
  dashed and the daily average solid, the split by meal with %, macros per day as shares of their
  energy, and a nutrients table of Total / Goal / ±), and YOUR FOOD DATA last, ONE row whose sheet
  holds the imports, exports and both AI prompts (`FoodDataCard` on `plan/DataEntryRow`; owner's
  call, 2026-12-03: the card and two prompts took a screen). The blocks below the fold mount through
  `Deferred` in that order (`src/test/screens/nutrition.test.tsx` holds it). The judged number is the week's average over LOGGED days (an
  unlogged day is unknown, not zero: it draws no bar and joins no average or goal — the table's
  goal is the daily target times the days logged; a day after today is PLANNED, not eaten, and
  reads as unlogged whatever was copied onto it, `weekReport`'s `today`), and the reports' percents add up to 100
  (`percentages`, largest remainder). Fiber's goal is 14 g per 1,000 kcal of the target (the
  DRI's adequate intake), the phase setting none. No red, no "failed" states on food: over or
  under is said in words or signed, never coloured. **Water** is its own table, `water_logs`
  (one synced row per drink: an add is undone by deleting its row and two devices' adds both
  count), deliberately NOT a `food_logs` kind — water has no meal, name or energy, and every
  food reader (totals, the logged-days average, the meals, the import's duplicate key) would have
  to skip it; a water-only day read as a logged day of 0 kcal. `WaterQuickAdd` is
  self-contained (a user and a day) so any screen can host it: +250 ml, any amount up to
  `MAX_WATER_ML`, undo the last. Its target is the hydration calculator's KEPT run, re-read from
  its inputs (that calculator now keeps one, "Use as my water target"), else the same formula on
  the lifter's weight, else 2 L. The day sheet shows the day's food and water under the training
  (`DayFoodSummary`). It is fully
  offline — any future online food lookup must ship as an explicit, disclosed opt-in and
  amend the "local users never hit the network" rule when it does. Attribution:
  `features/nutrition/ATTRIBUTION.md`.
- **"Share this day"** (owner's call, 2026-12-03: "what I ate today", made to post), under the
  day's copy button once the day holds a food (`nutrition/share/`): the day's card — its
  calories against the phase, protein/carbs/fat and water in their series colours, each meal
  eaten with its kcal and % — and, beside it once anything in its week was eaten, the week's
  (the reports' `weekReport`: the daily average over LOGGED days, a bar a day, the goal dashed).
  A day ahead reads "What I plan to eat". Same words as the tab, no red; the cards are
  `src/features/share/AGENTS.md`'s panel cards, and the PNG leaves only through the OS sheet.

## The catalogue

- **Two generated modules, one catalogue** (2026-12-02, to compete with FatSecret's generic
  foods): `foods.data.ts` holds the 146 curated STAPLES (SR Legacy, `scripts/foods/curated.ts`;
  `FOODS` is these only — the meal ideas, the day plans and the knowledge base's food pages use
  them) and `fndds.data.ts` every FNDDS 2021–2023 food that ships (~5,200 "as eaten" foods:
  Mexican and US dishes, drinks), one array per food inside a FUNCTION. Read the whole catalogue
  only through `catalog.ts`: `catalogFoods()`, `catalogFood(id)` (a staple's id never loads the
  rest), `isCatalogId`, `catalogFoodsFor(locale)` (the search's `Food`s, the same objects every
  call, so their folded names are worked out once) and `useCatalogLookup()` for a screen that only
  NAMES logged entries: it answers from the staples until something else loads the catalogue (the
  food search opening), then re-renders, so the app's first render never builds five thousand
  foods (all four tabs mount at launch) and an FNDDS entry reads as logged until then. Never
  import `fndds.data.ts` anywhere else. An FNDDS id is `fndds-<USDA food code>` (the code survives
  FNDDS releases, the `fdcId` does not); the slugs shipped before it are frozen in
  `catalog.test.ts` and must keep resolving. An FNDDS food with a staple's name in either language
  is folded into the staple, its portions kept: one name, one food.
- **Per food**: `Per100`, the label's sugars, saturated fat and sodium (`LabelExtras`, null where
  USDA lists none — never 0), the default serving (FNDDS's "Quantity not specified") and up to 8
  household portions (`Portion`: USDA's English and its grams, lightest first, one per weight).
  **The Spanish names are metri's translations** (`scripts/foods/es-names.json`, by food code),
  written to `scripts/foods/glossary.ts`: Mexican usage ("jitomate", "frijoles", "elote", "papa",
  "cacahuate"), USDA's comma structure (the food, then its variants), "NFS" dropped, no brand
  added; its `AVOID` words (another country's Spanish) fail the build and `transform.test.ts`.
  **Portions read in Spanish by rule** (`portions.ts`, `portionEs`: the measure first, its size
  words after it and agreeing — "1 large single serving bag" → "1 bolsa individual grande"; a food
  that is its own unit counts in "piezas"). The build ships only portions those rules can write,
  never a weight in disguise ("1 oz") or USDA's bookkeeping ("1 oz yields", "1 cubic inch").
- **Rebuilding**: `bun scripts/build-foods.ts` downloads FNDDS and SR Legacy from FoodData Central
  into a cache (or reads `--fndds <json> --sr <json>`), writes both modules and formats the
  staples (`fndds.data.ts` is in `.prettierignore`: one food per line). A new FNDDS release fails
  the build listing the food codes with no Spanish name yet (in a TSV): translate those into
  `es-names.json` with the glossary. The pure half is `scripts/foods/transform.ts`. Size: ~1 MB of
  source, ~1.15 MB of Hermes bytecode (~0.3 MB compressed, in the APK and in every OTA update).

## Logging a food

- **A meal's + opens the food search OVER the diary** (`AddFoodSheet`, a `fill` sheet; owner's
  call 2026-12-02, after FatSecret). Home's meal buttons and the "Log food" shortcut open the same
  `FoodLogger` as the `/food/add` screen. Top to bottom: the meal it goes to (▾ switches it), the
  search (`useDebounced`, 150 ms; `searchFoods` puts the name that IS the query first, then names
  starting with it as whole words ("Agua tónica" for "agua"), then names starting with it inside
  a longer word ("Aguacate"), then a later word starting with it, the lifter's own foods first in
  a tier; a
  plural reads as its singular — "huevos" finds "Huevo", "tamales" "Tamal" — and a catalogue food
  also answers by its name in the OTHER language, after every match in the app's and by whole
  words only, so "egg" finds the eggs in Spanish and "pan" never brings "Spanish rice"),
  the quick-action tiles (Scan barcode, Describe your meal, Quick add, New food, Meal ideas — ONE
  `actions` list, built in `FoodLogger`, three to a row; a search with no result offers New food
  and Quick add), then History (the favorites first, each with a star, then `recentFoods` at
  the amount last logged, a food once — a LIVE read, `recentEntriesQuery`, so what a row's + just
  logged shows at once) | Search (A to Z until a word is typed; typing on History
  moves to Search) | My foods, with a chip row under the tabs for the lifter's Foods, saved Meals
  and Recipes (2026-12-02: the three tabs stay three, uncluttered — a fourth and fifth segment
  would not fit "Mis alimentos" — and favorites lead the tab the sheet opens on, so they need no
  tab of their own), one `FlashList`. A row is the name with its variant in parentheses
  (`foodTitle`: the text after the first comma), the amount in lime with a ▾ cycling
  `servingsFor` (the last amount, the food's serving, its first four household portions, 100 g —
  an amount a portion weighs reads as that portion, "1 cup (158 g)"), its kcal and their share
  of the phase's target (`targetShare`; no phase, no share), and a + that logs and stays. Leaving
  for a screen closes the sheet first.
- **The food detail** (`FoodDetailSheet`, full height, over the search or over the diary) is one
  food or one logged entry: the amount in servings, household portions (a `Select` listing them
  when the food has any, the serving left out when a portion weighs as much) or grams
  (`gramsFor`; switching the unit keeps the grams EXACTLY: the rounded amount a switch writes,
  "3.33" servings, stands for the grams it came from until it is edited, so 100 g switched there
  and back is 100 g and the entry stays unchanged), Add or Save, `MacroStats` with each share of
  its target, and the `NutritionLabel` (also on the knowledge base's `/food/[id]`, its amount
  chips the same servings): kcal with kJ (× 4.184), protein, carbohydrates with fiber and sugars
  under them, fat with its saturated fat, and sodium (mg), for the amount and per 100 g — the
  extras only where the catalogue knows them (`extras`, scaled by `scaleExtras`: the lifter's own
  foods carry none, so those rows are left out, never a made-up 0; a logged entry stores no
  extras, they are read from the catalogue food behind it), and a quick add's unasked fiber reads
  "—" (`knownFiber`). An
  entry changes its amount (rescaled from its food while known, else from its own snapshot,
  `entryBasis`) or its meal (`updateEntry`, `updatedAt` stamped), or goes by a hold; a quick add
  keeps its typed numbers, corrected in the quick-add sheet. A label is edited where it lives:
  the lifter's own food on `/food/new?id=`, a catalogue food only as a copy (`?from=<slug>`) —
  the USDA rows stay as published — and an entry already logged keeps its snapshot either way.
- **Describing a meal** (`MealTextSheet`, the "Describe your meal" tile; owner's call 2026-12-02:
  every free, offline nutrition feature is approved). The lifter types or DICTATES the meal —
  the keyboard's own microphone (Gboard's), never metri's: `RECORD_AUDIO` stays blocked and
  "metri never asks for the microphone" stays true. `meal-text.ts` (pure, vitest on a fixture
  catalogue) reads the words into drafts: cut at commas, full stops, new lines and a new amount
  mid-phrase (dictation drops the commas), and at "y"/"and"/"con"/"with" UNLESS the catalogue
  names the phrase whole in that order ("café con leche", "arroz con leche" stay one food);
  amounts in digits (decimal comma or point, "1,500" as thousands, fractions, "½") or words
  ("media docena", "half a", "taza y media"), before the food or after it ("pollo 200 g",
  "huevos x2"); units are metric (ml as grams), the food's serving, or a household measure
  matched against the food's own portions — a bare count is its pieces, else its servings, and a
  measure it has no size for falls back to its serving with a note. Foods come through the
  search and the portions through `MealTextCatalog` (`useMealTextCatalog`: `searchFoods` over
  the lifter's foods and the catalogue, answers kept per query), NEVER the data file, so a
  better catalogue reads better unchanged — the catalogue's household portions plug in there
  (`measureOf` reads a portion's words). Ranking over the search's own: the phrase named in
  order, then the name that IS the words ("Egg, whole" for "eggs"), a dish last unless a join
  was said, then as eaten (a cooked twin over its raw one unless "crudo"/"raw"/"dry" was said);
  plurals are stemmed, and a word matches a name's WHOLE word or its plural, never the start of a
  longer one ("agua" is not "Aguacate", "té" not "Tempeh"). Nothing is guessed silently: words
  that find no food are `unmatched` ("Not found", "Search for it"), a match on part of the words
  (the food's end of the phrase: first in Spanish, last in English), a top match whose name (in
  either language) holds no word said whole ("sal" finding "Salsa", `holdsWords`) or a guessed
  amount carries a note in words. A draft's row
  picks another food (`FoodMatchSheet`: its match and alternatives first, a search on its words)
  or changes its amount in `FoodDetailSheet` ("Use this amount", `confirmLabel`). "Add N foods"
  is a `create` form (one write per press) and writes the matched drafts in ONE transaction
  (`addMealEntries`), snapshots like any entry; what was not found is left out, and the sheet
  says so before the button.

## Reading a label

- **"Scan the label" fills the New food form from a photo of the nutrition table** (`LabelScan`
  on `/food/new` while creating; owner's call 2026-12-02: free and offline). The camera opens
  inline (the program QR scan's pattern, `CapturePermission` for access) or a gallery photo is
  picked (`pickFromLibrary`); `label-ocr.ts` reads it with `expo-mlkit-ocr` — ML Kit's Latin
  model BUNDLED in the APK (~18 MB over the two ABIs, measured on a release build), so it reads
  offline from the first scan and on a phone without Play services; iOS runs Apple's Vision
  (`iosEngine: "vision"`) — and DELETES the photo right after, read or not, and only ever a file
  in metri's cache (a picked photo's original stays in the gallery). The legal page and the
  permission strings say so. `label-parse.ts` is pure: it joins the recognizer's lines into rows
  by height (de-tilted), reads NOM-051 ("Contenido energético", "por 100 g", "por porción") and
  US Nutrition Facts, prefers the per-100 column and otherwise scales the per-serving one by the
  serving's grams, and NEVER fills what the photo does not show or cannot place (one number
  under two headings, "<1 g", a value no label prints). It returns saturated fat, sugars and
  sodium too, which the form has no field for yet. Read values fill the form with a "From the
  label" `SourceTag` (`@/components/ui`) per field until it is edited, and the card says what was
  read, what was not, and a per-serving or per-ml basis — and, when no column heading was read and
  nothing else told the basis (a lone column, its heading cut off), that the numbers were TAKEN as
  per 100 g, to check (`basisAssumed`). One heading read over two columns takes the number under
  it by position, never the first in the row; nothing saves until Save. R8 breakage would only show
  in a release build: smoke-test a scan (camera and gallery) on an EAS preview APK after a bump.

## Scanning a barcode

- **A package's barcode is looked up OFFLINE** (owner's call, 2026-12-02: free and offline
  approved; nothing is fetched, so no opt-in and no amendment to the network rule). "Scan barcode"
  leaves the add sheet for `/food/scan` with the sheet's meal and day: a camera reading
  `ean13`/`ean8`/`upc_a`/`upc_e` only (ML Kit, already in the APK: a JS-only change). The first
  code read decides (a haptic, then the camera stops); a QR or a code whose check digit fails is
  ignored. Codes are CANONICAL everywhere (`barcode.ts`: EAN-13, a UPC-A with its leading 0, a
  UPC-E as the UPC-A it stands for, an EAN-8 as itself), and eight digits are tried both as an
  EAN-8 and as a UPC-E (`lookupCodes`). The lookup ORDER (`scanResult`): the lifter's own food
  carrying the code (`food_barcodes`), then the bundled extract's product, then its partial label,
  then nothing. Found opens `FoodDetailSheet` at the package's serving (else 100 g) and logs to that
  meal and day; a partial label or a miss offers "Create it from the package", which opens
  `/food/new` with `from=off:<code>` (what is known filled in) or `code=`, and the food saved
  there carries the code, so on the way back the scanner finds it (its own-food read is live).
- **The extract** (`packaged.data.ts`, GENERATED by `scripts/build-off-mx.ts` from Open Food
  Facts' CSV export — never hand-edit; the rules are `scripts/off/normalise.ts`, tested) is one
  text row per product sorted by code, read by a binary search (`packaged.ts`); the data module
  exports a FUNCTION so the ~1.2 MB array is built on the first scan, not at launch (Metro loads
  every import eagerly). Values are per 100 g (100 ml for a drink, `perMl`, said in the detail:
  metri counts a millilitre as a gram); an unknown stays unknown (a fiber the package does not
  state reads "—"). A product logs as `foodId` `off:<code>`, a snapshot like every entry; the
  detail, History and the importers resolve that id through the extract, and a code it no longer
  lists reads as the entry's own snapshot. A packaged food shows its brand above its name, is
  edited only as a copy (`/food/new?from=off:<code>`, which keeps the code), and is credited
  (`OffCredit`: "Product data: Open Food Facts contributors (ODbL)"). Licence: ODbL, the extract
  public in this repository (`ATTRIBUTION.md`). Sugars, saturated fat and sodium are in the rows
  but on no label yet.
- **`food_barcodes`** is LOCAL ONLY (never in `SYNC_TABLES`: a code on the synced `custom_foods`
  waits for the web side while sync is paused): one row per (user, code), the newest food made from
  a package winning (`linkBarcode`), several codes per food allowed, the rows deleted with their
  food (`deleteCustomFood`, no tombstone). The food export and the full backup carry it
  (`EXPORT_VERSION` 10); an import keeps a code only on one of the file's own foods, and a code the
  lifter already finds a food by keeps that food.

## The food import

- **The food history comes in as a file other tools write** (`food-csv.ts` and `food-import.ts`,
  pure — the one reading any future assistant reuses; `food-data.repo.ts` writes; `useFoodImport`
  asks and reports, as `useJsonImport` does for the JSON cards, its confirm written by the pure
  `foodImportSummary` in `food-import-copy.ts`; `FoodDataCard` only lays out the actions, in its
  row's sheet, and hosts the overlay beside the row: an action runs once the sheet is gone). Four
  shapes: the CSV, a plain JSON list with the CSV's keys (what an assistant writes), the foods
  and recipes file (below, "The diary's shortcuts"), and any metri export, of which only the food
  scope is read (`FOOD_TABLES`: `customFoods`, `foodBarcodes`, `foodLogs`, `waterLogs`, and since
  v11 `foodFavorites`, `savedMeals` + `savedMealItems`, `recipes` + `recipeItems`). The CSV is one row per entry — `date` (YYYY-MM-DD), `meal`, `food`, `grams`
  (optional), `kcal`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g` (optional; any missing macro is
  0, like a quick add), `water_ml` (2026-12-01: a drink is a row with the date and `water_ml`
  alone — a `food` of water and no energy read the same — written after its day's food; a row
  that fills both a food's energy and `water_ml` is unreadable, never guessed; a file of the
  date and `water_ml` alone imports) — READ forgivingly (English or Spanish headers and meal words, `,` or `;`, decimal commas, RFC
  4180 quotes, a BOM; lookups are Maps, so a cell reading `constructor` finds nothing) and WRITTEN
  strictly (comma, CRLF, the English header, dot decimals, a BOM so spreadsheets read accents).
  Every row is untrusted: a real day no later than a copy may land (`copyBounds`, a month ahead:
  one's own planned days come back from their export), a known meal, a name of at most 120
  characters, finite numbers under `LIMIT`; a bad row is named by its spreadsheet row number
  (blank lines count, a quoted line break does not) and never sinks the rest. The confirm — new
  entries, their days, what is skipped, the lifter's own foods it adds, the unreadable rows as
  spans — comes before any write, and a new own food is news by itself: a file whose entries are
  all logged already, or that holds only foods, still imports them (it used to answer "Nothing
  new" over "Your own foods added: 1", or refuse the file as having no entries). The write is ONE
  transaction, planned again inside it, behind the overlay. An entry is a
  snapshot like a quick add (`food_id` NULL; an export's link to a catalogue food or to one of the
  file's own foods survives), with a fresh id, the importer as owner, `updatedAt` now and
  `createdAt` on its own day in file order. Duplicates (same user, date, meal, folded name, grams,
  kcal) are COUNTED, never collapsed: an entry is skipped while the diary holds as many copies as
  the file does, so a re-import adds nothing and two eggs logged one by one survive an export
  round trip (collapsing lost one); the file's own foods reuse an identical one. Water is counted
  the same way by (date, ml). Every AI prompt (`plan/import-prompt.ts`,
  `nutrition/food-prompt.ts`, `nutrition/foods-prompt.ts`) ends on an example a test imports, so
  a prompt can never drift from its importer. Training imports JSON only.

## The diary's shortcuts

FatSecret's everyday shortcuts, several of them Premium there, free and offline here (owner's
brief, 2026-12-02). Their tables are NEW and LOCAL ONLY for now (`food_favorites`,
`saved_meals` + `saved_meal_items`, `recipes` + `recipe_items`, none in `SYNC_TABLES`, so no
delete of theirs records a tombstone — `src/features/sync/AGENTS.md`); every row carries its
`user_id`, children too, so the export, the backup and a later sync read them by owner.

- **Copy** an entry (its detail), a meal (its ⋯, or a long press on its name) or a whole day
  ("Copy this day to other days", under the meals) to any days picked on a month grid
  (`CopyDaysSheet`, `copy-days.ts`: a year back to a month ahead, the day after the source picked
  to start with when it is in that span, the source day never a target; a pick is a filled disc,
  the source a ring). Copying AHEAD is planning (owner's call, 2026-12-02), and the rest of the tab
  agrees: the day stepper walks as far ahead as a copy lands (a day ahead titled by its date,
  Today the reset), the reports and the streak read a day after today as planned, not eaten, and
  the food import reads those days back.
  Each lands in its own meal as a NEW entry (`copyEntries`: fresh id, stamped now, its snapshot
  as it was, the source's order kept) in one transaction; the copies land out of sight, so a
  toast says where (`useCopyToDays`). An empty meal whose day before had that meal offers it in
  one tap ("Same as yesterday", or "Same as <date>" on a past day), spoken, since it lands right
  there.
- **Favorites**: the star in a food's detail (a catalogue slug or an own food's id, one per user
  and food); the starred foods lead History. Deleting an own food takes its star with it
  (`deleteCustomFood`); a star on a food that is gone anyway shows nothing.
- **Saved meals**: a logged meal's ⋯ → Save as a meal (its name to start with, every food at
  its logged amount, snapshotted like a `food_logs` row so a quick add and a deleted own food
  survive). My foods → Meals lists them; the + logs every food as its own entry (as a meal idea
  does) and the row opens `/food/saved/[id]` — name, amounts, foods dropped or added
  (`FoodLinesCard`, `FoodSearchSheet`, `food-lines.ts`: an amount rescales from the line's own
  snapshot), all buffered until Save, and "Add to <meal>" logging what it shows, once per press
  (`useOnePress`). Every write to a saved meal or a recipe checks its owner (`updateSavedMeal`,
  `deleteSavedMeal`, `writeRecipe`): another lifter's id, or a food of theirs, is never touched.
- **Recipes** (`/food/recipe/[id]`, `new` for one): a name, the servings the pot makes, its
  cooked weight when weighed, and its ingredients at raw weights from the catalogue and the
  lifter's own foods. A recipe is LOGGED THROUGH ONE OF THE LIFTER'S OWN FOODS (`recipes.foodId`),
  which every save rewrites from the ingredients in the same transaction (`recipe.ts`, pure:
  per 100 g of the dish to 0.01, a serving's grams the dish's weight over the servings — cooked
  when weighed, else the raw sum, which moves the grams and never the calories). The choice
  (2026-12-02): search, History, favorites, the food detail's servings/grams and the import's
  food links then work on a recipe unchanged, and "log N servings" is the detail's Servings
  unit. The food shows under Recipes, not Foods; its detail says "My recipe" and edits the
  recipe, never the plain food form; deleting the recipe deletes its food (a synced row:
  tombstoned) and that food's star, and every entry keeps its snapshot.
- **The habit line** (`FoodStreak`, under the day's totals): this week Monday first, a filled dot
  on each day food was logged, a ring on the rest, today's letter underlined, the days to come
  dashed, and "Logged food N days in a row" (`streak.ts`: a streak runs on through today until
  the day is over; a day copied ahead never counts). Never red, never "missed".
- **The foods and recipes file** (`FOODS_FILE_VERSION` 1, read by the same import):
  `{ "metri": "foods", "version": 1, "foods": [...], "recipes": [...] }` — a food per 100 g as a
  label prints it (`kcal_100g`, `protein_100g`, `carbs_100g`, `fat_100g`, `fiber_100g`,
  `serving_g`), a recipe its `name`, whole `servings`, optional `cooked_g` and `ingredients`, each
  a `food`, its `grams` and the totals of that amount (the CSV's keys). Foods are numbered first,
  then recipes; one unweighed or unreadable ingredient refuses its recipe; a newer `version` is
  "update metri". The second "with AI" card (`foods-prompt.ts`) has an assistant write it from a
  recipe or a list of products. On import (and from a v11 export) a recipe or saved meal the
  lifter already holds with the same name and foods is reused (`recipeKey`, `mealKey`), a
  recipe's food is written by the recipe under the id the plan gave it (entries and stars linking
  to it land on it), and a star already given is kept.

## Meal ideas and day plans

- **Meal ideas and day plans** (`meals.ts`, `plans.ts`) are CONTENT, not tables: read-only presets
  in code, bilingual copy beside the data (never the i18n dictionaries), ids a contract. Logging a
  meal expands it into its INGREDIENT rows so the lifter can drop or change one part. They are
  examples and the copy must keep saying so — the amounts come from the source recipes. **A day
  plan is FITTED to a running phase** (owner's call, 2026-12-02: calories differ from one lifter
  to the next): `fitPlan` multiplies every amount by the ONE factor that takes the plan's day to
  the phase's `targetKcal` and rounds it to kitchen steps (`kitchenGrams`: 1 g under 10 g, 5 g
  under 50 g, 10 g past it, never to nothing), so the plan keeps its proportions and its macros
  are READ against the phase's (`targetGaps`, signed, never coloured), not forced to them. The
  rounding moves the day a little, so the day's own total is the key number (in the accent) and
  the copy names the target it was fitted to ("Adjusted to your 2,350 kcal"), never claims to be
  it; what is shown is what gets logged — the day's meals in ONE transaction (`addMealsEntries`),
  and "Log this day" and a meal's "Log meal" once per press (`useOnePress`: a double tap wrote
  twice) — and a meal opened from a fitted plan (`plan` param) takes the same factor. Without a phase a plan is the example as written and says so, with the
  way into a phase. A meal idea on its own is never fitted: it has no day to fit. The knowledge
  base's food pages are GENERATED from the catalogue
  (`food-docs.ts`, one per `FoodCategory`, in the nutrition section after the web's guides) and
  their rows link to `/food/<id>`, which
  `openContentLink` routes into the app; adding a category needs an i18n key, a title/lead entry
  there, and nothing else.
