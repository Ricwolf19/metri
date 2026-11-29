import type { DocSection } from '../../types';

export const training: DocSection[] = [
  {
    id: 'progressive-overload',
    category: 'training',
    title: 'Progressive overload',
    tags: ['progressive overload', 'hypertrophy', 'strength', 'programming', 'ramp-up', 'logging'],
    body: `Muscle and strength only grow when you ask the body to do more than it is used
to. That is **progressive overload**: a gradual, sustained rise in training demand
over time. Everything else is detail.

## Ways to add load

You do not only progress by adding weight. In rough priority:

1. **Add reps** at the same weight.
2. **Add weight** once you hit the top of your rep range.
3. **Add sets** (more weekly volume).
4. **Improve technique / range of motion.**
5. **Reduce rest** or move closer to failure.

> **Tip:** Pick *one* lever per block. Trying to add weight, reps and sets at once is how you stall and get sore for no reason.

## Find the weight with ramp-up sets

Never walk up to a working weight cold. Ramp-up (warm-up) sets do two jobs: they
warm the joints and they tell you what today's working weight is. Each one stays
far from failure — roughly **10 reps in reserve** — and none of them count as
volume.

| Ramp-up set | Load (of working weight) |
| ----------- | ------------------------ |
| 1           | ~20%                     |
| 2           | ~40%                     |
| 3           | ~60%                     |
| 4           | ~80%                     |
| Working set | 100%                     |

If the 80% set feels heavier than usual, take a little off the working weight
today — the ramp already told you. On a new exercise, the ramp is also how you
discover the right weight in the first place.

## Straight sets vs descending sets

| Scheme          | Example | Weight                               |
| --------------- | ------- | ------------------------------------ |
| Straight sets   | 3×8     | shave ~5% each set to keep hitting 8 |
| Descending sets | 8-6-4   | same weight; fatigue drops the reps  |

With straight sets, holding the weight gets you 8, then 7, then 6. Trimming ~5%
per set keeps every set on target. With descending sets the drop *is* the plan, so
the weight stays put.

## Double progression

A simple, durable scheme for hypertrophy:

- Choose a rep range, e.g. **8–12**.
- Keep the weight until you hit **12 reps on all sets**.
- Then add the smallest increment and drop back toward 8.

## The logging loop

You cannot overload what you do not measure. Log **weight × reps** for every set,
then beat that entry next session: same weight with one more rep, or a little more
weight at the same reps. Overshot the target (14 where 12 were planned)? Nudge the
weight up. Fell short? Nudge it down. Keeping the log at all tends to improve
performance by itself. Use the [1RM calculator](/tools/1rm-calculator) to compare
hard sets across different rep ranges.

## Adjust slowly

The body responds better to small week-to-week changes than to big ones. Change the
plan — exercises, sets, rep ranges — only after a **real plateau of 3–4 weeks**, not
after one bad session.

## When to back off

Progress is not linear. When performance drops for 2–3 sessions in a row despite
decent sleep and food, the problem is usually fatigue, not the plan: take a lighter
**deload** week — see [sleep, deloads & recovery](/docs/sleep) — then resume.
Fatigue masks fitness; a deload reveals it.

Related: [intensity & RIR](/docs/training-intensity),
[volume & frequency](/docs/volume-frequency),
[how a program works](/docs/how-a-program-works).`,
  },
  {
    id: 'training-intensity',
    category: 'training',
    title: 'Intensity, RIR & proximity to failure',
    tags: ['intensity', 'rir', 'failure', 'tension', 'effort'],
    body: `How close a set gets to failure decides whether it counts. Mechanical tension is
the main driver of muscle growth, and tension peaks in the last hard reps of a
set. **RIR (reps in reserve)** is how you measure that closeness.

## What RIR means

RIR is the number of reps you could still do before failing. "RIR 2" means you stop
two reps short of your limit.

Worked example: **4×4 at RIR 2–3** means a weight you could lift **6–7 times**, but
you stop at 4 and leave 2–3 in the tank.

| Prescription | Weight you could do | Reps you do |
| ------------ | ------------------- | ----------- |
| 4×4 RIR 2–3  | 6–7                 | 4           |
| 4×6 RIR 3–4  | 9–10                | 6           |
| 3×8 RIR 1–2  | 9–10                | 8           |
| 4×12         | 12 (to failure)     | 12          |

> **Tip:** No RIR stated means the set goes to technical failure. "4×12" reads as "4×12 to failure".

## Ramping intensity across a block

A common 4-week block trims RIR every week, so intensity rises as you adapt:

| Week | Sets                              |
| ---- | --------------------------------- |
| 1    | 4×6 RIR 3–4                       |
| 2    | 4×6 RIR 2–3                       |
| 3    | 4×6 RIR 1–2                       |
| 4    | 1×6 RIR 0 (failure) + 3×6 RIR 3–4 |

In week 4, after the failure set, drop to a weight you could do **9–10 reps** with
fresh — about 10% under the failure set — so the remaining sets genuinely land at
RIR 3–4. Between sets, shaving ~5% is fine whenever fatigue pushes you closer to
failure than prescribed.

## Technical vs absolute failure

- **Technical failure:** you cannot do another rep *with the same technique* —
  form starts to break. This is where a working set ends.
- **Absolute failure:** the weight will not move at all, form aside. Rarely worth
  the fatigue or the injury risk, especially on compounds.

## Beginners: everything to technical failure

Beginners systematically misjudge RIR — they feel 1–2 reps out when they are 5.
Until your sense of effort calibrates (months, not weeks), take every working set
to technical failure. A set stopped at 15 that could have reached 20 was a warm-up,
not a stimulus.

## 3–5 RIR is wasted work

A set that ends with 3–5 reps left produces little fatigue, but also little
result: the fibers that grow are recruited in the hard final reps. Either push the
set or accept it as a warm-up. The only exception is a planned sub-maximal week in
a ramp like the one above — and even there the block ends at failure.

## Adjusting the weight

Beat the prescribed reps at the prescribed RIR? Raise the weight slightly next
week. Fell short? Lower it a little. That is the whole loop — see
[progressive overload](/docs/progressive-overload).

Related: [volume & frequency](/docs/volume-frequency),
[technique](/docs/lifting-technique), [glossary](/docs/glossary).`,
  },
  {
    id: 'volume-frequency',
    category: 'training',
    title: 'Volume, frequency & rest',
    tags: ['volume', 'frequency', 'sets', 'hypertrophy', 'rest', 'density'],
    body: `Volume is how many hard sets a muscle gets per week; frequency is how many
sessions those sets are spread across; density is how much rest sits between them.
The three interact, and the first is the one that drives growth.

## Volume: 10–20 hard sets per muscle per week

| Weekly sets per muscle | Meaning                                |
| ---------------------- | -------------------------------------- |
| under 10               | Maintenance, or a deload               |
| 10–20                  | The evidence-backed productive range   |
| over 20                | Only if you recover and keep improving |

A "hard set" is one close to failure (see [intensity](/docs/training-intensity)).
Ramp-up sets do not count. The range is not a cliff — 8 or 22 sets still do
something — but recovery, and whether your numbers keep climbing, tells you where
you sit. More is not better; *better* is better: more weight, or more reps at the
same weight.

## Frequency: how to spread it

- Several studies find **2 sessions per muscle per week** best for growth.
- Others find that, at **equal weekly volume**, 1, 2 or 3 sessions perform the same
  (12 chest sets on one day ≈ 4 sets on three days).
- Practical rule: **split when one day is too much**. If the last six of sixteen
  quad sets in one session are junk, move them to a second day.

| Weekly sets | Sessions | Sets per session |
| ----------- | -------- | ---------------- |
| 10          | 1–2      | 5–10             |
| 16          | 2        | 8                |
| 20          | 2–3      | 7–10             |

## Density: rest enough to lift heavy

Short rests reduce the load you can move, and load is what creates tension. Do not
build a program on 30–60 s rests, circuits or supersets.

| Exercise type                           | Rest between sets |
| --------------------------------------- | ----------------- |
| Compounds (squat, press, row, deadlift) | ~3 min            |
| Accessories (curls, extensions, raises) | ~2 min            |
| Abs, calves, back extensions            | ~1.5 min          |

> **Tip:** Let the rest timer in the workout screen run — it counts down and then names the next set, so you rest fully without losing track.

## Training days per week

Cap it at **2 consecutive training days**, then rest one. Three days (Mon / Wed /
Fri) or four (Mon–Tue / Thu–Fri) both fit. Training three days a week is not "a
beginner thing": weekly volume, set intensity and exercise selection matter far
more than how many days you show up.

Related: [progressive overload](/docs/progressive-overload),
[how a program works](/docs/how-a-program-works),
[sleep & deloads](/docs/sleep).`,
  },
  {
    id: 'lifting-technique',
    category: 'training',
    title: 'Technique: ROM, tempo & setup',
    tags: ['technique', 'rom', 'tut', 'tempo', 'form', 'setup'],
    body: `Technique decides whether the load lands on the muscle or on a joint. It also
keeps your log honest: a rep only counts as progress if it was done the same way
as last time.

## Priority order

When something has to give, give in this order — the top matters most:

| Priority | Lever       | Rule                                        |
| -------- | ----------- | ------------------------------------------- |
| 1        | Intensity   | Take working sets close to failure          |
| 2        | Volume      | 10–20 hard sets per muscle per week         |
| 3        | Technique   | Load only what you can lift with clean form |
| 4        | ROM         | Full range, always                          |
| 5        | TUT / tempo | ~3 s eccentric, fast concentric             |

Intensity and volume are the stimulus. Technique, range and tempo are how you
deliver it without injury — and how you keep progress measurable.

## ROM: full range, never traded

More range means more muscle worked. A half squat because the bar got heavy is not
a heavier squat; it is a different exercise with worse numbers. Never trade range
for more weight or more reps.

## Tempo and time under tension

- **Eccentric (lowering): ~3 seconds**, under control.
- **Concentric (lifting): as fast as you can** while staying controlled.
- **TUT per set: 20–40 s** is the productive window for hypertrophy.

With rep ranges above 6, controlling the descent already puts you there — no
metronome needed. TUT is the least important of the five levers; do not chase it.

## Same setup, every session

Stance width, grip, bar position and depth are part of the exercise. If they
change between sessions, your numbers stop being comparable: 100 kg with a wider
stance and a shallower squat is not progress over 95 kg done well. Fix your setup
once and repeat it. Filming a set now and then is the easiest way to catch drift.

> **Tip:** Write the setup in the exercise notes (grip, stance, seat height) so it survives a break or a change of gym.

## Technique and injury

A poor position — shoulders rolled forward on a press, a rounded lower back on a
row — stalls the load and shifts stress onto tissues that adapt more slowly than
muscle. Technique is what lets intensity keep rising for years.

Related: [progressive overload](/docs/progressive-overload),
[intensity & RIR](/docs/training-intensity), [glossary](/docs/glossary).`,
  },
  {
    id: 'how-a-program-works',
    category: 'training',
    title: 'How a program works',
    tags: ['program', 'blocks', 'splits', 'schedule', 'logging', 'exercise order'],
    body: `A program is a plan you repeat for a few weeks while the numbers move. Most
strength-and-size programs share the same shape, and metri is built around it.

## The shape of a program

| Part           | What it is                                 | In metri |
| -------------- | ------------------------------------------ | -------- |
| Block          | ~4 weeks under one prescription            | Phase    |
| Side (A/B/C/D) | One training day                           | Split    |
| Column         | One week of that side                      | Week     |
| Row            | One exercise with sets × reps (and RIR)    | Exercise |

A 3-day program has three splits. Monday runs split A, Wednesday B, Friday C, and
the next week moves every split to its next column. A block ends when you have
done every column of every split; the next block changes the prescription (or a
few exercises), not the whole plan.

## How to run a session

1. Warm up with ramp-up sets — they do not count as working sets.
2. Do **every set of an exercise before moving on** to the next one.
3. **Keep the exercise order.** A movement done first performs better than the same
   movement done third; reorder and your numbers become incomparable.
4. No supersets, tri-sets or circuits: rest fully so the load stays heavy.
5. Log **weight and reps for every set** — including the ones you missed.

> **Tip:** The rest timer starts when you finish a set and names the next one, so you never lose the thread between exercises.

## Scheduling the week

- **Max 2 consecutive training days.** Four days means Mon–Tue + Thu–Fri or
  Tue–Wed + Fri–Sat.
- Time of day does not matter; train when you can be consistent.
- Assign each split a weekday when you start the program. The home screen then
  knows which split is next, and only those days count against your streak.

## The numbers are a guide

The reps on the sheet are a target, not a law. Getting 10 where 8 were written, or
7, changes nothing — what matters is that the set was truly hard. Adjust the weight
next week so you land near the prescription: overshoot → a little more weight;
undershoot → a little less. See [intensity & RIR](/docs/training-intensity).

## Change exercises rarely

The body adapts to a specific movement. Swap an exercise and you spend weeks
re-learning it before it builds anything. Keep a movement until it stops
progressing; change **a few exercises every 4–6 months**, never the whole list.

## In metri

- A **program** holds one or more **phases** (blocks of N weeks, 4 by default).
- Each phase has **splits** (sessions); each split lists exercises with a
  prescription per week (sets, reps or a rep range, RIR, rest).
- **Starting** a program enrolls you in a copy and asks for a schedule: the days you
  train, which the splits take in order. The hour is up to you each day.
- The workout screen walks the exercises in order, logs every set and runs the
  rest timer with the rest you set per exercise.

Related: [progressive overload](/docs/progressive-overload),
[volume, frequency & rest](/docs/volume-frequency),
[technique](/docs/lifting-technique).`,
  },
  {
    id: 'when-to-test-rm',
    category: 'training',
    title: 'When to test a max',
    tags: ['1rm', 'rm', 'max', 'test', 'peak', 'deload', 'block', 'e1rm'],
    body: `Testing a max is a skill and a stressor, not a workout. Done at the right
moment it tells you where you stand and sets the next block's numbers; done at
the wrong one it costs a week of recovery and returns a number fatigue had
already discounted.

## What to test

| Test     | What it gives                     | Who                                                          |
| -------- | --------------------------------- | ------------------------------------------------------------ |
| True 1RM | one maximal single                | lifters with years under the bar, safeties and a spotter     |
| 3–5RM    | a heavy triple or five, converted | everyone else — the [1RM calculator](/tools/1rm-calculator) does the arithmetic |

A rep max in the 3–5 range carries most of the information of a true max at a
fraction of the risk, and its estimate lands within a few percent:

e1RM = weight × (1 + reps / 30)

metri's estimate counts the reps you had left: 100 × 5 with 2 in reserve reads
like a 7-rep max.

## When

- **The last week of a block**, or the first after a deload, once the fatigue
  of the previous weeks is gone. metri marks that week on the routine
  ("RM test week").
- **Before a phase that prescribes percentages**: the number you test is the
  number the coming weeks are built on.
- **Never mid-block or tired**: a test on top of accumulated volume reads
  5–10% low, then drags every percentage down with it.
- **Not after a layoff**: two weeks back first. A test on the first day back
  measures rust, not strength.
- Once per block is plenty. More often and the test becomes the training.

## How

| Set      | Load   | Reps | Rest    |
| -------- | ------ | ---- | ------- |
| 1        | ~40%   | 5    | 2 min   |
| 2        | ~60%   | 3    | 2–3 min |
| 3        | ~75%   | 2    | 3 min   |
| 4        | ~85%   | 1    | 3–5 min |
| 5        | ~92%   | 1    | 3–5 min |
| attempts | +2–5%  | 1    | 3–5 min |

Three attempts at most. Safeties or a spotter on anything over the head or on
the back. The test IS the session for that lift: log it and keep the rest of the
day light.

## What to do with the number

Write it where the next block reads it, then forget it for four weeks — the
prescriptions and the RIR do the work. If the estimate from your heaviest
working set (metri shows it on every exercise as e1RM) is already above the
test, trust the training, not the test day.

## At home

A barbell 1RM needs a barbell, heavy plates and safeties. With dumbbells or your
body weight, test **reps at a weight you can repeat**: in week 4, take the weight
of your week-3 sets and do every clean rep you can on the top set. Next block,
more reps at that weight is your progress — compare reps at the same weight, not
estimated maxes, which drift past about ten reps. See
[training at home](/docs/training-at-home).

Related: [progressive overload](/docs/progressive-overload),
[intensity & RIR](/docs/training-intensity),
[how a program works](/docs/how-a-program-works),
[records & suggested loads](/docs/records-and-suggestions).`,
  },
  {
    id: 'records-and-suggestions',
    category: 'training',
    title: 'Records, progress and suggested loads',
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
    title: "Training at home: what it can and can't do",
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
