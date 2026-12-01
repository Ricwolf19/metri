import { SYNC_PAUSED } from '@/features/sync/paused';

import type { DocSection, GlossaryTerm } from '../../types';

/**
 * The sync passages follow the kill switch (`features/sync/paused.ts`), as the
 * legal page's does: while sync is paused for maintenance no guide says it
 * runs, nor reads the ring's colours, which cannot show meanwhile.
 */
const SYNC = SYNC_PAUSED
  ? {
      ringRow:
        'Cloud sync status, with Premium. Sync is paused for maintenance, so for now it stays a plain gray circle.',
      ringColours:
        'Nothing is wrong while it is gray: everything you log stays on this phone, and you can export it anytime.',
      offline:
        'Cloud sync, what Premium adds, is paused for maintenance for now, so nothing is sent or received.',
      premium:
        'Automatic cloud sync and backup, so your training is safe and identical across devices. It is paused for maintenance for now: nothing is sent or received, and a Premium plan stays as it is. It needs a free account first. During the beta, access is granted on request.',
      data: 'Everything is stored on the phone. Cloud sync is paused for maintenance for now, so nothing leaves it, Premium or not. Once it is back, Premium syncs your training data (programs, workouts, sets, adherence, body metrics) to your account.',
      ring: 'It is the sync indicator, with Premium. Cloud sync is paused for maintenance, so for now the ring stays a plain gray circle. Nothing is wrong: everything you log stays on this phone.',
    }
  : {
      ringRow: 'Cloud sync status. Only appears with Premium sync.',
      ringColours:
        'The ring colours: **green** means everything is backed up, **blue** means syncing right now, **gray** means offline with changes queued, **red** means the last sync failed. Tap the avatar to see details and recent activity.',
      offline: 'Sync, when you have it, runs in the background whenever there is a connection.',
      premium:
        'Automatic cloud sync and backup, so your training is safe and identical across devices. It needs a free account first. During the beta, access is granted on request.',
      data: 'Everything is stored on the phone. Without Premium nothing leaves it. With Premium, your training data (programs, workouts, sets, adherence, body metrics) syncs to your account.',
      ring: 'It is the sync indicator and only appears with Premium. Green is backed up, blue is syncing, gray is offline with changes queued, red means the last sync failed. Tap the avatar for details. Sync failures are otherwise silent by design.',
    };

/**
 * The guides only the app carries, written here and never generated: its manual
 * (in metri.info's "getting-started") and two training guides. The rest of the
 * knowledge base is generated from metri.info by `scripts/sync-docs.ts`.
 * `es/app-only.ts` keeps the same ids in the same order. @see AGENTS.md "Knowledge base"
 */
export const appOnly: DocSection[] = [
  {
    id: 'app-guide',
    category: 'getting-started',
    order: 101,
    title: 'Using the app: modules & tips',
    description: 'Every tab, what it does, and the small habits that make daily use faster.',
    tags: [
      'app',
      'guide',
      'home',
      'train',
      'metrics',
      'nutrition',
      'progress',
      'settings',
      'widget',
    ],
    body: `The app has four tabs at the bottom. At the top of each sit a book that opens
**Guides & tools** and a menu behind the gear. This guide walks through each tab, in the
order you will meet them, and ends with the small habits that make daily use faster.

## Home

Home is your day at a glance, in the order you use it. **Food today** puts the calories
you have eaten against your phase's target, with one button per meal that opens the food
search for it. **Next training** shows the split up next with **Start**, or **Continue**
while a session is open. The **calendar** is the week strip; tap **Month** to open the
whole month, and any day opens its details: every set you logged, the day's food and
water, a **share** button on each session, and a way to mark a past day by hand. Then come
your **progress photos**.

At the end, a carousel changes every few seconds: guides for the phase you are running, a
tip, the home screen widget, and in the evening a reminder if nothing is logged yet. Touch
it to hold it still, or swipe through it.

## Train

Train is where programs live. **Ready-made plans** come with the app; **your programs**
are the ones you build or import. A program is a tree:

| Level | What it holds |
| --- | --- |
| **Phase** | A block of weeks with one goal (for example, strength, then volume) |
| **Split** | One session in the week: Push, Pull, Legs, or AM / PM |
| **Exercise** | Sets, rep range, RIR target, rest time |

In the editors, **long-press a row and drag** to reorder phases, splits or exercises.
Structure changes (add, delete, reorder) are saved right away; text and numbers are saved
when you tap Save.

Tap **Start** on a program and the app validates it first (every phase needs splits, every
split needs exercises). Then it asks for the **days you train**: every phase with the same
number of splits trains on those days, in split order, and the hour is up to you. This
schedule drives your consistency calendar (and your phone's calendar, if you turn that on). Only one program is active at a time; switching replaces it, and
abandoning keeps every workout you logged.

At the end of Train, **Your training data** exports your programs, sessions, sets,
adherence, exercise notes and settings, and your own warm-ups as one .json file, and
imports one: from this app, a full backup or an AI (**Fill it with AI** copies a
ready-made prompt that writes the file). Only the training in a file is read, and
importing the same file twice duplicates it.

### The workout screen

Each exercise shows its planned sets and last week's numbers. For each set you log
**weight × reps**, optionally the **RIR** you had left, and whether you went to
**failure**. Add an extra set when the plan is not enough. When you finish, a summary shows
volume, working sets, duration and new PRs, with your **share card** under them: tap it, or
**Share** at the bottom, to pick a style (the summary, your records, or a sticker with no
background to lay over your own photo) and a format (a story or a square).

After a set the **rest timer** starts. One **−** and one **+** shift it by your step (30 s
until you change it: hold either to pick another, once or as your new step), and **Skip**
ends it; no rest runs past 5:00. On Android it also posts a lock-screen notification with a **live countdown**
and **Skip**, **+30 s** and **+1 min** buttons, so you can leave the phone on the bench.
Tapping the notification brings you back to the next set. When the rest ends, the
notification changes to "Rest over".

## Metrics

Metrics reads what you logged. The **body map** shows which muscles your training reached,
with this week's sets per muscle under it, and **exercise trends** show what is moving.
**Body** holds your weigh-ins, judged as weekly averages, and the tape. On Android,
**Activity & sleep** reads your steps, active energy and sleep from Health Connect and keeps
none of it.

## Nutrition

Nutrition opens on the day: calories and macros against your phase, your **water**, and one
block per meal to log food in. Below come the week's **reports**, your **phase & targets**,
and **Your food data**, to bring a history in or take the diary out.
[Body log, phases and the food diary](/docs/body-and-nutrition) explains how they work
together.

## Guides & tools

Tap the **book** at the top of any tab. Guides & tools is split like metri.info, under the
same names. **Guides** opens on the **quick answers**, the knowledge check and the roadmap,
then lists every guide under the website's sections, each with a one-line description and
a check once you have read it to the end. **Tools** holds the calculators in the website's
three groups and the exercise library. The search above both finds anything, by name or by
tag. Calculators can save their result to your profile, where Home picks it up.

The **list** at the top right opens every guide as a tree: tap a section to fold it open,
a guide to read it, or the arrow beside a guide to see its sections and jump straight to
one. A guide shows **On this page** under its title, and the guides before and after it in
its section at the end.

## Profile & settings

Tap the gear at the top of a tab and open **Settings**. Here you set:

- **Units**: kg or lb.
- **Clock**: 12-hour or 24-hour.
- **Date format**: system, day/month/year, month/day/year, year-month-day, short month, or full.
- **Number format**: system, 1,234.5, 1.234,5 or 1 234,5.
- **Language**: English or Spanish.
- **Account**: create one, sign out, or see where the password is managed.

The same menu holds:

- **Notifications**: a weigh-in reminder on the days and at the time you pick, a monthly
  one to take your measurements, and one tip a day, each with its own switch. Your planned training days can also go into the phone's
  calendar.
- **Plan**: the full backup (everything in one .json file, out and back in, no account
  needed) and the printable body report. Training and food carry their own import and
  export at the end of their tabs.

## Practical tips

- **Irreversible actions need a hold.** Delete, abandon and discard buttons fill up while
  you press; release early and nothing happens.
- **Leaving an editor with changes** asks Save & leave, Discard or Cancel. Nothing is lost
  by accident.
- **The Android widget** shows your streak and next session on the home screen. Long-press
  the home screen, open Widgets and add metri.
- **The calendar follows the schedule** you set when you started the program: a planned day
  that passes with nothing logged is marked missed for you. Change a split's weekday in the
  program editor and the calendar moves with it.
- **Left a session open?** The app asks whether to save it as completed or discard it the
  next time you return.

Related: [What the icons and links mean](/docs/app-conventions),
[FAQ](/docs/app-faq), [How a program works](/docs/how-a-program-works).`,
  },
  {
    id: 'app-conventions',
    category: 'getting-started',
    order: 102,
    title: 'What the icons and links mean',
    description: 'The buttons, bars, colours and motion the app uses, so no tap surprises you.',
    tags: ['app', 'icons', 'ui', 'conventions', 'colors'],
    body: `The app uses a small set of visual signals and sticks to them everywhere. Once you
know them, you never have to guess what a tap will do.

## Buttons and links

| Signal | Meaning |
| --- | --- |
| **Lime button** | The one primary action on this screen. There is never more than one. |
| **Lime underlined text** | Tappable knowledge: "Read more", "Read the guide". Opens a doc. |
| **Red press-and-hold button** | Irreversible. Hold until the fill completes; release early to cancel. |
| **Outlined or gray button** | A secondary action: cancel, skip, edit. |
| **Read more after "…"** | Long text is clamped. Tap to expand it in place or open the full doc. |

## The top bar

| Icon | Meaning |
| --- | --- |
| **Book** | On a tab: Guides & tools (the quick answers, Send feedback, every guide and calculator). On any other screen: the guide for that screen. |
| **Flask** | You are on the beta build. Tap to see what is new. |
| **Gear** | The menu: Settings, Notifications, Plan, and Terms & Privacy. |
| **Ring around the avatar** | ${SYNC.ringRow} |

${SYNC.ringColours}

## Calendar and week strip

| Colour | Meaning |
| --- | --- |
| **Lime** | You trained that day. |
| **Red** | A planned training day you did not log. |
| **Gray** | Rest day, planned or marked by you. |
| **Empty** | Nothing recorded. Unplanned days never count against you. |

Tap any day to open its detail sheet.

## Layout signals

| Element | Meaning |
| --- | --- |
| **Small mono uppercase label** | A section header. Groups the cards below it. |
| **Chips** | Filters or tags: weekdays, muscle groups, equipment. Tap to toggle. |
| **Drag handle on a bottom sheet** | Drag down to close; tap to expand. |
| **Drag handle on a list row** | Long-press the row, then drag to reorder. |
| **Fade at the edge of a list or strip** | There is more; scroll to see it. |
| **Toast at the top** | News the screen cannot show: an error, or something done out of sight. It leaves on its own, or swipe it up. |

## Motion

Nothing bounces. Dialogs fade, sheets rise briefly, press feedback is instant. If something
animates for longer than a blink, it is telling you to wait (for example, while a workout
is being saved).

Related: [Using the app: modules & tips](/docs/app-guide), [FAQ](/docs/app-faq).`,
  },
  {
    id: 'app-faq',
    category: 'getting-started',
    order: 103,
    title: 'FAQ',
    description:
      'Short answers on the web and the app, plans, your data, the beta and everyday use.',
    tags: ['app', 'faq', 'plans', 'premium', 'offline', 'data', 'feedback'],
    body: `Short answers to the questions that come up most. For a tour of each screen, read
[Using the app: modules & tips](/docs/app-guide).

## Web and app

**What is the difference between metri.info and the app?**
The web has every calculator and guide, free and without signing up, plus your optional
account (email, password, plan). The app is for daily training: logging sets, the rest
timer, the consistency calendar, progress photos and reminders. One account works on both.

**Does the app work offline?**
Yes, fully. The database lives on your phone and every screen reads from it.
${SYNC.offline}

## Plans

**What does Free include?**
Everything: programs, logging, calculators, guides, calendar, photos, reminders, export and
import. No account is needed. A free account adds account security and restores your
profile if you reinstall.

**What does Premium add?**
${SYNC.premium}

**I started without an account. Can I create one later?**
Yes. Signing in adopts the local profile you already have; nothing is copied or duplicated.

## Your data

**Where does my data live and what leaves the device?**
${SYNC.data}
Photos and reminders never leave the device in any mode. Error reports carry only an account
id, never personal data.

**How do export and import work?**
Each module carries its own at the end of its tab, and none needs an account. **Train**
exports your programs, sessions, sets, adherence, exercise notes and settings, and
warm-ups as one .json file and imports
one; it reads only the training in a file, a full backup included. **Nutrition** brings a
food history in from a CSV or JSON file (a spreadsheet, another app, an AI or a metri
export): it shows what it read before writing anything, skips entries already in your
diary and names the rows it cannot read. It exports the diary as CSV or JSON and hands you
a CSV template: one row per entry, with the columns date (YYYY-MM-DD), meal, food, grams,
kcal, protein_g, carbs_g, fat_g and fiber_g. **Your plan** keeps the full backup:
everything in one .json file.

A .json import adds its rows with fresh ids, so importing the same file twice duplicates
it (the food import is the exception: it skips what is already there). Each tab's **Fill
it with AI** copies a ready-made prompt: paste it into any assistant, describe your
history, and it writes a file to import.

**What does the ring around my avatar mean?**
${SYNC.ring}

## The beta build

**Why an APK instead of the Play Store?**
metri is in open beta. Shipping the APK directly lets updates reach you the same day
without a store review, and most updates arrive over the air without reinstalling.

**Why is there no iOS version?**
Apple requires TestFlight for betas, and that step is not prepared yet. The code already
runs on iOS, so it will follow once the beta stabilises.

## Everyday use

**How do rest notifications behave when the phone is locked?**
On Android the rest timer posts a notification with a live countdown drawn by the system,
so it keeps ticking with the app in the background or the screen off. It has **Skip**,
**+30 s** and **+1 min** buttons that work from the lock screen, and tapping it brings you
back to the next set. When time is up it turns into "Rest over".

**How do I change language, date, number or clock format?**
Tap the gear at the top of a tab and open **Settings**. Language, Time format, Date format
and Number format are all there and apply instantly.

**How do I send feedback?**
Tap the book at the top of any tab, open **Quick answers** and tap **Send feedback**. It
goes straight to the team and shapes what ships next.

Related: [What the icons and links mean](/docs/app-conventions),
[What is metri?](/docs/welcome).`,
  },
  {
    id: 'body-and-nutrition',
    category: 'getting-started',
    order: 104,
    title: 'Body log, phases and the food diary',
    description: 'How the body log, the phase and the food diary work together in the app.',
    tags: ['nutrition', 'phase', 'cut', 'bulk', 'weight', 'measurements', 'diary', 'macros'],
    body: `metri ties three things together: what you **eat**, how your **body** responds,
and the **phase** that says what should be happening. The diary and the phase
live on the Nutrition tab; the body log lives on Metrics.

## The body log (Metrics tab)

- **Weigh in** as often as you like — daily is best. metri judges the **weekly
  average**, never a single reading, and tells you when a jump is just water.
- **Check-in** once a week: scale and tape in one sitting. Pick a past day in the
  check-in screen to correct or delete it.
- Weight is always shown with your **key tape site** — waist for men, hips for
  women — because the two together say what neither says alone.

| Weigh-ins in a week | What metri does                          |
| ------------------- | ---------------------------------------- |
| 3 or more           | Averages and judges the week             |
| 1–2                 | Shows the number, does not judge it      |
| 0                   | Leaves the week pending                  |

Turn on optional tape sites under **Choose which sites to measure**. Adding the
neck lets metri estimate body fat from the tape; it offers the number and you
decide whether to save it.

## The phase (Nutrition tab)

Pick **cut, maintain, recomp or bulk**. If your body fat % is saved, metri
suggests one and says why — you can always overrule it. From your maintenance
calories and the pace you choose it sets calories and macros, and builds a
**week-by-week target weight**.

- Protein and fat stay fixed. When calories need to change, **carbs** change.
- A calorie adjustment is only proposed after **two weeks in a row** off plan,
  and it is small on purpose. Then it waits two weeks again.
- If a pace would take you under a safe intake, calories are held at a floor and
  metri says so: reach the pace with steps and cardio, not with less food.

## The food diary (Nutrition tab)

Log by meal. Search the built-in foods (Spanish and English), reuse **Recent**,
create your **own food** from a package label, or use **Quick add** to type the
calories of a meal you cannot weigh.

- Weigh food **raw** and log it raw, unless the name says cooked.
- The number that matters is the **7-day average**, counted over the days you
  logged. One day over or under changes nothing — there is no red in the diary.
- **Bring a history in** from the end of the tab: a CSV or JSON file from a spreadsheet,
  another app or an AI. metri shows what it read (the new entries, their days, the rows it
  cannot read) before writing anything, and skips what is already logged. The diary goes
  out as CSV or JSON from the same place.
- Everything works offline. Built-in nutrient values come from USDA FoodData
  Central.

## Related

- [Measuring progress](/docs/measuring-progress)
- [Weight tracking](/docs/weight-tracking)
- [Reading your numbers](/docs/reading-your-numbers)
- [Cut, bulk or maintain?](/docs/choosing-your-phase)
- [How to track macros](/docs/macros)`,
  },
  {
    id: 'records-and-suggestions',
    category: 'training',
    order: 101,
    title: 'Records, progress and suggested loads',
    description:
      'What counts as a record, how progress is read over weeks, and where a suggested load comes from.',
    tags: ['records', 'pr', 'e1rm', 'progress', 'suggestion', 'rir', 'baseline'],
    body: `A record is something new on the bar, progress is a trend over weeks, and the
load suggested on each set is an estimate you can take or leave. All three read
one number: an estimated max that counts the reps you had left.

## What counts as a record

A set is a record when no earlier set of the exercise matched it on both weight
and reps. There are three kinds, and the star always says which:

| Record                | When                                          | Example                                 |
| --------------------- | --------------------------------------------- | --------------------------------------- |
| Heaviest ever         | more weight than any earlier set              | 102.5 × 1 after a best of 100 × 5       |
| Most reps at a weight | more reps than ever at that weight or heavier | 40 × 13 after 40 × 12                   |
| Best estimated max    | also the strongest set ever, by estimate      | 97.5 × 8 after 100 × 5, both to failure |

"More reps" counts what you could have done, not only what you did: 80 × 9 to
failure after 80 × 8 with 3 in reserve is no record — that 80 × 8 had 11 in it.
A weight you have never lifted before, lighter than your best, records only as a
best estimated max: it has to be the strongest set you have logged.

Nothing else is a record. Not a tie. Not a better rating of the same set:
100 × 8 to failure one week and 100 × 8 at RIR 2 the next is the same bar, rated
differently. Not volume either — more sets or more total kilos reward doing more,
not lifting more. Body-weight exercises record reps and the added load on a
weighted one; band exercises record reps and the band's rated weight. Neither ever
claims an estimated max.

Each exercise gets one record per session, its strongest reason first: best
estimated max, then heaviest ever, then most reps. The same star and the same
words show on the summary, the share card and the exercise page.

## The first two sessions are a baseline

The first sessions of a new exercise are mostly learning: the groove, the setup,
the weight that fits. Numbers jump for reasons that are not strength yet. So an
exercise's first two sessions set its baseline, and records start from the third.

## The estimated max

e1RM = weight × (1 + (reps + RIR) / 30)

A single to failure is the weight itself, and a set to failure has 0 in reserve.
A set logged without an effort is read as if to failure — the fewest reps it
allows — so it can only read low. "5+" is only a lower bound and is left out.

| Set                       | Reps to failure | Estimated max |
| ------------------------- | --------------- | ------------- |
| 100 × 5 to failure        | 5               | 116.7 kg      |
| 100 × 5 at RIR 2          | 7               | 123.3 kg      |
| 120 × 1 to failure        | 1               | 120 kg        |
| 60 × 10, no effort logged | 10              | 80 kg         |

100 × 5 with 2 in reserve reads like a 7-rep max, which is why an exercise's e1RM
rises when you log your reserve: the set was stronger than its reps. It is also
why a rating alone never makes a record — it moves the estimate, but the bar held
the same weight for the same reps. A best estimated max only counts sets of up
to 12 reps to failure with at most 3 in reserve; past that the formula and the
rating drift too far to claim a max. Progress and suggestions take up to 20 reps
to failure and 4 in reserve, because they only compare similar sets.

> **Tip:** Log the effort of every set you can. A set without one is read as if to failure, so it can only pull your numbers down.

## Progress, not the day

A max moves about 3% from one session to the next on sleep, food and stress
alone, and more in beginners. Anything under 3% is normal variation: metri never
calls it progress, or a step back.

Progress compares the session's best estimate with the **median** of the
exercise's comparable sessions of the 8 weeks before it:

| Rule                    | Value                                |
| ----------------------- | ------------------------------------ |
| Window                  | the 8 weeks before the session       |
| Sessions needed         | at least 3, the oldest 3+ weeks back |
| Similar reps to failure | within 3                             |
| Similar reserve         | within 2, rated sets with rated sets |
| Progress                | 3% or more above the median          |

The median of a few sessions across a few weeks is where you were a month or so
ago; one session against the next mostly measures the day, and the 3-week floor
keeps a new exercise's learning weeks from passing for strength. Comparing only
similar sets keeps a test week to failure from "progressing" against weeks at
RIR 3 — ratings tend to under-call the reserve — and leaves a deload out on its
own. The summary's top exercise reads progress this way; Metrics' most improved
compares the first two and the last two sessions of 90 days at similar reps,
with the same 3% floor.

## How the suggested load is worked out

The set you are on shows one line, such as "≈ 62.5 kg × 8 @ RIR 2 · from set 1
today". **Use** fills the weight and the reps — never the effort. The line itself
never fills the set, whether "Fill in the next set" is on or off: it is a hint.

- **Set 1** reads your 3 most recent sessions of the exercise at similar reps
  from the last 16 weeks, the newest counting most. Each is first brought back to
  fresh: the sets before it, the rest between them and the work already done on
  the same muscles that day. Today's earlier work on those muscles is then taken
  off again.
- **Set 2 onwards** reads the set you just logged. On target with the same
  prescription, the weight stays: straight sets keep one weight while they keep
  landing. Easier than asked, it climbs; harder, it drops.
- **A "Same weight" cue** (a false pyramid) keeps set 1's weight.
- **Rounded down** to what your gym holds — your bar plus 1.25 kg (2.5 lb) a
  side, your dumbbell rack, your machine's pins — with 1% of slack: 42.4 becomes
  42.5, not 40.
- **When the next step is too big** (more than 5% under the target), it offers
  more reps at the lighter weight instead of a load you cannot hit.

| Situation                                            | The line                                          |
| ---------------------------------------------------- | ------------------------------------------------- |
| 4×6 at RIR 2–3, after last week's 90 × 6 with 4 left | ≈ 92.5 kg × 6 @ RIR 2-3                           |
| The same, but last week's set left 3                 | ≈ 90 kg × 6 @ RIR 2-3                             |
| A back-off at RIR 3–4 after 100 × 6 to failure       | ≈ 87.5 kg × 6 @ RIR 3-4 · from set 1 today        |
| Never trained, 8 reps at RIR 2                       | start with a weight you could lift about 11 times |
| Last trained more than 16 weeks ago                  | last time's set, and "Start lighter"              |

With no history it tells you how many times you should be able to lift your
first weight, and the next set adapts. Body-weight and band exercises get reps
instead of a load, and a percentage week works from your estimated max. "Rough estimate"
marks a number that had to stretch: history far from today's reps, or more than
4 weeks old.

## The week objective

When this week's prescription for an exercise differs from last week's, one line
sits under "Last training": "This week RIR 2-3 (last week RIR 3-4): add a little
weight". The first week of a phase compares with the end of the one before
("end of Phase 1: …").

It compares the plan only, never what you did: no arrows, no colour, no score.
The direction — keep the weight, add a little weight, add weight, take a little
off, take weight off — shows only when the suggestion for set 1 moves the same
way. When last week's sets already left the reserve this week asks for, the plan
says "heavier" while your numbers say "the same", and the line keeps to the
change alone.

## What it cannot know

- **Today's form.** Sleep, food and stress move a max by about 3%. Set 1 cannot
  see that — which is why set 2 listens to set 1, and every number says "≈".
- **The rating's error.** Reps in reserve are your own call: about a rep off
  near failure, more further out, and most lifters under-call them by about one.
  Estimates from rated sets read a little low.
- **The formula is an average.** A machine, a leg press, a high-rep set or a
  person can sit a few percent off it. Similar reps cancel most of that; a
  number carried across rep ranges is shaded and called rough.
- **Rep-range skill.** Training at 4 reps makes you better at 4-rep sets: a
  number carried from 8-rep sets to 4 underestimates it, and the reverse.
- **What is not logged.** Tempo, pauses, range of motion, grip, another bar,
  machine or gym, supersets, pain. A pause or a technique change can read as
  weaker — a lower number is not always a step back.
- **Body mass and bands.** Body-weight exercises have no estimate: your weight is
  not in the number. Band exercises have none either: a band's pull changes along
  the rep, so its rated weight is no load to estimate from.
- **The first weeks.** Early records come fast: real, but partly learning. The
  baseline and the 3-week floor keep them from meaning more than that.
- **Fatigue and order.** One curve for rest and reserve, one allowance per
  earlier set on the same muscle groups: a model, not a measurement.
- **Other exercises.** Loads never cross variants: a new variant starts from
  "No history yet".
- **Records move.** They are read from your history, never stored: delete or
  correct a session and every later star is read again.

Related: [intensity & RIR](/docs/training-intensity),
[when to test a max](/docs/when-to-test-rm),
[progressive overload](/docs/progressive-overload).`,
  },
  {
    id: 'training-at-home',
    category: 'training',
    order: 102,
    title: "Training at home: what it can and can't do",
    description:
      'What dumbbells, a bench, a bar and bands can build at home, what they cannot, and when a gym is next.',
    tags: ['home', 'dumbbells', 'bands', 'bodyweight', 'equipment', 'gym'],
    body: `Dumbbells, a bench, a pull-up bar and a few bands can build real muscle. They
cannot build a maximal barbell squat, bench press or deadlift, and the legs
outgrow them first. Knowing which is which keeps you training at home for the
right reasons, and tells you when a gym is the next step.

## What home training does well

- **Muscle.** Across a wide range of loads, muscle grows about as well with
  light weights as with heavy ones, as long as each set ends close to failure.
  That is the catch at home: a light set stopped early builds little, so most
  sets here end at or near failure.
- **Push-ups.** Taken hard, push-ups grew the chest and triceps like a bench
  press at the same effort.
- **Bands, for some jobs.** Bands raise strength about as much as weights,
  mostly in people new to training; there is little data on muscle size. They
  suit rows, pulldowns, face pulls and pull-aparts.
- **One leg at a time.** A Bulgarian split squat with half the weight of a back
  squat asks about as much of the front leg, and training it raised squat
  strength as much as squatting did.

## What it can't do

| Limit | Why | What the programs do |
| --- | --- | --- |
| A maximal barbell lift | Strength is specific: a 1RM grows most with heavy loads (80 % and up) and with practising that lift; dumbbell pressing mostly builds dumbbell pressing | Week 4 tests reps at a fixed weight, not a 1RM |
| Heavy legs and back | Dumbbells have a top weight, and legs pass it within months | Split squats, single-leg RDLs, pauses, more range |
| Load at the stretch | A band is slackest where the muscle is longest, and its pull can't be weighed | Bands only for upper-back and shoulder work |
| Small jumps | Adjustable dumbbells often jump 2–2.5 kg a hand, about 10 % at 24 kg | Rep ranges: add reps before weight |
| Safeties | Failing a heavy press needs a spotter or safeties | Dumbbells only: you can always set them down |

In a six-week trial, training with minimal equipment built as much muscle as a
gym did, but less deadlift and bench strength.

## The kit

| Item | What for | Approx. cost (USD) |
| --- | --- | --- |
| Adjustable dumbbells, a pair | Presses, rows, split squats, RDLs | 150–450 to ~24 kg a hand; 400–800 to ~40 kg |
| Adjustable bench, flat to incline | Presses, rows, split squats | 80–250 |
| Doorway pull-up bar | Chin-ups, pull-ups, knee raises | 20–50 |
| Loop bands, light to heavy, and tube bands with a door anchor | Face pulls, rows, pull-aparts, assisted pull-ups | 30–80 |
| Kettlebell (optional) | Swings, goblet squats | 30–90 |

Prices vary a lot by country and brand; the whole kit costs about one to two
years of a budget gym. Buy dumbbells heavier than you need today: the legs
will ask for them first.

> **Near you:** [Sporting goods stores](/nearby/sporting-goods). Opens Google Maps; metri doesn't see or store your location, and the results are Google's, not our picks.

## Making light weights hard

One lever at a time, in this order, with the same setup every session so the
log stays comparable:

1. **Reps.** Climb the rep range; at the top on every set, take the next
   dumbbell and start again at the bottom.
2. **No heavier dumbbell?** Keep adding reps, up to about 20 for the upper
   body and 25 for legs, raises and bands, at the same effort.
3. **Slower lowering.** 3–4 s down: reps lasting up to about 8 s still build
   muscle.
4. **Pauses.** 1 s, then 2 s at the bottom; the programs prescribe them in
   phases 1 and 2.
5. **One side, or more range.** Goblet squat, then split squat, Bulgarian
   split squat, front foot raised; RDL, then single-leg RDL; push-up, then
   deficit, then feet raised.
6. **Added load.** A loaded backpack on push-ups and chin-ups; log its weight.

> **Tip:** Describe your dumbbells once in the weight sheet (where they start, how they step, any odd ones) so the ± buttons walk your own set.

When a lift has used every lever (the hardest version, the top of the range,
still at the effort asked for), that muscle has outgrown your kit.

## Testing at home

A barbell 1RM needs a barbell and safeties. At home, week 4 of every phase is a
**rep test**: on the top set, take the weight of your week-3 sets and do every
clean rep you can, then log it. Progress is more reps at the same weight, so
compare those, not estimated maxes, which drift past about ten reps. See
[when to test a max](/docs/when-to-test-rm).

## When to move to a gym

- Your legs pass the top of the range with your heaviest dumbbells on the
  hardest variation: more than about 20 reps a leg on the Bulgarian split
  squat at the effort asked for.
- You want a bigger squat, bench press or deadlift, or to compete. That takes a
  barbell, heavy loads and practice of those lifts.
- Several lifts have stalled for 3–4 weeks after using every lever above.
- You'd train harder with machines that make heavy leg work to failure safe,
  or with a spotter.

The muscle you built at home comes with you: start Metri Progression (or Metri
Foundations if the barbell is new to you) and expect a few weeks of learning
the barbell lifts.

> **Near you:** [Find a gym](/nearby/gym). Opens Google Maps; metri doesn't see or store your location, and the results are Google's, not our picks.

## Sources

- Lopez P et al. 2021. Resistance training load effects on muscle hypertrophy and strength gain. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000002585](https://doi.org/10.1249/MSS.0000000000002585)
- Schoenfeld BJ et al. 2017. Strength and hypertrophy adaptations between low- vs. high-load resistance training. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000002200](https://doi.org/10.1519/JSC.0000000000002200)
- Lasevicius T et al. 2022. Muscle failure promotes greater muscle hypertrophy in low-load but not in high-load resistance training. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000003454](https://doi.org/10.1519/JSC.0000000000003454)
- Currier BS et al. 2026. ACSM position stand: resistance training prescription for muscle function, hypertrophy, and physical performance in healthy adults. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897)
- Kikuchi N, Nakazato K 2017. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. *J Exerc Sci Fit*. [doi:10.1016/j.jesf.2017.06.003](https://doi.org/10.1016/j.jesf.2017.06.003)
- Calatayud J et al. 2015. Bench press and push-up at comparable levels of muscle activity results in similar strength gains. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000000589](https://doi.org/10.1519/JSC.0000000000000589)
- Ebben WP et al. 2011. Kinetic analysis of several variations of push-ups. *J Strength Cond Res*. [doi:10.1519/JSC.0b013e31820c8587](https://doi.org/10.1519/JSC.0b013e31820c8587)
- Lopes JSS et al. 2019. Effects of training with elastic resistance versus conventional resistance on muscular strength. *SAGE Open Med*. [doi:10.1177/2050312119831116](https://doi.org/10.1177/2050312119831116)
- Iversen VM et al. 2017. Multiple-joint exercises using elastic resistance bands vs. conventional resistance-training equipment. *Eur J Sport Sci*. [doi:10.1080/17461391.2017.1337229](https://doi.org/10.1080/17461391.2017.1337229)
- DeForest BA et al. 2014. Muscle activity in single- vs. double-leg squats. *Int J Exerc Sci*. [doi:10.70252/MXVZ7653](https://doi.org/10.70252/MXVZ7653)
- Speirs DE et al. 2016. Unilateral vs. bilateral squat training for strength, sprints, and agility in academy rugby players. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000001096](https://doi.org/10.1519/JSC.0000000000001096)
- Saeterbakken AH et al. 2016. Resistance-training exercises with different stability requirements: time course of task specificity. *Eur J Appl Physiol*. [doi:10.1007/s00421-016-3470-3](https://doi.org/10.1007/s00421-016-3470-3)
- Mattocks KT et al. 2017. Practicing the test produces strength equivalent to higher volume training. *Med Sci Sports Exerc*. [doi:10.1249/MSS.0000000000001300](https://doi.org/10.1249/MSS.0000000000001300)
- Cintineo HP et al. 2024. Effects of minimal-equipment resistance training and blood flow restriction on military-relevant performance outcomes. *J Strength Cond Res*. [doi:10.1519/JSC.0000000000004596](https://doi.org/10.1519/JSC.0000000000004596)
- Schoenfeld BJ et al. 2015. Effect of repetition duration during resistance training on muscle hypertrophy. *Sports Med*. [doi:10.1007/s40279-015-0304-0](https://doi.org/10.1007/s40279-015-0304-0)
- Reynolds JM et al. 2006. Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry. *J Strength Cond Res*. [doi:10.1519/R-15304.1](https://doi.org/10.1519/R-15304.1)

Related: [progressive overload](/docs/progressive-overload),
[intensity & RIR](/docs/training-intensity),
[volume, frequency & rest](/docs/volume-frequency),
[how a program works](/docs/how-a-program-works).`,
  },
];

/**
 * Terms the app's guides and screens use that metri.info's glossary does not
 * define (a term both define takes the web's words). `glossaryDoc` sorts them
 * in among the web's.
 */
export const appGlossaryTerms: GlossaryTerm[] = [
  {
    term: 'Bulk',
    meaning: 'Phase in a caloric surplus to gain weight, ideally 0.5–1% of bodyweight per month',
  },
  {
    term: 'Concentric',
    meaning: 'The lifting phase, where the muscle shortens; move it fast',
  },
  {
    term: 'Cut',
    meaning: 'Phase in a caloric deficit to lose fat, typically 300–500 g per week',
  },
  {
    term: 'Deload',
    meaning: 'A planned lighter week to shed fatigue and reveal progress',
  },
  {
    term: 'Density',
    meaning: 'Work done per unit of time; shorter rests raise it',
  },
  {
    term: 'Descending sets',
    meaning: 'Same weight on every set, reps fall with fatigue (e.g. 8-6-4)',
  },
  {
    term: 'Diet break',
    meaning: '1–2 weeks at maintenance inside a long cut; an adherence tool, not a metabolic reset',
  },
  {
    term: 'Dirty bulk',
    meaning: 'Surplus from processed food: more fat, worse insulin sensitivity, not more muscle',
  },
  {
    term: 'Eccentric',
    meaning: 'The lowering phase (~3 s)',
  },
  {
    term: 'High-biological-value protein',
    meaning:
      'Protein with a complete amino-acid profile the body uses easily: eggs, dairy, meat, fish',
  },
  {
    term: 'Mechanical tension',
    meaning: 'The main driver of muscle growth',
  },
  {
    term: 'NEAT',
    meaning: 'Non-exercise activity: steps, stairs, chores. First lever when a cut stalls',
  },
  {
    term: 'Per hand',
    meaning:
      'The weight of **one** dumbbell (the sheet\'s "weight per dumbbell"): what you log on a dumbbell exercise. With one in each hand, the weight moved (weight × reps) counts it twice',
  },
  {
    term: 'Ramp-up sets',
    meaning: "Light warm-up sets that don't count (~RIR 10), climbing toward the working weight",
  },
  {
    term: 'Recomposition',
    meaning: 'Losing fat and gaining muscle at the same bodyweight, usually at maintenance',
  },
  {
    term: 'Rep test',
    meaning:
      'A top set of every clean rep at a weight you can repeat; next block, more reps at that weight is progress. The week-4 test of the Metri Home programs',
  },
  {
    term: 'RIR ramp',
    meaning: 'Reducing RIR week by week across a block until the last week reaches failure',
  },
  {
    term: 'Straight sets',
    meaning: 'Same reps on every set (e.g. 3×8); trim the weight ~5% per set to keep them',
  },
  {
    term: 'Technical failure',
    meaning: 'The point where the next rep would break form; the stop signal for working sets',
  },
];
