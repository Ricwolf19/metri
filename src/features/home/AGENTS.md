# Home (`src/features/home/`)

Read with the root `AGENTS.md`.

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
  update waiting to install (`HomeUpdate`) stays above it all as a card, and is also offered
  ONCE as a popup when the app opens, never during a workout (owner's call, 2026-12-02:
  `UpdatePrompt`, its rules under "The release check" in `src/features/AGENTS.md`; the card is
  the reminder after a "Later"). The announcement and the Premium intro stay modals, and the
  popup waits while either is up: an update is time-critical and a modal is read once, so none
  of them belongs in a rotation. Home reads the day and the hour through `useHomeClock`, on focus AND
  on foreground: it is the tab a phone is left on overnight. The quick actions and
  `/home-customize` are gone (`settings.pinnedActions` is a retired MMKV id), and so is every
  standalone banner. **The carousel** (`Carousel` in `components/ui`, cards from the pure
  `homeCards`) moves on every `CAROUSEL_INTERVAL_MS` (7 s) and never while a finger is on
  it, its screen is out of focus, reduced motion is on or a screen reader is running; an
  advance announces nothing (no live region), the dots mark the page by shape as well as
  colour, and every page takes the tallest one's height. It draws its own "For you" heading,
  and none when it has no page. **It is keyed by its cards' ids**: Android's horizontal scroll
  view keeps its offset when its content shrinks, so putting away the card on screen (the last
  one — "Open the guides" does on its way out) left "For you" over an empty page (owner's
  report, 2026-12-03); a card set that changes starts a fresh row on its first page.
  `carousel-cards.test.ts` walks every phase × hour × day × diary × promo put away and holds
  each card to content in both languages. Its cards, in order: each shipped
  announcement (the modal shows one once; the card stays while it ships), the evening nudge
  (nothing logged by `EVENING_HOUR`, 18:00 — it replaces the Calories notification — and only
  for a lifter who keeps the diary, `usesDiary`: a running phase or food logged in the last
  `DIARY_RECENT_DAYS`, 14; owner's call 2026-12-01: no evening nag for someone who never logs
  food), the
  account pitch for a local lifter, the widget pitch (only when the widget is KNOWN absent),
  two guides for the phase that move one along each day, the tip of the day (`tipForDay`, the
  whole pool in turn) and "Learn before you lift". The three promos keep their banners'
  snoozes and MMKV ids, put away from their own cross. A card is a way in, never a gate.
