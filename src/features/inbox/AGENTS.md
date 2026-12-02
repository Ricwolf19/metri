# The inbox (`src/features/inbox/`)

Read with the root `AGENTS.md`. The analytics its rules read are in
`src/features/training/AGENTS.md` (Analytics, Adherence), `src/features/metrics/AGENTS.md` (the
week's sets), `src/features/nutrition/AGENTS.md` (the reports) and `src/features/body/AGENTS.md`.

- **The bell** (`components/InboxBell.tsx`, owner's call 2026-12-02, after FatSecret's bell) sits
  in every tab's header row, left of the book (`TabHeader`, one self-contained line). Its lime
  badge counts the unread notes plus the unseen news ("9+" past nine), drawn for the eye and
  hidden from a screen reader, which hears the bell's name instead ("Inbox, 3 unread"). It opens
  `InboxSheet`: a tall `<Sheet fill>` (`75%`, pull to `92%`, the same height on either segment)
  with Messages | What's new, "Mark all as read" while anything is unread, and on each open a
  fresh body (`useOpenKey`) that starts on Messages unless only news is unread. A row
  (`InboxRow`) is its kind's glyph, what it is and when (`useDateFormat`), the title, two lines of
  body (`ClampedText`) and "Opens metri.info" for a web page; unread is a lime dot AND the word
  ("Unread", "New") AND a bold title, never the dot alone, and the row is one button whose spoken
  name carries the whole body. A tap marks it read and follows it: a tab is switched to
  (`router.navigate`, `isTabHref`), a screen pushed after the sheet closes (a Modal stays drawn
  over a push), a web page opened through `openExternal` with the inbox left open. A note's cross
  dismisses it (a tap: it is no data, and it is worked out again next week if still true); both
  that and "Mark all as read" are spoken (`announce`), never toasted.
- **Fully offline.** Nothing here fetches or sends: the notes are worked out on the phone from
  SQLite, the marks stay in MMKV, and metri.info is only ever opened as a link. No push
  notification comes from it either — the reminders stay `features/notifications`'.
- **Notes** are pure rules (`rules.ts`) over ONE read pass (`inbox.repo.ts`: the active enrollment
  and its current phase's exercises, the last finished session, two weeks of working sets through
  `loadedSets` + `muscleIndex`, the running phase, the diary's seven days before today, the last
  weigh-in WITH a weight). Every rule reuses a number the app already computes — never new maths
  — and every threshold is a named constant with its reason beside it: not training
  (`NOT_TRAINING_MIN_DAYS`, past the plan's own longest rest, on a planned day or the day after),
  too much volume (the Metrics bars: `setsThisWeek` + `muscleBalance` past `WEEKLY_SET_TARGET`;
  the fatigue model is left out on purpose — a model, never a reading to alarm on), a planned
  primary mover with no set in `UNDER_TRAINED_DAYS`, calories off the phase target by more than
  `KCAL_TOLERANCE` and protein short (`PROTEIN_SHORT_SHARE`) on most days — both only with
  `MIN_LOGGED_DAYS` logged, read through `weekReport` so an unlogged day stays unknown — no
  weigh-in for `WEIGH_IN_GAP_DAYS` while a phase runs, and once each the roadmap and (after a
  first session) the knowledge check on metri.info (`roadmapUrl`, `quizUrl`). No red, no
  "failed": over or under is said in words, like the diary's.
- **One note per rule per week, at most**: a weekly rule's id carries the week's Monday
  (`volume-high:2026-11-30`), so read and dismissed marks hold all week and next week's note is a
  new one; the two one-time notes are `roadmap` and `quiz`. A note stores data, not words
  (`types.ts`); its kind and destination follow from its rule (`RULE_META`, also the order of a
  day's notes) and its words are written at render (`copy.ts`), so the language and the number
  format follow the app. A note keeps the day it FIRST appeared (`withFirstDates`).
- **When the work runs**: `useInboxRefresh` in the tabs layout works the notes out on mount and on
  every foreground, at most once a day per lifter (`isRefreshDue`), and afresh whenever the inbox
  opens (`inboxOpened` → the handler it registers), the one moment they are read — so a lapse
  already trained away is gone. Never per render. The bell itself reads only the MMKV store, so a
  header never reaches into SQLite (and renders under Jest with no database).
- **State** (`store.ts`, MMKV, device-only — never synced or exported, a reading aid like the
  guides' read marks): `inbox.messages` caches today's notes as `{ v, userId, day, messages }`
  (`CACHE_VERSION`: bump it when a note's shape changes, and an older cache is worked out again,
  never misread; a note naming an unknown rule is dropped), `inbox.read` and `inbox.dismissed`
  are id lists (`keepIds`: an id still computed keeps its mark, the stale ones are capped at the
  newest 100), `inbox.newsSeen` the what's-new ids seen — absent, every item but the newest
  counts as seen (`seedSeenNews`), so a first look is one piece of news, not a backlog. Looking
  at What's new marks it seen at once; its "New" marks stay for that visit.
- **What's new** (`whats-new.ts`) is CONTENT, curated, bilingual beside the data (never the
  dictionaries), newest first. Not the changelog: `CHANGELOG.md` is release-please's English
  developer text, and the release check's `notes` are the same text, fetched for accounts only
  (a local user never has them). A release with something a lifter would notice adds its item ON
  TOP (`whats-new.test.ts` holds the order, both languages and the web links); an item may wait
  for its `version` until its release is cut. `web` items are metri.info's own news, opened in the
  browser in the app's language. "See every release" opens the GitHub releases page
  (`betaLinks.releases`, as the beta and FAQ screens do). Ids are a contract: never rename one.
