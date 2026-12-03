import type { BodyPhase, Sex, TrainingLevel } from '@/db/schema';

/**
 * How fast bodyweight should move. Slow on purpose in both directions: a faster
 * cut costs muscle and training quality, a faster bulk is mostly fat. All bands
 * are data, so tuning the method is an edit here, never to logic.
 *
 * The cut follows ONE method, the one the nutrition guide teaches (owner's call,
 * 2026-12-03: the coach's course is the main source): a pace in grams a week set
 * by bodyweight, moved by body fat only where the method names a pace for it.
 *
 * Rates are SIGNED kg/week: negative loses, positive gains.
 */

type CutBand = { min: number; max: number; pick: number };

/**
 * Cut by bodyweight, kg a week: 300–350 g for a light lifter (60–65 kg), ~400 g
 * for most (past 70 kg), ~500 g past 100 kg. The guide's "How fast to lose".
 */
const CUT_BY_WEIGHT: readonly (CutBand & { underKg: number })[] = [
  { underKg: 70, min: 0.3, max: 0.35, pick: 0.35 },
  { underKg: 100, min: 0.3, max: 0.5, pick: 0.4 },
  { underKg: Infinity, min: 0.4, max: 0.5, pick: 0.5 },
];

/**
 * Cut by body fat, where the guide's tables name a pace (men: 12–15 % cut
 * lightly, 300–400 g; 20 % and up, 400–500 g. Women: ~20 % cut slowly, ~300 g;
 * ~25 %, ~400 g; 30 % and up, up to 500 g). `null` is a band the tables leave to
 * bodyweight (a man at 15–20 %). Checked in order, each band UNDER its bound.
 */
const CUT_BY_FAT: Record<Sex, readonly { underPct: number; band: CutBand | null }[]> = {
  male: [
    { underPct: 16, band: { min: 0.3, max: 0.4, pick: 0.3 } },
    { underPct: 20, band: null },
    { underPct: Infinity, band: { min: 0.4, max: 0.5, pick: 0.45 } },
  ],
  female: [
    { underPct: 23, band: { min: 0.25, max: 0.35, pick: 0.3 } },
    { underPct: 30, band: { min: 0.35, max: 0.45, pick: 0.4 } },
    { underPct: Infinity, band: { min: 0.4, max: 0.5, pick: 0.45 } },
  ],
};

/** Bulk, as % of bodyweight per MONTH — the newer the lifter, the faster muscle comes. */
const BULK_PCT_PER_MONTH: Record<TrainingLevel, { min: number; max: number }> = {
  beginner: { min: 1, max: 1.5 },
  intermediate: { min: 0.5, max: 1 },
  advanced: { min: 0.25, max: 0.5 },
};

const WEEKS_PER_MONTH = 4.345;
/** Past this a "lean bulk" is simply gaining fat, whatever the percentage says. */
const BULK_CEILING_KG_PER_WEEK = 0.35;
/** Hard safety clamp on any rate, as a share of bodyweight per week. */
const MAX_SHARE_PER_WEEK = 0.01;

export type RateSuggestion = { kgPerWeek: number; minKg: number; maxKg: number };

const round2 = (n: number): number => Math.round(n * 100) / 100;
/** The editor steps rates by 0.05 kg, so a band edge must land on that grid —
 * the 1 % limit rounded DOWN, so it never passes what `clampRate` applies. */
const floor05 = (n: number): number => Math.floor(n * 20 + 1e-9) / 20;

/**
 * The healthy weekly pace for a phase, and the range the editor allows. A cut
 * follows bodyweight (`CUT_BY_WEIGHT`), or body fat where the method names a
 * pace for it (`CUT_BY_FAT`). A bulk follows training level.
 */
export const suggestRate = ({
  phase,
  weightKg,
  level = 'intermediate',
  sex = null,
  bodyFatPct = null,
}: {
  phase: BodyPhase;
  weightKg: number;
  level?: TrainingLevel | null;
  sex?: Sex | null;
  bodyFatPct?: number | null;
}): RateSuggestion => {
  if (phase === 'maintain' || phase === 'recomp') return { kgPerWeek: 0, minKg: 0, maxKg: 0 };

  if (phase === 'cut') {
    const knowsFat = sex != null && bodyFatPct != null && bodyFatPct > 0;
    const byFat = knowsFat ? CUT_BY_FAT[sex].find((b) => bodyFatPct < b.underPct)?.band : null;
    const band = byFat ?? CUT_BY_WEIGHT.find((b) => weightKg < b.underKg) ?? CUT_BY_WEIGHT[2];
    // Never past the 1 % a week `clampRate` allows (a light lifter's 0.5 kg can be),
    // nor under 0.1 kg, a pace the scale cannot show.
    const limit = Math.max(0.1, floor05(weightKg * MAX_SHARE_PER_WEEK));
    const maxKg = Math.min(band.max, limit);
    const minKg = Math.min(band.min, maxKg);
    return { kgPerWeek: -Math.min(band.pick, maxKg), minKg, maxKg };
  }

  const pct = BULK_PCT_PER_MONTH[level ?? 'intermediate'];
  const perWeek = (p: number) =>
    Math.min(BULK_CEILING_KG_PER_WEEK, round2(((p / 100) * weightKg) / WEEKS_PER_MONTH));
  const minKg = perWeek(pct.min);
  const maxKg = perWeek(pct.max);
  return { kgPerWeek: round2((minKg + maxKg) / 2), minKg, maxKg };
};

/** Keep a hand-set rate inside what is safe for this bodyweight. */
export const clampRate = (kgPerWeek: number, weightKg: number): number => {
  const limit = round2(weightKg * MAX_SHARE_PER_WEEK);
  return Math.max(-limit, Math.min(limit, kgPerWeek));
};
