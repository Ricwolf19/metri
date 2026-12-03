# Home (`src/features/home/`)

Read with the root `AGENTS.md`.

- **Home is today, in the order a day uses it** (owner's call, 2026-12-01: hold what people
  really use, so they stay on it instead of opening other screens; 2026-12-03: the next
  training first, "the most important", the food after it). Top to bottom, each under its
  `SectionLabel`: **Next training** (`NextTrainingSection`: `nextTraining` — an open session's
  Continue wins, else `nextPendingSplit`, the Train tab's rule — with a compact Start through
  `useStartSplit` (it asks about recovery first), the Train tab's start flow behind the
  blocking overlay; the row opens
  `SplitPreviewSheet`), then **the due banner** when a body reading is owed (below), **Food
  today** (`FoodTodayCard`: the day's kcal from `useDiary` against the running phase's
  `targetKcal`, no red, and one button per `MEALS` entry into `/food/add` for that meal and
  today — a meal the diary gains appears by itself), **Your history** (a compact "Timeline ›"
  on its title line into `/timeline`, owner's call 2026-12-03, and `PhotosSection`, an ENTRY
  only: a thumbnail on Home would read photos from behind the privacy lock; one row, the
  heading's lone companion, so it sits on the page with no card — `src/components/AGENTS.md`
  "Containers") and **For you**, the
  carousel. The calendar moved to the top of Metrics (owner's call, 2026-12-03,
  `src/features/metrics/AGENTS.md`). An update waiting to install (`HomeUpdate`) stays above it
  all as a card, and is also offered ONCE as a popup when the app opens, never during a workout
  (owner's call, 2026-12-02: `UpdatePrompt`, its rules under "The release check" in
  `src/features/AGENTS.md`; the card is the reminder after a "Later"). The announcement and the
  Premium intro stay modals, and the popup waits while either is up: an update is time-critical
  and a modal is read once, so none of them belongs in a rotation. Home reads the day and the
  hour through `useHomeClock`, on focus AND on foreground: it is the tab a phone is left on
  overnight (Metrics' calendar reads the same clock). The quick actions and `/home-customize`
  are gone (`settings.pinnedActions` is a retired MMKV id).
- **The due banner** (`DueBanner`, owner's call 2026-12-03: "the weigh-in and the check-in need
  to be an important part that we don't forget", for the fullest history) is the one standalone
  banner, right under the next training and ONLY while a reading is owed. `useBodyDue`
  (`metrics/useBodyDue.ts`, the pure rules in `metrics/due.ts`) reads the lifter's own days: the
  weigh-in reminder's weekdays (the `weigh-in` event; its switch off asks nothing), the check-in
  on the running phase's check-in weekday from the phase's start, else the body-measurements
  reminder's days of the month (`measurements`). A day asked for is settled by a reading on it
  or after it (a weigh-in = a body metric with a weight, a check-in = any tape site); `since` is
  the first day asked for after the last reading, so the banner says due today or overdue since
  a date, in words as well as tone (lime, amber when overdue — never red), and a lifter with no
  reading at all is asked for the first one. Its one button opens the flow that settles all of
  it: an owed check-in opens `/body/checkin` (scale AND tape), a weigh-in alone the quick
  `WeighInSheet`. It goes the moment the reading lands (live queries). The cross hides it until
  tomorrow (`due-hidden.ts`, MMKV `home.dueHiddenOn`, a day key), never for good.
- **The carousel** (`HomeCarousel`: `Carousel` in `components/ui`, cards from the pure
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
  food), the account pitch for a local lifter, the widget pitch (only when the widget is KNOWN
  absent), two guides for the phase that move one along each day, the tip of the day
  (`tipForDay`, the whole pool in turn, always there) and "Learn before you lift". The three
  promos keep their banners' snoozes and MMKV ids, put away from their own cross. A card is a
  way in, never a gate.
