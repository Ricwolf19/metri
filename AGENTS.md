# AGENTS.md

## What this is

**metri** — offline-first workout tracker (Expo SDK 57, RN 0.86, TypeScript strict, Bun). Native
modules (MMKV, notifications) → runs on a **development build**, never Expo Go. Accounts are
OPTIONAL: `users.authKind` separates device-only rows ('local') from Better Auth mirrors
('remote'); `src/app/index.tsx` gates on any user row existing. A later sign-in ADOPTS the local
row in place (same id — `adoptLocalUser`); never create a second row for the same person.
Local users must never hit the network (`revalidate`/`pushProfile` early-return). Export/import
is **unconditional** — local users included — and each module carries its own, near the END of
its tab: Train's "Your training data" (`plan/TrainingDataCard`) moves `TRAINING_TABLES` as ONE
.json file, Nutrition's "Your food data" (`nutrition/components/FoodDataCard`) moves the diary and
its water as CSV or JSON (the food bullet below), and /plan keeps the full backup of every table (`DataCard`)
beside the body report; each import has its "Fill it with AI" prompt (`AiPromptCard`). Files only
(`shareFile` out, the document picker in, both through `lib/file-transfer.ts` and behind
`<BlockingOverlay>`; never pasted text, and never `Share.share` with a `message`, which put the
whole export on Android's sheet as text). Sync is the only paid capability; nothing may ever gate
a user out of their own data. **Scoped means scoped**: a module's import validates and writes only
its own tables, whatever the file holds (a full backup included), and its export writes only them,
with no profile. The JSON import is additive: every id is regenerated (FKs rewritten, including
inside JSON payloads), ownership is forced to the importer (a NOT NULL owner the file left out
included, and whatever a file creates — an exercise, a template, a warm-up — lands as the lifter's
own `isCustom` row: an AI-written one without them read as shipped, a catalog entry or a
"Recommended" program nobody could edit), `updatedAt` is stamped so sync pushes the rows, a
program or phase already running on the device wins (the file's lands abandoned / ended), and a
repeated import duplicates rather than merges — the food import alone skips what is logged. A
timestamp the importer keeps that does not parse refuses the file as invalid (`TIMESTAMPS` in
`validate-import.ts`, held to the schema by a test): it fell to NULL on the way in, so a session's
NOT NULL start failed the whole import with a raw constraint error and a nullable end was lost.
`EXPORT_VERSION` 3 added export-only `progressPhotos` metadata (never the file paths); 4 adds the
body and food tables; 5 adds the local-only `exerciseNotes` and `calculationHistory` (sync never
carries them — a note on an existing exercise keeps the device's copy); 6 adds `exerciseSettings`
(one per (user, exercise), the device's copy wins) — the `load` and `unilateral` columns ride on
rows already exported; 7 adds export-only `progressCheckins` (id, date, note) and each media row's
checkin id, kind, pose and clip length — never a path; 8 adds the lifter's own `warmupRoutines`
(`is_custom` rows, never the shipped ones); 9 adds `waterLogs` to the food scope and lets a diary
entry name the `other` meal (owner's call, 2026-12-01: water and a catch-all meal are part of
what a lifter logs). Bumps only ever ADD keys, so `validate-import.ts` accepts 2–9. Cloud sync is Premium-only and automatic, and PAUSED for maintenance since 2026-12-01
(the Sync section's note). `README.md` is the presentation card only; this file holds the rules
(the sync protocol's server half lives in the web repo's `docs/sync.md`).

## Layout

```
src/app/         Expo Router screens: (auth), (tabs) (Home, Train, Metrics, Nutrition),
                 training/{program,start,edit,workout,history}, explore (the knowledge base),
                 faq, plan, profile…
src/components/  ui/ (shared primitives — import from the barrel; share/ holds the card template),
                 icons/ (Iconoir barrel), TopBar (nested screens), TabBar + TabHeader (tabs)
src/db/          schema.ts, client.ts, migrations/ (generated)
src/features/    training (repos, schedule, editors' components, analytics engine), metrics
                 (tab sections + layout), auth, sync, plan (export/import: the full backup, the
                 training data card, program QR), body (check-in, goals), nutrition
                 (food diary, water, weekly reports + their CSV/JSON import), notifications, calculators, widget, legal,
                 home (the Home tab's sections + its carousel), explore (the knowledge base's
                 sections and cards),
                 release (update check + card), quiz, docs (content/{en,es}/*: generated from
                 metri.info's guides, plus app-only.ts; the topic browser), share (card models
                 + composer), spotlight (hold-at-top search), nearby ("near you" Maps searches),
                 dev (demo seed)
src/i18n/        en.ts + es.ts (flat keys), provider
src/lib/         storage (MMKV), date helpers, telemetry, numbers (parse/snap), text (fold), file
                 transfer (a picked file in, a cache file out), small hooks (useDateFormat,
                 useTodayKey…)
src/test/        sql.js harness for repo tests, the render helper, screens/ (a screen's own tests:
                 Expo Router would read a test file in src/app as a route)
```

## Commands

```bash
bun start              # Metro dev server
bun run android|ios    # native build + run (Android needs JDK 17)
bun run verify         # format:check + lint + typecheck + test + i18n:check + deadcode
bun run ci             # verify + secrets:scan + expo-doctor — mirror of CI; pre-push runs this
bun run test           # vitest — colocated *.test.ts: pure logic, or repos against src/test/sqlite.ts (sql.js) with `@/db/client` + `@/lib/crypto` mocked
bun run test:ui        # jest-expo + Testing Library — colocated *.test.tsx: components, rendered through `renderWithProviders` (src/test/render.tsx)
bun run atlas          # bundle the Android JS with Atlas on and open the treemap of what makes it big
bun run db:generate    # regenerate SQL migrations after editing src/db/schema.ts
bun scripts/build-foods.ts <sr-legacy.json>   # regenerate the food catalogue, then `bun run format`
bun scripts/sync-docs.ts [--source <metri.info>/content/docs]   # regenerate the knowledge base from the web's guides
```

A knip or i18n:check finding FAILS the gate: delete/unexport dead code, remove orphaned dictionary
keys.

**Two test runners, split by extension.** `*.test.ts` is vitest (node, no React Native);
`*.test.tsx` is Jest on `jest-expo` (`jest.config.js`), because only Jest runs React Native's own
renderer and mocks. Component tests import `describe`/`it`/`expect`/`jest` from `@jest/globals`
(no global test types: they would leak into the vitest files), render through
`renderWithProviders` (i18n + theme), set the locale they assert on (`settings.setLocale('en')`),
and AWAIT `render` and `fireEvent` (Testing Library 14 is async). The native modules that load at
import without a Jest mock of their own are stubbed once in `jest.setup.ts` (Nitro, worklets,
reanimated, keyboard-controller, the markdown renderer — its shipped mock draws the source as one
`Text` and each `[label](url)` as a link that calls `onLinkPress` — and Skia + victory-native,
which draw nothing there — chart maths is tested on vitest); a feature module that binds a native module at import (Health
Connect, the camera) is mocked in the test, and a `jest.mock` factory may only capture
`mock`-prefixed variables. Every production bug fix ships with the test that would have caught it.

## Architecture invariants

- **`useLiveQuery` comes from `@/db/useLiveQuery`, and its deps are load-bearing, not an
  optimisation.** The query is captured on mount and re-bound only when `deps` change, so a
  wrong array pins it to the mount-time arguments — a screen that mounts before auth resolves
  stays bound to `userId: ''` and reads back nothing. An empty result that a writer then acts on
  is data loss, not staleness (the adherence catch-up nearly overwrote a month of history this
  way; the day sheet showed "nothing recorded" over marked days). The wrapper makes `deps`
  mandatory (Drizzle's hook defaults them to `[]`, and ESLint blocks that import), reads
  synchronously (`all()`, no empty first frame) through `useSyncExternalStore`, and re-queries
  ONCE per frame per hook (`db/live-runner.ts`) — SQLite notifies per row, so a 30-set write
  used to re-run every query on the screen thirty times. Inactive tabs are frozen
  (`freezeOnBlur: true` on the Tabs, NO global `enableFreeze`): the "cold launch painted
  nothing after the splash" of the first attempt was `FadeInUp` driving opacity from 0 in an
  effect — every section on Home and Train sits in it, and an animation that does not apply
  leaves the view invisible (seen again on 2026-10-20 after the dev seed's `dismissTo`). The
  fade is a native `entering` animation now, so a view's resting state is visible.
- **Stored JSON goes through `parseJson`/`parseJsonArray` (`lib/safe-json.ts`).** MMKV values
  outlive app updates; a bare `JSON.parse` on a shape an older build wrote throws, and one throw
  inside the notification reconcile loop took every scheduled reminder with it.
- **The database drives the UI.** SQLite is the source of truth; screens react via Drizzle
  `useLiveQuery` (works because `db/client.ts` sets `enableChangeListener: true`). No
  Zustand/Redux/TanStack Query.
- **MMKV (`src/lib/storage.ts`) is for small hot-path key-values only** (settings, flags, sync
  bookmarks) — it never replaces SQLite.
- **Migrations**: edit `src/db/schema.ts` → `bun run db:generate` → generated SQL in
  `src/db/migrations/` (never hand-edit) applies on next launch; `_layout.tsx` gates the app on it.
- **Typed routes** are generated into gitignored `.expo/types/` — after adding/renaming a route,
  run `bun start` once or typecheck fails against the stale cache.
- **No credential material on the device.** Passwords live only with Better Auth on the server; the
  local `users` row is an identity mirror. The email is server-owned — never editable locally
  (a diverged email would duplicate the mirror row on revalidation).
- **Entitlements**: gate with `can(plan, feature)` (`features/auth/entitlements.ts`), never
  `plan === 'premium'`.
- **Privacy claims are code.** "Photos, clips and reminders never leave the device" — unless the
  lifter shares one themselves through the OS share sheet — must stay true and in sync with
  `src/features/legal/content.ts` whenever sync, telemetry or sharing changes (its cloud sync
  paragraph follows `SYNC_PAUSED`, so it never claims a sync that is paused). All Sentry access
  goes through `src/lib/telemetry.ts` (account id only, `sendDefaultPii: false`, empty DSN = off) —
  never import `@sentry/react-native` elsewhere.
- **Animations** use `react-native-reanimated` v4 (shared values + `useAnimatedStyle`; worklets
  wired via babel-preset-expo). React Compiler rules apply: write `.value` only in effects or
  module-scope factories, and before `useAnimatedStyle` captures the value.

## Conventions

- **Arrow functions everywhere** (ESLint-enforced); default-export screens as
  `const Screen = () => {}; export default Screen;`.
- Imports via `@/` (src) and `@/assets/*`. SVGs import as components; `.sql` imports are wired in
  metro/babel config — don't remove that config.
- **NativeWind tokens, never raw hex** in components: `ink-*`/`accent` come from ONE (dark)
  table in `theme/tokens.ts` — the light scale and the system/light/dark picker were removed on
  2026-10-20 (`settings.theme` is a retired key), so `useTheme()` carries no scheme; `ink-950`
  stays constant; accent text = `text-accent`, accent fills = `bg-lime-400`; icon `color=` props use
  `useTheme()` values, or `tokenHex` of a token: Tailwind's own reds the classes paint are listed
  (`--red-500`, `--red-400`, held to Tailwind by `tokens.test.ts`) so a glyph is its label's red,
  and Android's row ripple is `PRESS_RIPPLE`. `info` (sky) is the one informational tone — a per-side tag, "a load
  detail is saved", the swap-variant glyph (alternatives exist) — never a selection or an active state, which stay lime. The sole hex
  exceptions are `components/BarGraphic.tsx` (plate colours are the plate's identity, data
  not theme: Olympic kg, and metri.info's lb rack picked by its required `unit` — a 25 lb plate
  painted as a red 25 kg one named the wrong plate), `components/ui/share/palette.ts` (a share card is a PNG, always dark, never a
  themed surface), `features/print/palette.ts` (a PDF is paper, always light) and
  `features/plan/qr-colors.ts` (a QR code is black on white whatever the theme — a camera
  needs the contrast). Nutrition's SERIES colours — a meal, a macro, water — are tokens too
  (`--meal-*`, `--macro-*`, `--water` in `tokens.ts`, mapped once in `nutrition/colors.ts`,
  owner's call 2026-12-01: a meal keeps one colour from Today to the week's split), Tailwind
  stock tones that clear 3:1 on the card and never a state colour (lime, sky, red);
  `colors.test.ts` holds them to it. Icons come from the `@/components/icons` Iconoir barrel — add by mapping
  there, don't import `iconoir-react-native` in screens.
- **i18n**: flat dotted keys in `src/i18n/{en,es}.ts` — add to BOTH (tsc + `i18n:check` enforce).
- **Server/technical strings never reach the UI.** A caught error shows a translated message and
  goes to `captureError` (`lib/telemetry.ts`); raw API text is EN-only and leaks internals.
- **Telemetry is for surprises only.** An expected refusal is an answer, not a defect, and must
  never reach `captureError`: rejected credentials (`AuthRejectedError`, 4xx only — a 5xx still
  reports), a dismissed share sheet, a refused or paused sync session, and anything
  `isNetworkFailure` matches. The rule is enforced at five call sites; add the guard when you add the sixth. Every
  file handed to the OS share sheet goes through `shareFile` (`lib/share-file.ts`, the only module
  importing `expo-sharing`): it resolves to `shared | dismissed | unavailable | failed`, never
  throws, reports only a real failure, and `shareFailed(outcome)` decides the toast. Nothing
  confirms a share: `shared` is no proof a file left (Android resolves it when the chooser is
  backed out too), so the full backup's "Your data was exported." toast went.
- **Expected outcomes never reach Sentry.** Connectivity loss is filtered centrally
  (`lib/network-errors.ts`, used by both `captureError` and `beforeSend` — SDK 57's global `fetch`
  is `expo/fetch`, so offline reads as `fetch failed: …`), and callers filter their own: a rejected
  credential (`AuthRejectedError`), a dismissed share sheet, a refused or paused sync session.
- **Screens** are Material's navigation bar + top app bar, iOS's tab bar + navigation bar (owner's
  call, 2026-11-29: the Uber-style floating pills spent room on a spacer guessed for their height,
  a bar of nothing but a check, and hid on scroll, so every control in them was a moving target).
  **Nothing hides on scroll**: the hide-on-scroll controller is gone, don't bring one back. **Four
  tabs**: Home, Train, Metrics, Nutrition (owner's call, 2026-12-01: four tabs for the daily work,
  and the library one tap away in every tab's header — five icons with five names read as
  clutter, and the knowledge base was the tab least opened). **Tab
  screens have NO top bar.** Their navigation is the docked `TabBar` (`components/TabBar.tsx`:
  full width, solid ink-900, a hairline over the content, the safe-area inset under it, every tab
  44 dp at any font scale, its label Material's 12 on one line that shrinks before it clips — 9 px
  sat under every platform's floor), which sits IN the tab navigator's layout under the screens, so a tab's content ends at
  its top edge and reserves nothing for it (no `pb-32` guess). A tab renders inside
  `<TabScreen title subtitle?>` (`components/TabScreen.tsx`: the scroll `Screen` on the top edge
  only, the gutter, the spotlight hold), whose first block is
  `<TabHeader title subtitle?>`: the title (one line, shrinking beside the controls rather than
  wrapping under them) and the avatar in its sync ring (the app's only sync signal), the beta
  flask, the book and the menu (last: its dropdown hangs from the gear's measured frame,
  `menu-anchor.ts`, since the row scrolls away with the content). The book opens the knowledge
  base, `/explore` ("Guides & tools", `explore.title`): a NESTED screen (`src/app/explore.tsx`,
  the URL every link, redirect and deep link already named), its search and its Guides / Tools
  split fixed under the bar and the list scrolling beneath, the quick answers (`/faq`, which the
  header's question mark used to open) its first card. **Nested screens** pass
  `<TopBar showBack title subtitle? right? docId? />` as `Screen`'s `header`, which `TopBarFrame`
  holds FIXED in the layout above the content (never floating over it: the content starts under
  it after `TOP_BAR_GAP`, which scrolls away), and no `ScreenTitle`: the title takes up to two
  lines, the subtitle one, and a sentence that explains the page is a `<ScreenLead>` in the content
  (the bar's one-line subtitle cut it off). The one exception is a guide (`/docs/[id]`, owner's
  call 2026-12-01: big, readable titles, as on metri.info): its bar names its section and the
  guide's own title is the page's heading, large, with its description under it. The bar is ink-900 like the page and draws its hairline
  only while content sits under it (`scroll-edge.ts`, iOS's scroll-edge look): a scroll `Screen`
  feeds it from its own scroll view; a static one whose list scrolls itself right under the bar
  makes a `useScrollEdge()`, hands it over as `scrollEdge` and gives the list its `onScroll`
  (`useReorderableScrollEdge` for a `ReorderableList`), with `TOP_BAR_GAP` in the list's content;
  content pinned under the bar (a search above its list) keeps a fixed `pt-2` instead.
  `ScreenTitle` is left to the account forms' headings, and the bar has no avatar (it lives in
  `TabHeader`). The `footer` rides the keyboard (`KeyboardStickyView`);
  a scroll `Screen` keeps `KEYBOARD_CLEARANCE` (`components/ui/keyboard-room.ts`: a hint, then the
  next field or the Save) plus the lifted footer between a focused field and the keyboard, and a
  static one pads to the footer's top — measured from where its body really sits on screen
  (`automaticOffset`): read relative to its parent it sat at y 0 under the top bar and padded short
  by the bar and the status bar, so the workout screen's docked controls stayed behind the
  keyboard. A screen with its own `KeyboardAwareScrollView` uses the
  same constant (the workout screen adds its docked unit's measured height — the rest timer and
  the set's ± bar — which rides the keyboard in the static `Screen`'s padding) — at 24 every
  action under a field sat behind the keyboard.
- **Editors** buffer a draft + `dirty`, persist structure (add/delete/reorder) immediately, and
  guard leaving with `useUnsavedGuard` (Save & leave / Discard / Cancel). Every irreversible action
  is a `<HoldButton>` (press-and-hold) — inline and inside dialogs (`style: 'destructive'` renders
  one; `ghost` draws only the glyph — but a glyph is a small target to hold: among a row's
  inputs a tap that opens the dialog reads better, as the set correction's delete does). Its fill
  leads with a soft edge (`SOFT_EDGE`, a ramp in the fill's own tint, on a track that runs that
  far past the button so the solid part still reaches the end as it fires): paint only, where a
  hard line used to sweep across. Its firing is the component's OWN timer (armed on press-in,
  disarmed on press-out), never
  `Pressable.onLongPress`: Pressability drops its long-press timer when the finger drifts more
  than ten points while the press stays active, so a thumb that moved watched the fill reach
  100 % and nothing fire. **A toast only tells what the screen can't show** (owner's call,
  2026-11-29: a toast over the note just saved was noise): an error or refusal not shown inline,
  an outcome that lands out of sight (a program abandoned, a result kept on the profile, a prompt
  on the clipboard, a new exercise or food in a list that does not show it) or one that carries
  news (the program moved back to its week, "adjust the amounts to your targets", a profile
  restored). A confirmation the screen already shows — a note or an editor saved, a deletion, a
  weigh-in, a program started — is spoken instead (`announce`, the same words), never drawn.
  A toast drops in under the
  top chrome of the screen in focus — its top bar, or the status bar alone on a tab — by ONE rule
  (`top-bar-anchor.ts`: a bar claims its measured height while its screen is focused, and a
  release clears only its own claim, so the blur of the screen below never undoes the bar on top;
  the old `insets.top + 60` hung every tab's toast under a pill that is gone), gliding when a
  change of screen moves the anchor, and leaves with an UPWARD swipe (a heads-up banner's gesture), never a sideways one.
  Its pan claims a sideways drag too (`PAN_SLOP` both ways) and only `swipeDismisses`
  (`toast-swipe.ts`: up, and more up than sideways) lets it go: with the pan failing sideways, the
  press underneath survived the drag and its release dismissed the toast like a tap.
- **Forms are react-hook-form through `@/components/form`** — `useSaveForm` + `ControlledInput` /
  `ControlledSegmentedControl` / `ControlledSelect` (a one-off control gets RHF's `Controller`). An
  edit form takes the loaded row as `defaultValues` ONCE (a new day/row is a `reset(next)` from the
  event that loads it, never an effect), Save is `disabled={!form.canSave}` (valid AND `isDirty`
  against what was loaded, after `normalize` — a trailing space is no change) and the save resets
  the baseline. `kind: 'create'` forms need only valid values and close after one success. Every
  press goes through `submit`/`saveNow`, which stay shut until the render after a save: a double
  tap or the keyboard's "go" beside the button wrote twice (two local users, two food entries). A
  sheet's form is its own component keyed by `useOpenKey(visible)`. Nothing writes on keystroke;
  the live set rows, the calculators and the searches are inputs, not forms, and stay outside
  RHF. `ChipRow`, `OptionSheet` (so `Select`) and `ChoiceCarousel` never re-fire for the option
  already chosen (the load sheet's `LoadGrid`, whose pick may be empty, clears it instead), and
  `upsertExerciseSetting` skips a patch equal to what is stored.
- **`<BlockingOverlay>` is a SOLID surface** (`bg-ink-900`, the mark pulsing inside an orbiting
  arc, always centred): a translucent wait showed the screens behind it mid-render. Use it for
  every synchronous transition — start, finish, discard, a language switch, a bulk write — and
  run the work from `useBlockingTask` (`lib/useBlockingTask.ts`): it starts in the overlay's
  `onShow`, one frame later, never in the same tick as the state change and never after a fixed
  delay (the Modal's own fade outlasted 50 ms and the heavy commit froze the spinner; the
  program-start overlay never showed at all). **Leave a nested screen for a tab with
  `router.dismissTo`, never `replace`**: a replace at the root stack pushed a SECOND `(tabs)`
  tree (all four tabs, `lazy: false`) on every finish.
- **Dev-only demo data**: `bun run dev:seed` (`scripts/dev-seed.ts`, `--ios` for the simulator)
  opens the deep link `metri://dev/seed`; the `src/app/dev/seed.tsx` screen (mounts under
  `__DEV__` only, redirects otherwise) wipes the user's training, body and diary rows, creates a
  local test lifter if the device has none, and writes three months through
  `features/dev/demo-seed.ts`. Its copy is not in the dictionaries on purpose.
- **Overlays** sit behind `<Scrim>`, never a bare translucent black — one backdrop for dialogs,
  sheets, the blocking wait and full-screen viewers. **iOS frosts, Android dims, and that is
  deliberate**: iOS blurs the window, so `BlurView` works inside a `Modal` with no setup, while
  Android's blur copies a target view hierarchy into a bitmap every frame and our overlays live in
  modals — a separate native window with nothing in reach to sample. Without a `blurTarget` the
  native view silently renders NO blur (the method falls back to `'none'`), and naming one around
  the whole app drags the entire tree through a per-frame capture: it arrived late, stuttered and
  destabilised the render pass. Don't retry that. Never animate the blur layer either — changing a
  blur view's opacity recomputes the effect per frame; only the dim carries a transition.
  `<BlockingOverlay>` is a `Modal` for the same reason a sheet is: as a child of a scrolling
  `Screen` an absolute overlay anchors to the CONTENT, so it drifted off centre on a scrolled page.
- **A strip of badges scrolls, it never wraps** — `<BadgeRow>` (read-only: muscles, cues, tags) and
  `<ChipRow>` (single-select) both sit on `<ScrollRow>`, whose edge FADES into the surface behind
  it wherever content is still hidden (`<EdgeFade>`, `edge-fade.ts`; the chevrons were removed
  2026-11-21, owner's call: a fade takes no room and invites no tap). Wrapped strips grew
  downwards and pushed the screen's real subject below the fold, and a `+3` counter names what it
  hides without letting anyone see it. The fades do not animate: these rows repeat down a list. A
  fade must match the fill under it, so whatever PAINTS a fill declares it: `Card` (by its
  `surface`) and `Sheet` wrap their content in `<OnSurface>` (`components/ui/surface.tsx`; nothing
  declared = ink-900), a one-off box wraps its strips in `<OnSurface surface=…>`, and a
  `ScrollRow`/`ScrollArea` placed straight on one takes `surface`. A TRANSLUCENT fill
  (`bg-red-500/10`, `bg-ink-850/40`) is declared as `<OnSurface tint={{ token, alpha }}>`
  beside its class, and the fade ends in that tint laid over the surface beneath it
  (`tintedFill`: one opaque colour computed from the tokens, never raw hex — a Tailwind stock
  colour the app tints with, like `--red-500`, gets its channels in `tokens.ts`). Owner's
  report: fading into the card instead, the skipped set's red row ended in a dark band. The
  gradient is RN's native `experimental_backgroundImage` (New Architecture), never a new
  dependency, its colours from the tokens. **A strip runs to its surface's edge** (owner's
  report 2026-11-24: content stopped at the padding line and its fade left a band of bare
  background beside the edge): one that spans its
  container's full padded width passes `bleed` = that padding (`gutter.ts`: `SCREEN_GUTTER` px-5,
  `CARD_GUTTER` p-5, `TIGHT_GUTTER` p-4, `SHEET_GUTTER` the sheet body's 20 — rem is 14, so px-5
  is 17.5) and its content keeps the same padding inside, so nothing moves at rest. Never bleed a
  strip that shares its line (a label beside it, the session strip while a chip is lifted) or sits
  in a nested inset box; inside a FlashList the padding goes in `contentContainerStyle`, or the
  list's own frame clips the bleed. The gradient is an eased curve (1 − smoothstep, 9 stops; row
  32 dp, area 36): opaque at the edge, never the solid band it once opened with, whose kink read
  as a hard cut. A `ScrollRow` keeps a chip's tap with the keyboard up
  (`keyboardShouldPersistTaps="handled"`, like every scroller holding buttons): by default the row
  spent it on dismissing the keyboard, so a "Last training" weight needed a second tap after typing. `ScrollRow` and `ScrollArea` re-read their geometry on `onScrollEndDrag` and
  `onMomentumScrollEnd` as well as `onScroll`, because a throttled `onScroll` misses the last frame
  of a fling and leaves the fade over the very item just scrolled to.
- **Motion**: no springs, no bounce. Dialogs only fade (the Modal's own fade); sheets are `<Sheet>`,
  a plain RN `Modal` with a timing rise + scrim fade; the handle drags between `snapPoints` (pull
  down to close), scrim/handle tap/back close too. No third-party sheet: `@gorhom/bottom-sheet` was
  removed after its content-sized modals opened invisible on device, and Select/TagPicker/the
  session's effort picker cannot afford a surface that sometimes fails. **An overlay's resting
  state must be visible without any animation running**: shared values start at the shown
  position and effects only decorate. A Modal-hosted view whose visibility depended on an
  effect-started reanimated animation opened invisible (touches landed, nothing drew) once the
  React Compiler memoized it — verified on the emulator, so don't reintroduce that shape. The
  ONE exception is `<Sheet>`, whose `shown` (0 closed … 1 open) starts CLOSED: `Animated.View`
  paints its first frame from the shared value as it is at mount, so starting open drew every
  first open fully shown for a frame, then dropped it below the edge to rise (the "double
  render" seen in the gym). Its rise is a `useLayoutEffect` keyed on an open counter that
  re-runs on every open and every close plays the fall before the Modal unmounts; the
  memoization bug was an effect that did not re-run, not this shape. If a sheet ever opens
  invisible, that layout effect is the first suspect. The slide travels the sheet's height CAP
  (`sheetTranslate`: it can never be taller, so nothing waits on a measurement) and the scrim
  follows `shown` alone (`scrimOpacity`) — dividing by the measured height, which lands a frame
  late, dimmed, cleared and re-dimmed every first open. The handle is a static lime bar (the
  sweep it played on open is gone, owner's call 2026-11-12). Press
  feedback is a 110ms timing. The `Switch` keeps its track dark (ink off, a lime tint over the
  card on) and gives lime to the thumb alone, which slides and grows on ONE reanimated progress
  (180 ms ease-out, `ReduceMotion.System`) that starts AT the value, so its resting state draws
  with nothing running (owner's call, 2026-12-01: the lime-flooded track was too bright; palette
  in `switch-style.ts`). Bounded lists that may overflow use `<ScrollArea>`, whose top/bottom
  edge fades where there is more — inside a sheet use `<ScrollArea inSheet>`. The sheet's LAST
  scroll body (`ScrollArea inSheet`, so `SheetForm`, and `ExerciseList inSheet`) runs through the
  sheet's bottom safe area to the physical edge — ONE rule, `useSheetBleed` (`sheet-bottom.tsx`):
  a negative margin of the inset, a trailing spacer as tall after `SHEET_END`, the bottom fade
  riding up by `covered` while the keyboard hides that strip; one with a footer after it passes
  `beforeFooter`, and ScrollArea's outer box never takes bottom padding. A ScrollArea keeps a
  tap on its buttons with the keyboard up (`keyboardShouldPersistTaps="handled"` by default). A body with no height of its own (a FlashList) needs `<Sheet fill>`
  and a `flex: 1` body — content-sized, the add-exercise sheet opened as its search alone and the
  spotlight resized under the finger; every other sheet hugs its content. **A sheet owns the
  keyboard**: keyboard-controller reports a keyboard opened inside a Modal (and the event a Modal
  fires as it attaches) to EVERY listener, so the screen behind padded and scrolled for a field it
  could not see. A sheet counts itself up from its first frame to the end of its fall
  (`holdSheetOpen`, `sheet-open.ts`) and the screen behind passes `enabled={!useSheetOwnsKeyboard()}`
  to its keyboard-aware scroll view, avoiding view and sticky footer (`Screen` does; so does the
  workout screen, from a leaf around its scroller so a keyboard showing re-renders that alone) —
  handing over only while no keyboard is up, so neither side's keyboard is cut off mid-animation;
  a screen that MOUNTS under a sheet starts with the sheet owning it (the spotlight pushes a
  screen while its search keyboard is still up). Its Modal is edge to edge on both bars (`statusBarTranslucent` +
  `navigationBarTranslucent`, as is `BlockingOverlay`'s): short of the navigation bar, an older
  Android sat the sheet above the bar and could shift the screen behind at the end of its scroll.
  A sheet with no `snapPoints` fits its WHOLE content up to 92% of the screen
  (a form must never hide its own buttons below the fold); option pickers pass `PICKER_STOPS`
  (half, pull up to 92%). The rise starts in a layout effect — a plain effect drew the first open
  fully shown for a frame, then jumped away to rise. With the keyboard up a sheet rides it at its
  own height while that fits under the ceiling and shrinks only past it (`keyboardLimit`). A sheet
  holding a form uses `<SheetForm>` (not a bare `ScrollArea inSheet`): once the keyboard settles, a
  field the keyboard covers comes up just far enough for itself and `KEYBOARD_CLEARANCE` under it,
  never past its label, and a field already in view stays where it was tapped
  (`fieldRevealOffset`, measured without the safe-area strip under the keyboard) — a plain
  ScrollView never follows focus on iOS, and pulling every focused field to the top shoved the form
  around on each tap.
- **No overscroll stretch** (`overScrollMode="never"` on every scroller: `Screen`, `ScrollArea`,
  `ScrollRow`, the FlashLists, the reorderable lists, the session's): while Android 12+'s stretch
  relaxes it takes the next touch, so a swipe on a strip right after a vertical scroll, or a field
  tapped right after reaching the bottom of a sheet, did nothing (reproduced on the emulator,
  2026-11-24). A touch during a fling still only stops it — the platform's rule.
- **Two units.** `settings.units` is app-wide (body weight, goals, check-ins, a calculator's body numbers) and
  rides the account profile; `settings.equipmentUnits` is the gym's — sets, plates, bars,
  dumbbells, stacks and every number measured on them (volume, e1RM, trends, session cards) —
  read through `useEquipmentUnits` / `settings.getEquipmentUnits()`, falling back to the
  app-wide unit until chosen. The session's kg/lb toggle writes the equipment unit only. It is a
  DEVICE setting: syncing it needs a profile field on the web side first. **The calculators
  follow both** (owner's call, 2026-12-01: they were the last screens still kg-only beside a
  lifter's own lb setting): a body weight, a height or a tape (the field's `measure`,
  `calculators/measures.ts`) in the app-wide unit — kg with cm, lb with inches, the check-in's
  pairing (`lengthUnitFor`) — and a load on the bar (1RM, the plates' target and bar, the DOTS
  total) in the gym's. DOTS splits on purpose: the lifter in the scale's unit, the total in the
  bar's; the score has none. The plate rack reads the gym's unit until the lifter picks one
  (`gymUnit`). A calculator HOLDS kg and cm — what the maths (metri.info's, 1:1, never touched)
  reads and what every kept run stores: `calculation_history` inputs and the profile's BMR/TDEE
  snapshot stay metric, so the water target and the prefill read them as before — and converts
  at the field (`shownValue` / `metricValue`, to the cent) and at the result (`weightIn`). A
  fact seeds an lb or inch field AS STORED, never back from the field's cent (`seedOf`): that
  round trip read a check-in's tape 0.1 % off its own estimate (C1). A switch while one is open only rewrites the fields (`valuesIn`, derived in render): nothing
  re-seeds, and a value past the new unit's range is held at its end without being lost. Kept
  results are kcal, % and litres, which no setting writes: water stays in L and ml (the water
  card logs ml; no setting names a volume), macros in grams. A result that echoes the typed
  numbers is read in their unit — Epley and Brzycki run on the load as lifted (through kg's
  tenth, 225 lb × 5 read 262.6), what is left to lose is the two weights' difference. The
  lb ↔ kg converter follows neither: its direction names the unit.
- **The widget** (Android only, `features/widget/`) draws a snapshot built by `computeWidgetSnapshot`
  — the workout in progress (from the notification's MMKV record) or the split up next
  (`nextPendingSplit`, the Train tab's rule), six months of finished sessions, the current week
  Monday-first in the adherence colours (`dayVisual`, hex resolved from `THEME_VARS`) — with
  its copy resolved through `tFor(resolveLocale())`, since a headless render has no provider.
  It refreshes on mount, foreground and BACKGROUND (`useWidgetSync`). "Mark today" shows only
  while today is unmarked and no workout is open, and the headless handler re-checks both: a
  stale render must never overwrite a rest or missed day.
- **Dates** render through `useDateFormat()` (user preset in Settings), never `toLocaleDateString`
  in a screen. Storage keys stay 'YYYY-MM-DD'.
- **Numbers** render through `useNumberFormat()` (`lib/number-format.ts`), never `String(n)`,
  `toFixed` or `toLocaleString` in a screen: thousands grouped from 1,000 and the decimal separator
  of the lifter's format, a device setting beside the date preset — 'system' or "1,234.5" /
  "1.234,5" / "1 234,5" (a no-break space), where 'system' writes "1,234.5" in both languages
  (Mexico's convention, like the es-MX dates: "23.000" reads as 23 there). Rounding stays the
  caller's; a change is signed `+` / `−` and a zero carries no sign. A pure helper that writes a
  number takes the style as a REQUIRED argument (`weightText(kg, unit, style)`, `describeLoad`,
  `setText` — as `effortWords` takes the mode), and a number handed to `t` is written by the same
  rules (`interpolate`) — a year or an id goes in as a string, and the slots that name
  something written (`version`, `year`, `id`, `code`, `date`, `time`, `day`, `when`) take strings
  only (`TVars`: a number there is a type error). Numbers listed together are never
  comma-joined, since a decimal comma reads as one: a side's plates are summed ("2×(20 + 2.5)",
  `describeLoad`), a session's reps split by "/" ("6/6/5"), and a plain list of whole numbers (an
  import's unreadable rows) takes `listSeparator` — ", " where the decimal is a point, "; " where
  it is a comma. The compact "23.4k" (`compact`) is
  only for a tight spot — a Metrics tile (today's steps) and a chart's axis; a
  readout, a sentence or a list line writes the whole number. A text field never groups: a draft
  stays machine text, and a `decimal-pad` field (`Input`, `SetInput`, the picker field) writes the
  style's decimal separator over whatever it holds (`fieldText`) — `parseDecimal` reads either
  back. The provider holds the format, so a switch re-renders behind the same overlay as a
  language switch; headless surfaces (the widget, calendar titles) read the stored one (`tFor`'s
  default, `storedNumberStyle`). Exported files keep machine numbers and stored strings (a kept
  calculator result) stay as stored.
- **Section headers** are `<SectionLabel label hint>`, never a hand-rolled copy; the hint always
  stacks below the label (a label + hint on one `justify-between` row overflows in ES). The
  title is `SECTION_TITLE` (`typography.ts`: 20 dp bold ink-50, a step under the page's 28 and
  over a card's title), wrapping, capped at `CONTROL_FONT_SCALE` like the page title; the hint is
  `LEAD_TEXT`, never capped; `mt-9` above unless the caller sets its own. Owner's call,
  2026-12-01: the 10.5 dp mono uppercase label was too small to read or to tell one section
  from the next. It heads a SECTION: a field's name inside a card is the field's `label`.
- **Stat rows shrink, never wrap.** Three `<Stat>` to a row leaves ~90dp per column and an
  uppercase mono label with wide tracking is the widest text the app renders — the label
  auto-shrinks (`adjustsFontSizeToFit`) and the unit is `shrink-0`, so Spanish can't knock the
  values off a shared baseline. Never four to a row: `ExerciseTrendCard` runs its four as two by
  two, and calories with their macros are always `MacroStats` (`nutrition/components`: a phase's
  targets, a food, an amount, a meal, a day plan, the day sheet's food). A list row never carries a third column of copy (a session count, a set total) beside a
  name — it rides on a line under the name, which may take two lines.
- **A number a tool moves up and down is `RangeField`** (`components/ui`, owner's call,
  2026-12-01: metri.info's calculator field, ported): the label on the left with the value and
  its unit on the right (`useNumberFormat`), a − [field] + row (44 dp buttons, `haptic('tap')`,
  disabled at the ends) and a slider under it — a 10 dp ink track, a lime fill, a white thumb in
  a lime ring. ± moves by `step` from wherever the value is — the number being typed, if any, and
  its ends follow it; the slider snaps to the step counted from `min` (Radix's rule); a typed
  number stays a draft until blur, then lands rounded to two decimals and clamped (`parseDecimal`
  reads either separator), and a field left as it was reports nothing (a measured field turns
  what it shows back to kg or cm, so an unchanged 154.32 lb rewrote its 70 kg) — the maths is `range-math.ts`,
  tested on vitest. The slider is gesture-handler + reanimated, no native dependency: a tap or a
  sideways drag picks on the UI thread and reports a value only when the step changes, a
  vertical drag fails so the screen scrolls, and its resting place is laid out in PERCENTAGES
  from the value, so it draws right on the first frame with nothing measured or running (the
  measured width only turns a touch into a value). A screen reader hears one `adjustable`
  control (the label, the value with its unit, `increment` / `decrement` a step) and the two
  buttons. Every calculator number field is one, so its `min` and `max` are required; a range
  ends where its model still reads (the macros body fat stops at 59.5: at 60 `macroTargets` reads
  body fat as unknown, and the slider's end put protein back on bodyweight). Under it the
  calculator draws the web's `presets` (a `ChipRow`) and `hint` (a line, plus a link to the
  calculator that finds the value or a one-tap switch of a sibling field). The calculators carry
  metri.info's seventeen ids, fields, ranges, steps, quick values, hints and notes
  (`parity.test.ts`), and `CALC_DOC` is the first guide of the web's `CALC_GUIDES`. Those are
  the METRIC scales; a measured field also carries its lb / inch one (`measure.imperial`, "Two
  units"), a range that makes sense in that unit and never the kg numbers relabelled: a body
  weight 55–770 lb by the pound, a height by the half inch, a tape by the quarter inch, a pound
  rack by 5 lb with 135 / 225 / 315 among its chips and the load sheet's lb bars
  (`barsFor`) as the bar's. `measures.test.ts` puts every default and chip of both on its
  slider's grid.
- **Charts** are `TrendChart` (series over time) and `BarChart` (Nutrition's weekly reports) in
  `components/ui`, drawn by `victory-native` on Skia; `CalcChart` stays for the calculators'
  visuals. Every word is React Native `Text` — the readout above (`ChartReadout`, always two lines
  so scrubbing never moves the plot), the axis values beside, the dates and bar labels under —
  because canvas text ignores the OS font size; Skia draws shapes only. A tap picks the nearest
  point or bar, a sideways drag scrubs, a vertical drag fails the pan so the screen still scrolls
  (`useChartScrub`; the pick is JS state, changed only when the index does). The chart calls
  `onScaleChange` on every render, so whatever it stores there is equality-guarded (it looped
  otherwise), and its y scale is NICED: axis values come from `yScale.domain()`, never from the
  domain passed in. Bar labels thin out from the last bar, which always keeps its own
  (`labelStride`). `BarChart` takes, additively (2026-12-01, for Nutrition's reports): `current`,
  the bar read at rest (the last by default); `guides`, levels across the plot told apart by MARK
  (a goal dashed, an average solid) and named with their values in a legend of RN text, the y
  domain reaching the highest (`barDomainMax`); and `stack`, each bar's `parts` in their colours
  with a legend. A pick belongs to the series as drawn (`seriesKey`: x and y, a stacked bar's parts
  included — `barSeries`), so new data, or new values on the same bars, drops it. No entering animation: a chart's resting state is drawn. `victory-native` is
  pinned to 42.x — 43 imports a renamed `react-native-skia` package, not the
  `@shopify/react-native-skia` Expo SDK 57 ships.
- **Long lists are `FlashList` (v2) and the list IS the scroller**: a FlashList inside a
  `Screen scroll` renders every row, so its screen is a non-scroll `Screen` (its list carries
  `TOP_BAR_GAP` and reports its scroll to the bar, "Screens") with the search fixed above the
  list and the rest as `ListHeaderComponent`. `ExerciseList`
  (library, editor picker, the session's add sheet — `inSheet` shrinks it to the sheet's cap and
  the keyboard the way `ScrollArea inSheet` does), session history (headings and rows as one flat
  list), the food search and the Guides & tools index (labels, guide rows and tool cards as one
  flat list) are; a short bounded list stays a plain map. A list drawn as slices of one card uses `CARD_SLICE`
  from `Card.tsx`, never a copy of its classes.
- **No placeholders.** A field's name is its `label` (or an `accessibilityLabel` when a section
  label above names it) and guidance or an example is its `hint`, which wraps — `Input`'s type has
  no `placeholder` (owner's call 2026-11-21: placeholders clipped, in Spanish above all). The one
  exception is a search field: `search="Search exercises"` draws the magnifier and the short
  placeholder, which is also its spoken name. **Nor does any other control draw stand-in text
  while empty** (owner's report 2026-12-01: "Pick the load" in the weight field was never fully
  shown): an empty control is an empty box. The sweep that day took it out of `LoadPickerField`
  (the unit stays; its dumbbell glyph went later that day, owner's call: the number alone;
  empty, its spoken name is "Weight (kg)"), `Select` and
  `ControlledSelect` (no `placeholder` prop: "—" on a new exercise's equipment is now its hint,
  "Optional: …") and `TagPicker` (no `placeholder` prop: "Pick at least one muscle" is its
  `hint`), and the never-drawn "Pick a time" of `StartTimeField`, whose value is always a time.
  A `Select` or `TagPicker` is named by its `label` (`Select` takes `accessibilityLabel` when a
  section label names it) and speaks its choice with it ("Equipment: Barbell"). A "—" that READS a
  value — a stat with no data, an unset `Stepper`, the effort chip's dash — is a value, not a
  placeholder, and stays. No marquee: moving text is unreadable and ignores reduced motion.
- **Text on any device**: never a hard `h-*` on a container that holds text (use `min-h-*` and let
  it grow — ES copy runs ~20% longer than EN and phones differ in font/display scale). One-line
  labels clamp with `numberOfLines={1}`; body copy that may overflow uses `<ClampedText>` (measured
  "Read more", expands or navigates); tappable knowledge is a `<TextLink>` (lime underline, same
  look as markdown links). Controls cap the OS font multiplier with
  `maxFontSizeMultiplier={CONTROL_FONT_SCALE}` (`components/ui/typography.ts`); body copy never.
- **A plain `View` that dims and holds children is `collapsable={false}`.** An opacity flipping
  between 1 and below 1 (`disabled ? 'opacity-40' : ''`) starts and stops the view being a stacking
  context, and Fabric then re-hosts its children between it and its parent. When other views
  change in the same commit, Android's mount layer can insert a child before removing it:
  "addViewAt … The specified child already has a parent", a hard crash (2026-11-17: the
  `SegmentedControl` track on the progress camera, dimmed while Retake/Use showed, crashed every
  "Use photo" — reproduced on the emulator, fixed by the prop, `SegmentedControl.test.tsx` guards
  it). A `Pressable` is safe (it is `accessible`, always a stacking context), and so is a view that
  clips (`overflow-hidden`). Wrappers that only lay out may collapse freely.
- **Accessibility** (audited 2026-11-09, mirrored on metri.info). Selected text sits on lime at
  40 % (`TEXT_SELECTION`, spread on every TextInput through `useTheme().textSelection`; Android
  also gets an opaque caret and handles): the opaque lime made selected text 1.16:1. `ink-400`
  is 136 136 146 and `ink-500` 124 124 134 so muted copy reads ≥ 4.5:1 on ink-900 (`global.css`
  and metri.info's tokens carry the same values). Under a screen reader a `<HoldButton>` ARMS on
  the first activation and fires on a second within 4 s — a TalkBack double-tap is a click, not a
  hold. State is never colour alone: session chips carry a glyph, the calendar strikes a missed
  day and outlines a rest day, the week strip uses shapes. Controls reach 44 dp (size or
  hitSlop). **NativeWind's rem is 14 dp here** (its metro `inlineRem` default), so the scale is
  NOT Tailwind's ×16: spacing `10`/`11`/`12` are pinned to exactly 40/44/48 dp in
  `tailwind.config.js` (`tailwind-config.test.ts` guards it) — `min-h-11` is the 44 dp floor —
  and every other step stays rem-based ×14 (`h-9` = 31.5, `h-8` = 28, `p-5` = 17.5); a comment
  quoting dp must say the real number. Toasts, the confirmations that are not toasted (Editors), a
  logged set, rest over, each ± step and a kept preset are announced (`announce` in `lib/announce.ts`, the ONE
  caller of `announceForAccessibility` — ESLint refuses another; never a live region on ticking
  text). Functional progress (the
  hold fill, countdowns) uses `ReduceMotion.Never`; decoration follows the system setting.
- **Docs markdown** (docs, legal, release notes) is `DocMarkdown` (`features/docs/`), the only
  module importing `react-native-enriched-markdown` (owner's call, 2026-12-01: it replaced the
  unmaintained `react-native-markdown-display`; native text, New Architecture only). Its styles
  (`markdownStyles.ts`, ONE module constant from the tokens) set every key that carries a colour,
  the unreachable ones too (tables, task lists, math, spoilers) — the library's defaults are
  light-theme hex (a white table, a #F9FAFB quote) that leak through a key left out. It draws the
  commonmark flavour with `latexMath` off (a `$` opened a formula) and strikethrough off (the
  docs' "~10%"), so a soft break reads as a space; quotes are curled before it draws
  (`smartQuotes`, `markdown-blocks.ts`: md4c has no typographer). **Tables never reach it**:
  `markdownBlocks` pulls every top-level pipe table out for `MarkdownTable`'s cards (a grid up to
  four columns, a card per row past that, cells that wrap) — its native GFM table sizes each column
  to its text (60–300 dp) and scrolls sideways, so nearly every table here ran off a phone card.
  A link, in prose or a cell, goes to the screen's `onLinkPress`, else to `openContentLink`; the
  renderer opens nothing itself. Text is not selectable (the native menu adds English-only items),
  body copy follows the OS font size, and what a screen reader says around lists, quotes and
  tables, and the iOS rotor's names, comes from the dictionaries (`markdown.*`; `{n}` and
  `{content}` are the renderer's): a label left out is spoken in the library's English. Formula blocks are one short line
  per formula, no column alignment.
- **Rest timer** state is MMKV (`features/training/rest-state.ts`), so it survives leaving the
  screen and the process; `features/notifications/rest-notification.ts` is the only module
  importing `react-native-notify-kit` (Android: OS-drawn countdown + Skip/+30 s/+1 min actions;
  the rest-over trigger shares the notification id so it replaces the countdown). Action presses
  can arrive headless — `index.js` registers the background handler — so those paths touch only
  MMKV and notifee. Scheduled reminders stay on `expo-notifications` (`service.ts`).
- **The session runs as a notifee foreground service** (`session-service.ts`, a pure loop with
  injected clock/sleep/effects), registered at the bundle entry beside the background handler.
  It spans the whole workout — idling at 5 s between rests, ticking at 1 s during one — and
  `endSession` is the ONLY place it stops, **and only when this process started it**
  (`stopService`): notify-kit delivers STOP through `startService`, so with no instance alive
  Android cold-starts one just to stop it and refuses its `startForeground` from the background
  — a fatal `ForegroundServiceStartNotAllowedException` that `reconcileSession` used to trigger
  on every cold launch (notify-kit 10.8 catches it upstream; the guard stays because a stop with
  nothing running is still a pointless service start). A stop that finds the app backgrounded
  waits for the next foreground.
  `endRest` redraws the training face and leaves it running. That is the only reason the alarm can ring at all: with the app merely backgrounded
  there is no React tree left to run it, and Android stops plain audio when the screen goes off.
  The service owns the countdown too, because exact alarms are denied by default from Android 14
  on for anything that is not a clock, so the `AlarmManager` trigger can land minutes late in
  Doze — it stays armed only as a fallback for a service the OS killed (same id, `rest-alarm-v2`
  carries the sound), and the service cancels it on the way to ringing so nothing sounds twice.
  The service needs `foregroundService.types` in the notify-kit plugin config, and a plugin
  change means a prebuild.
- **A registered notification channel is immutable.** Changing a channel's sound or importance in
  code is silently ignored on every device that already has it, which is why the channel ids
  carry a version suffix (`training-v1`, `rest-alarm-v2`) and the old ids (`RETIRED_CHANNELS`)
  are deleted on init. Bump the suffix whenever those settings change. Note a channel cannot carry both a sound and a vibration: Android sets `FLAG_MUTE_HAPTIC`
  as soon as a sound is attached, so the repeating buzz is driven from `lib/sounds.ts` instead.
- **There is ONE training notification** (`rest-notification.ts`, id `session`, channel
  `training-v1`): it changes face — training (next set, target, load, session clock), rest
  (countdown + Skip/+30 s/+1 min), rest over (ringing, Ready/+30 s) — and never disappears before
  finish/abandon. A re-display with the SAME id only re-notifies the foreground service; a second
  id would be refused while it runs. The face is derived from MMKV by `notification-content.ts`
  (pure, tested) and the copy (`NextSetCopy`, the rest labels) is frozen at write time because
  the headless redraws have no i18n. notifee keeps ONE background handler per process, so a
  second module registering its own silently unhooks the actions. The session screen redraws the
  card whenever its next set changes for any reason — a restored skip, a deleted set, a swap, a
  reorder, the unit — from `sessionNext`: the exercise under way, else the first with sets open in the CURRENT order. A skip moves on the same way, not from the exercise skipped (skipping one further down used to point the card past the half-done exercise). **A swiped-away card stays
  away**: the DISMISSED event sets `hidden` on the session record and `draw` skips the training
  and rest faces until the next session (rest-over still rings — it was asked for); a redraw never
  clears the flag, only a fresh workout does. `showSession` writes the MMKV
  record (`training/session-state.ts`); only finish/abandon call `endSession` (AFTER
  finishing/abandoning the log) — never a screen unmount, since leaving the workout does not end
  it — and boot redraws a record whose log is still open, drops one that is not. A session
  touches no scheduled reminder: the check-in hold, the after-session ask and the training-time
  hold went with their events (owner's call, 2026-12-01; `notif.checkinHold` and
  `notif.trainingHold` are retired MMKV keys).
- **`startRest` / `extendRest` / `endRest` are the only places the alarm starts or stops.** Screens
  never call `startAlarm` or `stopAlarm` themselves; a component that did would silence an alarm the
  service legitimately owns the moment the screen unmounted. `extendRest` takes negative seconds
  (`shiftRestEnd`); a reduction past zero ENDS the rest rather than ringing the lifter's own tap.
  **No countdown reads past 5:00** (`MAX_REST_SECONDS`, owner's call, 2026-12-01: a longer rest is
  a new rest): `startRest` starts a plan's longer rest at 5:00 (`cappedRestEnd`) and
  `shiftRestEnd` never lands more than 5:00 from now (a "+" never shortens a rest an older build
  started above it) — held there, not in the screen, so the shade's +30 s / +1 min obey it too.
  Finishing ends any rest of the workout (`finishNow` → `endRest`; the header's confirm ends it as
  it opens), and the set whose logging finishes the session starts none. `endRest` also records
  the rest it ends (`rest-taken.ts`, MMKV `training.restTaken`, safe headless); the next set takes
  it as `set_logs.rest_before_seconds` (`takeRestBefore`, the only writer: start to Ready/Skip, or
  to the set when never ended, clamped to 30 min), and `closeSession` clears it.
- **Sound cues** go through `lib/sounds.ts` — the only module importing `expo-audio`. Players are
  created once and kept (decoding on first play stutters), every call is try/caught (a cue must
  never break a save) and the rest alarm loops until `stopAlarm()`. Notification sounds are a
  separate path: bundled by the expo-notifications plugin (`app.json → sounds`) and named in the
  notifee channel. **Android resolves them from `res/raw`, whose filenames allow no dashes** —
  `rest_alarm.wav`, never `rest-alarm.wav`. The looping rest-over alert needs its OWN channel:
  sound is fixed per channel on Android, so it cannot share one with the silent countdown.
  **A channel is immutable once a device has registered it** — changing its sound or importance
  in code is silently ignored there, so bump the id suffix (`training-v1`, `rest-alarm-v2`) and
  add the old id to `RETIRED_CHANNELS` or the change only reaches fresh installs.
- **Touch feedback** goes through `lib/haptics.ts` — the only module importing `expo-haptics`. A
  screen names a cue (`haptic('confirm')`; the set is `HapticCue`), never a vibration. Android
  plays through `performAndroidHapticsAsync`
  (`View.performHapticFeedback`), which follows the system's own touch-feedback switch — so there
  is NO in-app setting — and needs no VIBRATE permission; the richer constants exist only from
  Android 11/14 and throw below, so every cue carries a fallback and a refused constant is never
  tried again. Calls are fire-and-forget and swallowed. Where it fires: the primitives' changes
  (`ChipRow`, `SegmentedControl`, `OptionSheet`, `Switch`, `Stepper`, a `RangeField` ± — never
  its slider's steps —, a `WheelPicker` row passing the band), a `HoldButton` (a tick as the fill starts, `heavy` as it fires), and the session —
  ± steps (a tick as a hold opens the step strip, `confirm` as a preset is kept), a set logged or corrected, an effort picked, a chip lifted / moved / put down, the
  workout finished. Rest-over has none: the alarm's repeating buzz (`lib/sounds.ts`) already is
  one. Never on navigation, scrolling or keystrokes.
- **Notification events** (`features/notifications/events.ts`) are a fixed catalogue the user tunes
  but never extends. Each carries a `group` (`body` | `learning`, the settings sections) and a
  `tuning` that decides its controls: `weekly` (the weekdays it fires on, at least
  one, and one time of day), `daily-random` (nothing but on/off), `monthly` (how many times a
  month, 1–4 — `timesPerMonthOf` — the day of the month of the first, 1–28 so no month skips it
  — `monthDayOf` clamps a stored value — with the rest spread evenly over 28 days from it,
  `monthDaysOf`: twice is the 1st and 15th, four times the 1st, 8th, 15th and 22nd — and one
  time of day; one OS `MONTHLY` trigger per day). Every event defaults ON, like
  the master switch (owner's call, 2026-12-01); the OS permission is still asked only when one is
  first due. The weigh-in is `weekly`, Monday, Wednesday and Friday at 07:30 by default — three,
  the weigh-ins a week the weekly average needs to be judged (owner's call, 2026-12-01) — and its
  days are the lifter's own pick: starting a nutrition phase no longer moves them to its check-in
  weekday; a config saved earlier keeps its own days. Body measurements is `monthly`, once on the 1st at
  07:30 by default and up to four times a month (owner's call, 2026-12-01: the tape changes too
  slowly to read between weigh-ins).
  The notifications screen is one section per subject (owner's call, 2026-12-01: the screen read
  as one undivided list): "All notifications" (the master switch), each `EVENT_GROUPS` entry
  (`SectionLabel` + its hint), then "Phone calendar", which is no notification and outlives the
  master switch. Every section heading is a `SectionLabel`; a control INSIDE a card is named by a
  field label (the form fields' small mono caption), never a `SectionLabel`, which is a heading.
  Titles are sentence case and never open on the lowercase brand ("Daily tip", not "metri tips"). The training-time reminder, the
  session check-in and the calorie nudge are RETIRED (owner's call, 2026-12-01: the calendar marks
  the days itself, so asking was inconsistent; the calorie nudge moved to Home's cards), and
  nothing derives a reminder from the program any more. The tip is ONE a day at a random moment
  of `TIP_WINDOW` (09:00–20:00), no count and no times to set (owner's call, 2026-12-01: tuning a
  tip was more than it is worth): the moment is SEEDED by the date (`tipMinuteFor`), so every
  reconcile books a day where the last one did and nothing doubles or reshuffles, and since a
  repeating trigger would land at one time every week each day is a one-shot, `TIP_DAYS_AHEAD`
  (14) booked ahead from today (`upcomingTips`) — a lifter who stops opening metri stops getting
  tips. A launch books the run and so does the first return to the foreground of each day
  (`topUpNotificationEvents`, which never asks for the permission): a process can outlive a
  fortnight, and the tips stopped while the lifter kept using the app. Consecutive days walk the rotating pool in `tips.ts` (`tipForDate`), so both locale pools
  must hold at least `TIP_DAYS_AHEAD` entries, in the same order (`tips.test.ts` enforces it).
  The reconciler **records each OS id as it is created** (an id it forgets can
  never be cancelled again) and runs **one at a time** — two overlapping reconciles cancel ids
  the other has not stored yet. **Removing an event means adding its id to `RETIRED_EVENT_IDS`** — the OS keeps
  firing notifications the catalogue no longer knows how to cancel. Budget matters: iOS caps a
  process at 64 pending requests, and tips alone take `TIP_DAYS_AHEAD`.
- **Weekdays are expo-numbered (1=Sun…7=Sat)** in every column and API (`workout_days.weekday`,
  `user_programs.training_weekdays`, notification schedules, `WeekdayChips`); Monday-first display
  order comes only from `DAY_ORDER` in `features/training/labels.ts`.
- **Share cards** are two templates, and `useShareCard` has exactly two callers (`ShareComposer`
  and `/progress/share`). The SESSION card (owner's calls: 2026-11-09, one template — the
  exercise, plan and day variants are gone; 2026-11-29, styles, formats and the card in the
  summary's page): ONE template (`components/ui/share/ShareCard`, its data `card-model.ts`)
  filled by `sessionShareModel` (`features/share/models.ts`) in three STYLES. Summary: a hero
  number — the top exercise's top set with its name and its reason (the 8-week progress, the
  record's reason, its volume), or the session's volume when that set has no weight on it, the top
  exercise then set apart under it — and the stats, four two by two, or three beside a volume
  hero, which is the fourth. Records: each record's set and its reason in words (`recordReason`),
  the FULL exercise name on its own line, clamped with an ellipsis, 4 to a story and 3 to a
  square, then "+n more"; a session that set none is never offered the style (`shareLooks`: a
  card that says "no records" is nobody's post). Sticker: the split and the four stats on NO
  background — the PNG keeps its alpha, so the lifter lays it over their own photo in a story —
  white words with a shadow, in its own 4:3 shape. Two FORMATS, story 9:16 and square
  (`card-sizes.ts`: a story keeps its words clear of a story viewer's bars; the head and the
  footer hold their places and only the body between them shrinks, so nothing runs off). The
  records are `sessionRecords`', a set is `setText`'s and a reason `recordReason`'s, the summary
  screen's own helpers, so the card and the page read the same (the card printed "60×8 kg" beside
  the screen's "60 kg × 8"). The composer is `ShareSheet` (`ShareComposer`), opened from the
  summary's Share and its card and from a session's share button in the day sheet: the cards side
  by side in a paging scroller (swipe, or pick the style by name), the format (inert under the
  sticker), then Share; each open starts on Summary as a story, and only the card in view carries
  the capture ref. Every preview is `ScaledCard` (a session card's through `ScaledShareCard`, in
  the page and in the composer alike) — the card laid out at its own size and only DRAWN scaled
  (the capture renders the view, never the frame's transform), a sticker over a `Checkerboard`
  that is never in the PNG. The PROGRESS card (owner's call,
  2026-11-17: photos may be shared when the lifter composes the card) — `/progress/share`,
  `ProgressShareCard` from `progressShareModel` (`features/photos/share-model.ts`): ONE pose, 1–4
  check-ins oldest first (1 single, 2 before/after, 3–4 timeline), story 9:16 / post 4:5 /
  square, in the metri FRAME (mark, title, stat tiles, footer) or CLEAN (photos, optional dates,
  one line of numbers, no mark). Numbers default to CHANGES and print a body weight only when
  "Full" is picked; "Hide face" is a blurred copy of each photo clipped to a top band (native
  image views, so view-shot keeps it — never a Skia canvas, which it may not capture). It lives in
  `features/photos/components/` (it needs `AlignedPhoto` and `mediaUri`; ui never imports features)
  and draws with `share/palette.ts`. Card text is `allowFontScaling={false}` (`CardText`): a
  fixed-size PNG must not overflow. Either card is a PNG built on the device at a FIXED 1080 px
  width, never the screen's density (`outputSize`, `share/formats.ts`, which both cards lay out
  from: 360 dp ×3 — a story 1080 × 1920, a square 1080 × 1080, the sticker 1080 × 810), that the
  lifter hands to the OS share sheet themselves (`share({ width, height })`, which resolves to a
  `shareFile` outcome — toasted only when it really failed — or `null` for a tap while one is
  under way — the guard is a ref, since a double tap lands before `busy` re-renders); nothing
  else captures a view, and nothing is uploaded. No style draws a muscle map (not for now, owner's
  call 2026-11-29).
- **Spotlight** (`features/spotlight/`) opens from `Screen`'s `onPullHold` — at the top of a tab,
  drag down and hold the finger for `HOLD_MS` (1 s; the progress hairline only starts after
  `HOLD_DEBOUNCE_MS`, so a scroll that merely began at the top never flashes it). The sheet opens
  at a FIXED 60 % with the screens as quick options until something is typed — it must not resize
  under the finger as results come and go. It is detected from the scroll view's OWN
  `onScrollBeginDrag` / `onScroll` / `onScrollEndDrag` through the pure reducer in `pull-hold.ts`;
  **never put a gesture detector on the scroll view** — a `Gesture.Native` + `Pan` wrapper stole its
  touches on the emulator and nothing scrolled. Sources are read once per open; only the four tab
  screens opt in (`TabScreen`) — a nested screen, the knowledge base included, has no hold. Its
  quick options list the knowledge base (`/explore`) and the quick answers (`/faq`) among the
  screens. Android never intercepts a drag on content that fits the screen, so a short tab has no
  spotlight gesture there (the knowledge base's search, one tap away in the header, still does).
- **Home is today, in the order a day uses it** (owner's call, 2026-12-01: hold what people
  really use, so they stay on it instead of opening other screens). Top to bottom, each under
  its `SectionLabel`: **Food today** (`FoodTodayCard`: the day's kcal from `useDiary` against
  the running phase's `targetKcal`, no red, and one button per `MEALS` entry into `/food/add`
  for that meal and today — a meal the diary gains appears by itself), **Next training**
  (`NextTrainingSection`: `nextTraining` — an open session's Continue wins, else
  `nextPendingSplit`, the Train tab's rule — with a compact Start through `useStartSplit`, the
  Train tab's start flow behind the blocking overlay; the row opens `SplitPreviewSheet`),
  **Calendar** (`WeekStrip`, which its title line's control swaps for `TrainingCalendar` and
  back; a day opens `DayDetailSheet`), **Photos** (`PhotosSection`, an ENTRY only: a thumbnail
  on Home would read photos from behind the privacy lock) and **For you**, the carousel. An
  update waiting to install (`HomeUpdateCard`) stays above it all and the announcement and
  Premium intro stay modals: an update is time-critical and a modal is read once, so neither
  belongs in a rotation. Home reads the day and the hour through `useHomeClock`, on focus AND
  on foreground: it is the tab a phone is left on overnight. The quick actions and
  `/home-customize` are gone (`settings.pinnedActions` is a retired MMKV id), and so is every
  standalone banner. **The carousel** (`Carousel` in `components/ui`, cards from the pure
  `homeCards`) moves on every `CAROUSEL_INTERVAL_MS` (7 s) and never while a finger is on
  it, its screen is out of focus, reduced motion is on or a screen reader is running; an
  advance announces nothing (no live region), the dots mark the page by shape as well as
  colour, and every page takes the tallest one's height. Its cards, in order: each shipped
  announcement (the modal shows one once; the card stays while it ships), the evening nudge
  (nothing logged by `EVENING_HOUR`, 18:00 — it replaces the Calories notification — and only
  for a lifter who keeps the diary, `usesDiary`: a running phase or food logged in the last
  `DIARY_RECENT_DAYS`, 14; owner's call 2026-12-01: no evening nag for someone who never logs
  food), the
  account pitch for a local lifter, the widget pitch (only when the widget is KNOWN absent),
  two guides for the phase that move one along each day, the tip of the day (`tipForDay`, the
  whole pool in turn) and "Learn before you lift". The three promos keep their banners'
  snoozes and MMKV ids, put away from their own cross. A card is a way in, never a gate.
- **The Metrics tab owns no content.** It renders `METRICS_SECTIONS`
  (`features/metrics/sections.ts`), a plain list in ONE fixed order (owner's call, 2026-12-01: a
  simpler tab that reads the same on every phone): the body map, this week's sets per muscle
  right under it, exercise trends, the body, and activity & sleep last. **The week's sets**
  (`WeekSetsCard`, `metrics/muscle-week.ts`) are the working sets since Monday per head, counted
  through `muscleBalance` (so `headShares`' fractional sets, the map's one rule) against
  `WEEKLY_SET_TARGET` (10–20, the guides' range): a bar per muscle on a 0–30 scale, the band
  framed OVER the fill from a third to two thirds, two muscles to a row, each a 44 dp button into
  the map's drilldown. They read the map's rows (its window always
  reaches back to Monday, one read), and `muscleDetails` builds both drilldowns: from the bars it
  counts the week but keeps the window's fatigue and recency, so a muscle trained last Friday is
  not "never". The customize screen, `useMetricsLayout` and its MMKV key are gone —
  `metrics.layout` is retired, never reuse it — so a section is added by one entry in its place,
  and its id is only a React key. The same call took off the progress photos (Home has them), the
  consistency calendar, the streak and week's volume, the training counters and volume charts,
  effort, recent workouts and the exercise history; don't bring them back here. Energy
  expenditure lives in Nutrition's "Phase & targets", beside the phase it sets (moved from Home,
  owner's call 2026-12-01), not here. **Synchronous reads a tab refreshes on return
  go through `useFocusRead`** (`lib/useFocusRead.ts`: once at mount, again after each focus
  transition has FINISHED) — reading them in the focus event, or on every render, re-ran the
  muscle model and three queries while the tab animation was still drawing. A CHANGED `read`
  (a new window, a resolved user) re-reads in that same render: waiting for the transition
  there meant its 450 ms fallback, and the body map drew the old window's sets against the new
  window's target (the colour flash). The body map's window answers the tap at once and reads
  in a `useTransition`; the map dims (after 120 ms, so a fast read never flickers) until every
  number lands together. Its views are a `<ChoiceCarousel>` — cards with an icon and a caption,
  for a few modes whose names alone don't say what they show. Every Metrics section (the body
  map, the heaviest block, leads), the knowledge base's topics past the second and a doc's
  markdown body mount through `<Deferred>` (staggered), so a push paints its header first. **"After the transition" means the
  navigator's `transitionEnd`** (`lib/useTransitionSettled.ts`, with a 450 ms fallback for a
  screen mounted without one): `InteractionManager.runAfterInteractions` is a deprecated stub in
  RN 0.86 (`setImmediate`), so `Deferred` and `useFocusRead` used to mount and re-read INSIDE
  the push — the docs screen's remaining jank. A deferred block holds a `Skeleton` meanwhile
  (the one loading look; a spinner is for work the user started). Markdown renders through
  `DocMarkdown` (native text, tables as cards, its styles and flags module constants so nothing
  re-sends — "Docs markdown"), and a long body mounts a `##` section a frame (`docSections`). `searchDocs` folds each
  locale's docs once (`WeakMap` on the array), so pass the module array, never a copy.
- **Body & goals** (`features/body/`). Weight is judged as a WEEKLY AVERAGE (`weekly.ts`; under 3
  weigh-ins a week is shown but never judged) and never alone — `interpretWeek` reads it with the
  key tape site (waist for men, hips for women). Tape sites are a code catalogue (`sites.ts`) over
  the long-format `body_measurements` table: add a site there, never a column; ids are wire
  format. A nutrition phase is a `body_goals` ROW — history, not a setting: the weight calendar is
  derived from its start date/weight/rate, weeks anchor to `startDate` (never ISO weeks), "active"
  is the newest row with `endedAt` NULL (no unique index — `startGoal` ends the previous one in the
  same transaction), and a calorie adjustment moves CARBS ONLY and appends to `adjustments` without
  resetting the start. **A cut is planned from its goal** (`plan.ts`): the lifter names a goal
  weight (opening on `cutGoal`'s recommended end, 10–12 % / 18–20 % body fat — `suggestPhase`'s bulk
  edge — or the healthy-BMI top without a reading, never under the lean floor), the pace stays
  inside the body-fat band (`suggestRate`: leaner = slower, 0.25–1 % a week), and the LENGTH follows
  from both in blocks of `CUT_BLOCK_WEEKS` with `BREAK_WEEKS` at maintenance between them — the
  phase saved is the first block; a length is never picked first for a cut. Calories derive from the
  pace (`energyTarget`), floored near BMR — the floor raises a notice, it never silently changes
  the pace; the editor and a refresh share one computation (`phaseTargets`). **A running phase
  never re-plans itself**: its `*AtStart` inputs are frozen, so a re-run TDEE (or a check-in that
  refreshed it) is OFFERED on the Nutrition tab (`TargetsRefreshCard`, from `refreshedTargets`)
  once the target would move at least one adjustment step — the carb steps already taken are
  kept, since they corrected the same formula's error — and `refreshGoalTargets` replaces the
  frozen inputs, so the offer only returns when they move again. Navy body fat from the tape is SAVED
  automatically with a full check-in (checkin.tsx) and the same sitting refreshes the TDEE snapshot
  when the profile is complete; weekly re-scaling of protein with tape noise is accepted and
  surfaced via the lean-basis notice. Calculator runs the user keeps are stored in the local-only
  `calculation_history` table (deliberately not synced — a synced table ships web-first). All rate/phase/matrix bands
  are data tables; tune them there. **One macro model**: `macroTargets` in `calculators/math`
  (g/kg, carbs = remainder) serves the calculator and the phase, mirrored 1:1 in the web repo.
- **Health data** (`features/health/`) is READ-ONLY and never kept. `health-connect.ts` is the only
  module importing `react-native-health-connect` (Android's Health Connect): steps, active energy
  and sleep — the three `android.permission.health.READ_*` entries in `app.json` match
  `HEALTH_METRICS`, add both together — read live by the Metrics "Activity & sleep" section on
  focus and on foreground (grants change in Health Connect's own screens), summarised by the pure
  `summarizeHealth` (an unrecorded day is unknown, not zero; today stays out of the average; sleep
  is per night, 18:00 to 18:00, keyed by the morning). Nothing is stored, synced or written to
  Health Connect, and `legal/content.ts` says exactly that — a cache or a sync of it changes the
  privacy claim first. Weight and body fat are deliberately NOT imported: the week is judged from
  the lifter's own weigh-ins and tape. iOS reads `unsupported` until HealthKit is added. The
  library needs `minSdkVersion` 26 (`expo-build-properties`). A spent read quota (`UNDERLYING_ERROR` naming
  the quota) or a grant revoked mid-read (`PERMISSION_ERROR`) is an answer, never a
  `captureError` (`isExpectedRefusal`); each metric is read on its own, so one refusal blanks
  only its own number.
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
- **Printed documents** (`features/print/`, `expo-print` only in `pdf.ts`). The format is
  metri.info's body page in print (`@media print` in its `globals.css`): ink on white, an eyebrow +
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
- **App-icon shortcuts** (`features/quick-actions/`, `expo-quick-actions`): Train (the Train tab —
  the one Start, and a session under way reopens from there), Check-in, Log food, Progress photo.
  `useQuickActions` lives in the TABS layout (the navigator is up and a lifter exists; the root
  layout would navigate before either) and sets them only for an onboarded user, clearing them
  otherwise; titles come from the dictionaries and are re-set on a language change. A delivered
  action routes by its id through our own table (`quickActionHref`), never by a payload href, and
  the cold-start action is consumed once. Ids are kept by the OS between launches: never rename one.
  Android draws the launcher icon on each (per-action icons need `androidIcons` in the plugin). A tab
  shortcut is switched to, never pushed (`isTabHref`): over a nested screen `dismissTo(href)`, on
  the tabs `navigate(href)` — a push from a screen stacked over the tabs mounted a second `(tabs)`
  tree.
- **The phone-calendar mirror** (`features/calendar/`, `sync.ts` the only module importing
  `expo-calendar`) is OPT-IN (`settings.calendarSync`, its switch on the notifications screen,
  outside the master switch — it is not a notification). It writes the ACTIVE enrollment's
  planned training days for the next `WEEKS_AHEAD` (4) weeks into a calendar metri creates for
  itself ("metri"; on Android a LOCAL-account calendar so no Google account syncs it), as
  ALL-DAY events with no alarms (owner's call, 2026-12-01: the training-time reminder whose hour
  it borrowed is gone, and a training day is a day). `allDayBounds` writes them the way each
  platform stores one: Android's provider keeps all-day events on UTC midnights (it snaps any
  other start to the UTC midnight before it, a day early east of Greenwich), iOS reads the local
  day. The pure `planSessions` assumes the plan keeps pace (this calendar week is the cursor's
  program week, each later one the next, rolling into the next phase) and the sync re-runs as the
  cursor really moves: `useCalendarSync` in the tabs layout on mount, on foreground and whenever
  the enrollment row changes. It DIFFS against what it wrote (`settings.calendarState`: the
  calendar id + each event's id and `date|all-day|title` key — the timed `date|minute|title` keys
  older builds wrote never match, so the first sync deletes those upcoming events and writes their
  days again all-day, never twice), keeps past events, and runs one reconcile at a time. It never reads
  another calendar's events — `getCalendars` only finds its own again after a reinstall. Turning
  it off deletes metri's calendar and everything in it. A refused permission is an answer: the
  switch stays off and says where access is granted.
- **The privacy lock** (`features/app-lock/`, `lock.ts` the only module importing
  `expo-local-authentication`) is optional per section — progress photos (every `/progress*`
  route: the timeline, a check-in, the viewer, the camera, compare and share) and the
  profile/settings screen — chosen in settings
  (`PrivacyLockCard`); either switch flips only after a successful authentication, and on only
  when the phone has a screen lock at all. `<LockGate section>` wraps the screen: locked, it draws a
  SOLID surface and mounts NOTHING of the screen (no photo is read behind it), asks the OS once
  on arrival and offers Unlock after a cancel, and Back always works. The unlock is IN MEMORY:
  one success opens every locked section until the app goes to the background (never on iOS's
  'inactive', never during the prompt itself — Android's PIN screen is another activity), and a
  process start begins locked. A system screen metri opens over a private section (the photo pickers, the camera permission dialog, the share sheet) goes through `keepUnlockedWhile`: Android reports it as
  going to the background, and the relock unmounted the very screen waiting for the answer. Only
  the two booleans are stored; biometrics and PINs never reach
  metri. A phone whose screen lock was removed opens (removing one takes the old PIN, and a lock
  nothing can satisfy would shut the owner out).
- **Progress media** (`features/photos/`) is LOCAL-ONLY: never synced, never in an export's files
  (the export carries metadata only), never written to the gallery. SQLite holds rows and the
  PATH of each file in `documents/progress/`; it never stores an image or a clip. A path is
  resolved by its file NAME at read (`mediaUri`, `media-path.ts`) because an app container can
  move — never render a stored `uri`/`thumbUri` directly. A CHECK-IN (`progress_checkins`, one
  sitting, a local date that is not unique) holds at most ONE photo per pose — `POSES` is
  front, back, left, right, flex in capture order (stored: add, never rename) — and any number of
  clips; a retake replaces the pose's photo (new files first, then the old ones go),
  `setMediaPose` swaps, and deleting the last item deletes the check-in. The table keeps its
  first name, `progress_photos`, because `progressPhotos` is an export key; `kind` tells a photo
  from a clip. Rows written before check-ins carry `checkin_id` NULL until `adoptLegacyPhotos`
  (idempotent, run by `useProgressLog` on mount) files them one check-in per local day. Photos are
  re-encoded at 2160 px on the long edge with a 600 px thumbnail; a clip is copied as recorded
  with a poster frame from `expo-video` (`thumbUri` '' when none could be read). Numbers beside
  a photo are READ from the body log, never stored on it: the 7-day average ending that day, the
  key tape site from the last 14 days, the phase and its week (`stats.ts`), worded once in
  `format.ts`. Every read is owner-scoped: the routes are deep-linkable.
- **The progress screens.** The timeline (`/progress`) is a FlashList of month headings and
  check-in cards, filtered by pose or clips (`filterTimeline`). A check-in (`/progress/checkin/[id]`)
  shows the five pose slots (an empty one opens the camera on that pose), its clips, the date and
  a note (a form), and deletes with a hold. The viewer (`/progress/[id]`) re-tags a photo's pose or
  plays a clip muted and looping at 0.25/0.5/1×; "Share clip" hands the file to the OS sheet. The
  CAMERA (`/progress/capture`) shoots every pose in one 3:4 frame (`ratio="4:3"`), walking `POSES`
  (`poseAfterSave`), front camera first; the ghost is the same pose from the previous check-in
  (`ghostFor`) at an adjustable opacity, FLIPPED on the front camera to match the mirrored
  preview — the saved photo is never mirrored. A check-in is created by the first SAVE, in the same transaction as its first
  photo (`addMedia` with `{ checkinId: null, date }`; today's latest is reused), so leaving the
  camera — or a save that fails — leaves nothing behind. Clips are silent (`mute`; the
  plugin strips the microphone), carry no pose and stop at `CLIP_MAX_MS` (15 s). The self-timer
  (3/5/10 s) ticks with `timerTick`, a haptic tick and an announcement. COMPARE
  (`/progress/compare`) is side by side, a wipe, a fade or a grid of four, over one pose, with the
  change in days, weekly-average weight and key tape site under it. A photo's `MediaAlign` is
  edited only there (side by side, or the After photo in a fade), clamped by `align.ts` so the
  photo always covers its frame, and the share card draws the same geometry. A progress screen whose
  subject is gone leaves with `<LeaveTo>` (`dismissTo` on focus), never `<Redirect>`, which
  replaced and stacked a second timeline.
- **Food diary** (`features/nutrition/`). The catalogue is a GENERATED module (`foods.data.ts`,
  built by `scripts/build-foods.ts` from USDA FoodData Central — never hand-edit a value; food
  slugs are written into `food_logs.foodId`, never rename one). Only user-made foods live in the
  DB (`custom_foods`). A `food_logs` row SNAPSHOTS its totals, so regenerating the catalogue or
  deleting a custom food never rewrites what was eaten; catalogue entries re-resolve their name
  at render so the language follows the app. Meals are `MEALS` in that order — breakfast, lunch,
  dinner, snack, `other` (the catch-all, owner's call 2026-12-01); `meal` is stored text, so a
  reader meets one it does not know as Other (`mealOf`, checked against `MEALS`: indexing an
  object found `constructor`), never drops it. **The tab has four
  sections** (owner's call 2026-12-01, after FatSecret's reports, read on one screen): TODAY (its
  title IS the day, with the stepper beside it; the calories as a ring and the macros and fiber
  as bars against the phase, `DayTotalsCard`; water; the meals), REPORTS (`NutritionReports`, a
  calendar week at a time, Monday first: calories per day with the goal dashed and the daily
  average solid, the split by meal with %, macros per day as shares of their energy, and a
  nutrients table of Total / Goal / ±), PHASE & TARGETS (the phase, its weekly weight check, the
  energy card) and YOUR FOOD DATA. The judged number is the week's average over LOGGED days (an
  unlogged day is unknown, not zero: it draws no bar and joins no average or goal — the table's
  goal is the daily target times the days logged), and the reports' percents add up to 100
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
- **The food history comes in as a file other tools write** (`food-csv.ts` and `food-import.ts`,
  pure — the one reading any future assistant reuses; `food-data.repo.ts` writes; `useFoodImport`
  asks and reports, as `useJsonImport` does for the JSON cards, its confirm written by the pure
  `foodImportSummary` in `food-import-copy.ts`; `FoodDataCard` only lays out the actions). Three shapes: the CSV, a plain JSON list with the CSV's keys (what an
  assistant writes), and any metri export, of which only `customFoods`, `foodLogs` and `waterLogs`
  are read. The CSV is one row per entry — `date` (YYYY-MM-DD), `meal`, `food`, `grams`
  (optional), `kcal`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g` (optional; any missing macro is
  0, like a quick add), `water_ml` (2026-12-01: a drink is a row with the date and `water_ml`
  alone — a `food` of water and no energy read the same — written after its day's food; a row
  that fills both a food's energy and `water_ml` is unreadable, never guessed; a file of the
  date and `water_ml` alone imports) — READ forgivingly (English or Spanish headers and meal words, `,` or `;`, decimal commas, RFC
  4180 quotes, a BOM; lookups are Maps, so a cell reading `constructor` finds nothing) and WRITTEN
  strictly (comma, CRLF, the English header, dot decimals, a BOM so spreadsheets read accents).
  Every row is untrusted: a real day not after today, a known meal, a name of at most 120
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
  the same way by (date, ml). Both AI prompts
  (`plan/import-prompt.ts`, `nutrition/food-prompt.ts`) end on an example a test imports, so a
  prompt can never drift from its importer. Training imports JSON only.
- **Meal ideas and day plans** (`meals.ts`, `plans.ts`) are CONTENT, not tables: read-only presets
  in code, bilingual copy beside the data (never the i18n dictionaries), ids a contract. Logging a
  meal expands it into its INGREDIENT rows so the lifter can drop or change one part. They are
  examples and the copy must keep saying so — the amounts come from the source recipes, not from
  anyone's targets. The knowledge base's food pages are GENERATED from the catalogue
  (`food-docs.ts`, one per `FoodCategory`, in the nutrition section after the web's guides) and
  their rows link to `/food/<id>`, which
  `openContentLink` routes into the app; adding a category needs an i18n key, a title/lead entry
  there, and nothing else.
- **The knowledge check lives on metri.info** (`/quiz`, `/es/test`): the knowledge base's card and the
  last onboarding step open it in the browser (`quizUrl`, `features/beta/links.ts`); the in-app
  quiz was removed on 2026-10-20 and `quiz.scores` is a retired MMKV key. The same card links the
  web's roadmap (`roadmapUrl`: `/roadmap`, `/es/ruta`; owner's call 2026-12-01: the plan to start
  from sits one tap from the guides it links), through `openExternal` like every link out.
- **Release check** (`features/release/`, accounts only): once a day `useAppUpdate` fetches
  metri.info `/api/latest-version`, validates it (`parseLatestRelease`) and caches it in MMKV; a
  failure is silent. "Newer" is not "download an APK": `updateKind` sends a same-`runtimeVersion`
  release through OTA (stage, then "Restart to update") and only a runtime change to the APK. Each
  newer version gets ONE local notification (master switch + existing permission, never prompts;
  an OTA version is announced only once staged, so the tap lands on a card). Release emails are an
  account toggle mirrored by `pushProfile` (`releaseEmails`, server default on). Local users never
  fetch — they get the installed version and the language-aware web download link only.
  `features/release/ota.ts` is the only caller of expo-updates.
- **External URLs go through `openExternal`** (`lib/open-external.ts`): a web page, a `mailto:`,
  the APK download. It swallows the OS refusal (no browser, an unhandled scheme) on purpose —
  environmental, never a `captureError`. Notification deep links are the other path (below).
  "Near you" (`features/nearby/`, a port of metri.info's `lib/nearby.ts` plus `sporting-goods`)
  is one of these: a keyless Google Maps search (`mapsSearchUrl`) worded in the app's language,
  drawn as chips by `NearbyLinks` — no location permission, no request from the app, nothing
  counted (the web's `nearby_opened` event has no counterpart: telemetry is for surprises), so a
  local user may tap one like any link out. `legal/content.ts` says so under Permissions.
- **Notification taps** open `data.url` only when `appLinkFrom` accepts it (`metri://` scheme
  only) — a payload naming a web page must never open outside the app.
- **Knowledge base: ONE source, metri.info's guides** (owner's call, 2026-12-01: the same
  guides, sections, titles, descriptions, tags and headings on both, so neither drifts). The web's
  MDX (`content/docs/{en,es}`) is GENERATED into `features/docs/content/{en,es}/<section>.ts`, one
  module per web section, by `bun scripts/sync-docs.ts` (`--source` or `METRI_DOCS_SOURCE`,
  default `../metri.info/content/docs`); commit its output, CI has no web repo, and never edit a
  generated module (its header says so) — fix the guide on the web and run it again. It also reads
  the web's glossary (`lib/glossary/data.ts`), citations (`lib/docs/sources.ts`, appended as the
  guide's last section), calculator routes and component labels. `scripts/sync-docs/convert.ts`
  (tested) turns every MDX component into plain markdown — `DocMarkdown` reads no JSX: `<Callout>`
  a labelled blockquote, `<AppCallout>` "In the app:" plus the web's feature sentence,
  `<NearbyLinks>` a `/nearby/<place>` link, `<Term>` a glossary link, `<MuscleBadge>` bold, web
  guide links `/docs/<id>`, web calculator links `/calculators/<id>` when the app has that
  calculator (`CALC_IDS`: all seventeen since the lb↔kg converter, 2026-12-01, so none is left a
  web link), "Metri" the app's "metri" — and
  fails the run on anything else (a lowercase tag too: JSX in MDX, and the app draws no HTML),
  and on a web guide whose id `app-only.ts` also writes (drop the hand-written copy first). The sections are the web's eight (`DOC_CATEGORIES`:
  getting-started, calculators, nutrition, training, recovery, supplements, progress, glossary);
  the app adds none. **The app's manual is the web's too** (owner's call, 2026-12-01: "the same
  info as web"): `metri-info`, `metri-app`, `app-guide`, `body-and-nutrition` and `app-faq` in
  getting-started, `records-and-suggestions` and `training-at-home` in training, so a change to
  what the app does is a change to those MDX guides on metri.info, then a run; the screens'
  links to them (`faq.tsx`, the program screen, the summary) are held by `app-links.test.ts`.
  What only the app carries lives in `content/{en,es}/app-only.ts`, written by hand, each guide
  in a web section with an `order` after the web's (100+): today only `app-conventions` (the
  icons and signals, last in getting-started), its ring row following `SYNC_PAUSED` as the legal
  page's does. `docs.test.ts` pins getting-started's order, holds the manual to the app's four
  tabs and to saying sync is paused while `SYNC_PAUSED` is on (the web's guides say "paused for
  now", so flipping the switch fails it until they are rewritten and generated again). The
  converter lowercases every "Metri" but "Metri Home", so the guides' copy leaves the other
  preset names' brand out ("the Progression program", not "metri Progression"). The food pages
  sit in nutrition (200+); the old `app` and `cardio` sections are gone (the web files
  `cardio-and-neat` under training). The glossary is the web's terms plus `appGlossaryTerms` (the app's own: per hand,
  rep test…; a term the web defines takes the web's words), one alphabetical table
  (`glossaryDoc`). Every guide has a one-line `description`. `content/{en,es}.ts` order it all
  (`orderDocs`); `docs.test.ts` enforces identical id sequences, the web's section order,
  resolvable `/docs/<id>` and `/calculators/<id>` links and no leftover component. Voice: metri's
  own, agnostic, no coach/course/brand names; numbers in tables (rendered as cards);
  `/nearby/<place>` opens that Maps search — `openContentLink(href, router, t)` takes the
  translator (the module stays free of the i18n provider's imports); an unknown place or
  calculator opens nothing, never the site, and `docs.test.ts` keeps one from shipping and the
  places the same in both languages; `/docs/<id>#<section>` opens the guide at that section.
  Citations stay untranslated.
  A new web section means `DOC_CATEGORIES` and `CATEGORY_LABEL` (`features/explore/topics.ts`).
  **Guides & tools splits as the web does**: Guides — the quick answers, the knowledge check and
  the roadmap, then every guide under its section, a row with its title, its description on one
  line and a READ mark (a check and the word, once the end of its body has been on screen:
  `features/docs/read-marks.ts`, MMKV `docs.read`, device-only, never synced or exported) — and
  Tools, laid out as the web's tools index (owner's call, 2026-12-01: two-to-a-row tiles held a
  name only and clipped in Spanish): the web's three menu groups (`TOOL_GROUPS`), each a
  `SectionLabel` whose hint says in a line what it holds, every tool a full-width `ToolCard`
  (`features/explore/`: its glyph from `CALC_META`, the web's name — the calculator's `h1` — and
  the tagline of what it works out, both wrapping), the exercise library opening Training; the
  search finds a tool by its name or its tagline, accents folded. The bar's list
  glyph opens `TopicBrowser`, every guide as a tree like the web's docs sidebar: a section folds
  open, a guide opens, its arrow lists the guide's `##` sections (`docOutline`) and a tap jumps
  there (the guide on screen scrolls instead). A guide's page has "On this page" under its
  title and, at its end, the guides before and after it IN ITS SECTION (`docNeighbours`; the
  web's run through the whole list).
  The screen is `/explore` ("Guides & tools"), a NESTED screen since 2026-12-01 (owner's call:
  four tabs for the daily work, and the library one tap away in every tab's header — the book in
  `TabHeader`). It opens on the quick answers (`QuickAnswersCard` → `/faq`) and the knowledge
  check, then the guides; its search finds the quick answers and the exercise library by name.
  Keep the route at `/explore`: doc tags, the missing-doc and missing-calculator redirects, the
  Home carousel's "Learn before you lift" card and any deep link name it. Home suggests guides
  by the running phase (`PHASE_GUIDES`, `features/home/guides.ts`, held to both languages by
  `app-links.test.ts`).
- Conventional Commits (commitlint); husky runs lint-staged pre-commit and `bun run ci` pre-push.

## CI & release (sideloaded beta — no store pushes a binary for you)

The workflows' own comments carry the why (`.github/workflows/`). Breakable rules:

- Never pass `--output` to a cloud `eas build`; the finisher downloads the artifact from the URL
  `eas build:list --json` reports.
- OTA publishes with `--channel beta`, never `--auto`. The build profile stays named `preview` —
  profile and channel names are independent.
- `runtimeVersion` = `fingerprint` policy + `fingerprint.config.js` (skips `ExpoConfigVersions` and
  `ExpoConfigExtraSection`, and hashes package.json's `enriched-markdown` block as an extra
  source). Don't revert to `appVersion`, don't delete the config — either strands every install
  from OTA.
- **Native vs JS-only dependencies**: a native module (e.g. `react-native-view-shot`,
  `expo-sharing`, `react-native-notify-kit`, `expo-audio`, `expo-blur`, `react-native-health-connect`,
  `expo-haptics`, `expo-quick-actions`, `expo-calendar`, `expo-local-authentication`,
  `expo-camera`, `expo-print`, `expo-video`, `react-native-enriched-markdown`) changes the `runtimeVersion` fingerprint → needs a new APK; JS-only
  libs (`react-native-reorderable-list`, `sql.js`, `react-native-body-highlighter` and
  `react-native-qrcode-svg` — both draw on the `react-native-svg` already bundled — `victory-native`
  on the bundled Skia, `@shopify/flash-list` v2, `fflate`) ship over OTA. Dev-only tools (`jest-expo`,
  Testing Library, `expo-atlas`) never reach the app.
  `@shopify/react-native-skia` is native (its postinstall copies the prebuilt binaries from its
  sibling packages, so it sits in `trustedDependencies` — bun skips it otherwise and the build
  has no Skia). `react-native-enriched-markdown` sits there too, though its postinstall downloads
  nothing: the `enriched-markdown` block in package.json turns off code highlighting, math and
  video, which its Gradle build and podspec read to compile them out (a smaller APK, no second
  Media3 beside expo-video's, and a `node_modules` copy the same on every machine, which the
  fingerprint hashes). No default fingerprint source sees that block, hence the extra source:
  flipping a flag there is a native change and needs a new APK.
- `app.config.ts` fails safe to the production API URL (dev URL only under
  `NODE_ENV === 'development'`); `eas.json`/workflows pin `EXPO_PUBLIC_AUTH_URL` on top.
- **A release is two workflows, and it is complete only once the second has attached its files.**
  `release-apk.yml` (called by release-please with the new tag, or dispatched with an existing one)
  only queues the EAS `preview` build of the tagged commit (`--no-wait`) and ends: it never waits
  on Expo's queue, which once outlasted a 90-minute job (1.25.0 shipped with no files).
  `release-finish.yml` checks every 15 minutes (its logic is `scripts/release/`): a scan of the
  newest five `metri-v*` releases lists any missing `metri-<version>.apk`, `.apk.sha256` or
  `release.json`, and for each it takes the newest EAS build of the tag's exact commit, version and
  profile. Finished: it writes the three files, uploads them (`release.json` last) and calls the
  webhook. Queued or building: it waits for the next check. Errored or cancelled: a red run with
  the build's link, never an automatic rebuild (it would loop). No build at all, 30 minutes after
  publishing: it dispatches `release-apk.yml` once. Both share the `release-apk-<tag>` concurrency
  group. EAS expires an internal build's APK (`expirationDate`, two weeks for 1.25.0); past it,
  only a rebuild helps.
- **Rebuild or replace an APK**: dispatch `release-apk.yml` with the tag, wait for that build (its
  expo.dev link is in the run's summary), then dispatch `release-finish.yml` with the tag: a
  dispatched tag re-attaches its newest build even when the release has its files. A release
  still missing them needs only the first step; the next check attaches it. By hand,
  `TAG=metri-v<version> bash scripts/release/resolve.sh` (read-only; `FORCE=1` for a release that
  has its files) shows what the finisher would do, and `attach.sh` with the same `TAG`, its
  `BUILD` and `DRY_RUN=1` writes the files and uploads nothing (without `DRY_RUN=1` it uploads).
- `release.json` keys (`version`, `tag`, `runtimeVersion`, `apk`, `sha256`, `sizeBytes`) are a
  contract with metri.info: add, never rename. That tagged release is the ONLY download source
  (the rolling `apk-beta` release is gone). In-app links open the website's download page, never
  an asset URL or `releases/latest` — GitHub creates the release well before its APK is attached.
- The metri.info notify webhook (`METRI_RELEASE_WEBHOOK_SECRET`) runs last in the finisher and
  never fails a release.
- The APK ships arm ABIs only (`expo-build-properties` → `buildArchs`) with R8 minification on;
  resource shrinking stays OFF (it cannot see `res/raw` sounds or images resolved by name). R8
  breakage only shows in a release build: smoke-test an EAS preview APK after any native change.
- Versions (`package.json`, `CHANGELOG.md`, `app.json → expo.version`) are release-please's; never
  bump by hand.
