import type { DocSection } from '../../types';

export const app: DocSection[] = [
  {
    id: 'app-guide',
    category: 'app',
    title: 'Using the app: modules & tips',
    tags: ['app', 'guide', 'home', 'train', 'progress', 'settings', 'widget'],
    body: `The app has four tabs at the bottom. At the top of each sit a book that opens
**Guides & tools** and a menu behind the gear. This guide walks through each tab, in the
order you will meet them, and ends with the small habits that make daily use faster.

## Home

Home is your day at a glance, in the order you use it. **Food today** puts the calories
you have eaten against your phase's target, with one button per meal that opens the food
search for it. **Next training** shows the split up next with **Start**, or **Continue**
while a session is open. The **calendar** is the week strip; tap **Month** to open the
whole month, and any day opens its details. Then come your **progress photos**.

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

After a set the **rest timer** starts. You can add **+30 s**, **+1 min** or **+2 min**,
or skip it. On Android it also posts a lock-screen notification with a **live countdown**
and **Skip**, **+30 s** and **+1 min** buttons, so you can leave the phone on the bench.
Tapping the notification brings you back to the next set. When the rest ends, the
notification changes to "Rest over".

## Progress

The **consistency calendar** shows one dot per day: **lime** means trained, **red** means a
planned day you missed, **gray** means rest. Only planned days can break a streak; unplanned
days are neutral. Tap any day to open the **day detail sheet** with every set you logged and
a **share** button on each session that makes the same card, to post or save. You can also
mark a past day by hand from that sheet.

Progress also tracks **body weight** (with your BMR and TDEE from the calculators) and
**progress photos**, which you can compare side by side. Photos stay on the device.

## Guides & tools

Tap the **book** at the top of any tab. Guides & tools opens on the **quick answers**, then
holds every **calculator** and every **guide**, grouped by topic, and the exercise library.
Search by name or by tag. Calculators can save their result to your profile, so Home and
Progress pick it up.

## Profile & settings

Tap the gear at the top of a tab and open **Settings**. Here you set:

- **Units**: kg or lb.
- **Clock**: 12-hour or 24-hour.
- **Date format**: system, day/month/year, month/day/year, year-month-day, short month, or full.
- **Number format**: system, 1,234.5, 1.234,5 or 1 234,5.
- **Language**: English or Spanish.
- **Account**: create one, sign out, or see where the password is managed.

The same menu holds:

- **Notifications**: a weigh-in reminder on the days and at the time you pick, and one tip
  a day, each with its own switch. Your planned training days can also go into the phone's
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
    category: 'app',
    title: 'What the icons and links mean',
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
| **Ring around the avatar** | Cloud sync status. Only appears with Premium sync. |

The ring colours: **green** means everything is backed up, **blue** means syncing right
now, **gray** means offline with changes queued, **red** means the last sync failed. Tap
the avatar to see details and recent activity.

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
| **Chevron at the edge of a list** | There is more; scroll to see it. |
| **Toast at the bottom** | Confirmation of a save, delete, start or abandon. It goes away on its own. |

## Motion

Nothing bounces. Dialogs fade, sheets rise briefly, press feedback is instant. If something
animates for longer than a blink, it is telling you to wait (for example, while a workout
is being saved).

Related: [Using the app: modules & tips](/docs/app-guide), [FAQ](/docs/app-faq).`,
  },
  {
    id: 'app-faq',
    category: 'app',
    title: 'FAQ',
    tags: ['app', 'faq', 'plans', 'premium', 'offline', 'data', 'feedback'],
    body: `Short answers to the questions that come up most. For a tour of each screen, read
[Using the app: modules & tips](/docs/app-guide).

## Web and app

**What is the difference between metri.info and the app?**
The web has every calculator and guide, free and without signing up, plus your optional
account (email, password, plan). The app is for daily training: logging sets, the rest
timer, the consistency calendar, progress photos and reminders. One account works on both.

**Does the app work offline?**
Yes, fully. The database lives on your phone and every screen reads from it. Sync, when
you have it, runs in the background whenever there is a connection.

## Plans

**What does Free include?**
Everything: programs, logging, calculators, guides, calendar, photos, reminders, export and
import. No account is needed. A free account adds account security and restores your
profile if you reinstall.

**What does Premium add?**
Automatic cloud sync and backup, so your training is safe and identical across devices.
It needs a free account first. During the beta, access is granted on request.

**I started without an account. Can I create one later?**
Yes. Signing in adopts the local profile you already have; nothing is copied or duplicated.

## Your data

**Where does my data live and what leaves the device?**
Everything is stored on the phone. Without Premium nothing leaves it. With Premium, your
training data (programs, workouts, sets, adherence, body metrics) syncs to your account.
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
It is the sync indicator and only appears with Premium. Green is backed up, blue is
syncing, gray is offline with changes queued, red means the last sync failed. Tap the
avatar for details. Sync failures are otherwise silent by design.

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
    category: 'app',
    title: 'Body log, phases and the food diary',
    tags: ['nutrition', 'phase', 'cut', 'bulk', 'weight', 'measurements', 'diary', 'macros'],
    body: `metri ties three things together: what you **eat**, how your **body** responds,
and the **phase** that says what should be happening. The diary and the phase
live on the Nutrition tab; the body log lives on Progress, next to your photos.

## The body log (Progress tab)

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
];
