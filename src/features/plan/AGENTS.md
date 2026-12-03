# Export, import and sharing a program (`src/features/plan/`)

Read with the root `AGENTS.md`, whose "What this is" holds the export/import promise
(unconditional, scoped, files only). The food import is in `src/features/nutrition/AGENTS.md`.

## The data row

- **A module's data is ONE row, the last block of its tab** (owner's call, 2026-12-03: the data
  card and its AI prompts took a screen and read as one more section): `DataEntryRow` draws the
  module's name over "Export, import, fill it with AI" and a chevron (the jump row's stop is the
  row itself, `anchor`), and a tap opens a content-sized sheet titled with the name, holding every
  option — `TrainingDataCard`'s export, import and prompt; `FoodDataCard`'s import, template, CSV
  and JSON exports and both prompts. **An option runs once the sheet is gone** (`useSheetJob` →
  `whenNoSheet`, `sheet-job.ts`, on the sheet count of `sheet-open.ts`): a toast is drawn in the
  root view under every Modal, so one told over the open sheet was never seen, and on iOS a Modal
  presented while another is still up (the blocking overlay, the import's confirm) may never show
  — the overlay's work starts only from its `onShow`. So the jobs, `useBlockingTask` and the
  `BlockingOverlay` live in the card BESIDE the row, never in the sheet, which unmounts as it
  closes; one option per open (a second tap during the fall is dropped). The full backup on
  `/plan` stays a card of its own (`DataCard`: one card, two buttons, nothing to fold).

## How a JSON import writes

- The JSON import is additive: every id is regenerated (FKs rewritten, including
  inside JSON payloads), ownership is forced to the importer (a NOT NULL owner the file left out
  included, and whatever a file creates — an exercise, a template, a warm-up — lands as the lifter's
  own `isCustom` row: an AI-written one without them read as shipped, a catalog entry or a
  "Recommended" program nobody could edit), `updatedAt` is stamped so sync pushes the rows, a
  program or phase already running on the device wins (the file's lands abandoned / ended), and a
  repeated import duplicates rather than merges — the food import alone skips what is logged. A
  timestamp the importer keeps that does not parse refuses the file as invalid (`TIMESTAMPS` in
  `validate-import.ts`, held to the schema by a test): it fell to NULL on the way in, so a session's
  NOT NULL start failed the whole import with a raw constraint error and a nullable end was lost.
- `EXPORT_VERSION` 3 added export-only `progressPhotos` metadata (never the file paths); 4 adds the
  body and food tables; 5 adds the local-only `exerciseNotes` and `calculationHistory` (sync never
  carries them — a note on an existing exercise keeps the device's copy); 6 adds `exerciseSettings`
  (one per (user, exercise), the device's copy wins) — the `load` and `unilateral` columns ride on
  rows already exported; 7 adds export-only `progressCheckins` (id, date, note) and each media row's
  checkin id, kind, pose and clip length — never a path; 8 adds the lifter's own `warmupRoutines`
  (`is_custom` rows, never the shipped ones); 9 adds `waterLogs` to the food scope and lets a diary
  entry name the `other` meal (owner's call, 2026-12-01: water and a catch-all meal are part of
  what a lifter logs); 10 adds the local-only `foodBarcodes` to the food scope (a package's code on
  one of the lifter's own foods; a code whose food is not in the file is skipped, and the device's
  link wins — `src/features/nutrition/AGENTS.md`); 11 adds the diary's local-only shortcuts to the
  food scope — `foodFavorites`, `savedMeals` + `savedMealItems`, `recipes` + `recipeItems` (a
  recipe's `foodId` is one of the file's `customFoods`, remapped like any id; a star already on
  the device wins). Bumps only ever ADD keys, so `validate-import.ts` accepts 2–11.

## Sharing a program by QR

- **Sharing a program by QR** (`features/plan/program-share-codec.ts`, pure, and
  `program-share.ts`, the db side). **Only the lifter's OWN programs are sent**
  (`canShareProgram`: `isCustom` and no preset id, `isPresetProgram`) — owner's call,
  2026-12-01: every install already has the built-in programs, so the program screen offers no
  Share on a preset, enrolled or not (its enrolled copy shows under the preset's own id), a link
  to a preset's share screen leaves for the program (`LeaveTo`), and `buildSharedProgram`
  refuses one. The RECEIVER is unchanged: it still parses every payload version, and catalog
  exercises still travel by seed id. ONE program tree — phases, splits, slots, week prescriptions
  and the full definition of every CUSTOM exercise it names (catalog ones travel as their seed
  id; a custom one is `#<n>` into `exercises`) — and nothing about the sender: no logs, no
  enrollment, no weekdays/start minute, no swap countdown. It reads the tree the program screen
  shows (the enrolled copy when it runs there), names as stored (a custom tree has no preset
  copy to resolve), and the builder runs its output through the receiver's parser, so what can
  be sent can be read. JSON → deflate (fflate) → base64url → codes of `FRAME_CHARS` (700, error correction L:
  a ~v19 symbol a phone reads off another screen) shaped `metri:p<version>:<crc32>:<i>/<n>:<chunk>`;
  the CRC of the whole text is the share id, so two programs' codes never stitch together. The
  payload keys are WIRE FORMAT: add, never rename; anything an older build would misread bumps
  `SHARE_VERSION` (2 since the `band` equipment), and that build answers "update metri" (`newer`),
  as it does for a catalog id it lacks (`missingCatalogExercises`). A payload is stamped with the
  LOWEST version that reads it (`payloadVersion`: p2 only when a custom exercise uses a band), so a
  program with nothing new still reaches older builds; equipment a reader does not know reads as
  none rather than failing the parse. Scanned text is untrusted: `parseSharedProgram` rebuilds
  every field (enums, ranges, slug-shaped catalog ids, badge limits from `badge-limits.ts`, unknown
  keys dropped) and inflate stops at 1 MB. Import writes a NEW custom template of the scanner's
  through `importRows` (the export importer: fresh ids, ownership forced, `updatedAt` stamped so
  sync pushes it, `validateImport` as a second gate) and is NEVER enrolled. A custom exercise is
  reused only when the scanner already has one with the same folded name, category, equipment and
  primary muscles; anything less is a new row. The share screen cycles codes every 400 ms under
  its OWN keep-awake tag (a session's must survive it closing); the scanner (`/training/scan`, on
  the Train tab) collects them in any order through `addScannedCode`. `buildSharedProgram` returns
  null only when there is nothing to share (or a preset); a sender tree that fails the receiver's
  parser throws (a defect, reported, `programShare.buildFailed`).
