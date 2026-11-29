import { describe, expect, it } from 'vitest';

import type { SessionFormat, ShareCardModel, ShareLook } from '@/components/ui';
import type { TFunction } from '@/i18n';
import type { NumberStyle } from '@/lib/number-format';
import type { Units } from '@/lib/storage';

import type { ExerciseRecord } from '../training/records';
import type { SessionTop } from '../training/session-report';
import type { SessionSummary } from '../training/session.repo';
import { recordReason, setText } from '../training/summary-copy';
import { sessionShareModel, shareLooks } from './models';

// The card copy is the key plus its params: what the model asked for is what is asserted.
const t = ((key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key) as unknown as TFunction;

const weightRecord = (weightKg: number, reps: number): ExerciseRecord => ({
  kind: 'weight',
  weightKg,
  reps,
  e1rmKg: null,
});

const exercise = (
  id: string,
  name: string,
  topKg: number,
  topReps: number,
  record: ExerciseRecord | null = null,
) => ({
  exerciseId: id,
  name,
  topKg,
  topReps,
  isPr: record != null,
  record,
  baseline: false,
  loadless: topKg === 0,
});

const top = (over: Partial<SessionTop> = {}): SessionTop => ({
  exerciseId: 'squat',
  name: 'Back Squat',
  reason: 'progress',
  topKg: 120,
  topReps: 5,
  gain: 0.042,
  record: null,
  volumeKg: 1800,
  ...over,
});

const summary = (over: Partial<SessionSummary> = {}): SessionSummary => ({
  volumeKg: 5400,
  setCount: 18,
  durationSeconds: 3660,
  missedSets: 0,
  prs: [],
  exercises: [exercise('squat', 'Back Squat', 120, 5)],
  plannedSets: 18,
  top: top(),
  ...over,
});

/** The card of one look, narrowed to it (the builder returns the union). */
const card = <L extends ShareLook>(
  look: L,
  over: {
    summary?: SessionSummary;
    format?: SessionFormat;
    programLine?: string | null;
    unit?: Units;
    style?: NumberStyle;
  } = {},
) => {
  const model = sessionShareModel({
    summary: over.summary ?? summary(),
    splitName: 'Side A',
    programLine: over.programLine === undefined ? 'Week 3' : over.programLine,
    unit: over.unit ?? 'kg',
    look,
    format: over.format ?? 'story',
    t,
    style: over.style ?? 'comma-point',
  });
  expect(model.look).toBe(look);
  return model as Extract<ShareCardModel, { look: L }>;
};

describe('shareLooks', () => {
  it('offers the records style only when the session set one', () => {
    expect(shareLooks(summary())).toEqual(['summary', 'sticker']);
    expect(
      shareLooks(
        summary({ exercises: [exercise('bench', 'Bench Press', 100, 6, weightRecord(100, 6))] }),
      ),
    ).toEqual(['summary', 'records', 'sticker']);
  });
});

describe('sessionShareModel · summary', () => {
  it('heads the card with the split, its week and the footer', () => {
    const model = card('summary');
    expect(model).toMatchObject({
      eyebrow: 'share.workoutDone',
      title: 'Side A',
      subtitle: 'Week 3',
      footer: 'share.footer',
    });
    expect(card('summary', { programLine: null }).subtitle).toBeUndefined();
  });

  it('leads with the top exercise: its top set, its name and why it is the top one', () => {
    expect(card('summary').hero).toEqual({
      kind: 'lift',
      label: 'share.top',
      name: 'Back Squat',
      value: '120 kg × 5',
      note: 'training.topProgress:{"pct":"+4.2 %"}',
    });
  });

  it('carries the four stats beside a lift: duration, volume, sets and records', () => {
    const model = card('summary', {
      summary: summary({
        exercises: [
          exercise('bench', 'Bench Press', 100, 6, weightRecord(100, 6)),
          exercise('row', 'Row', 80, 8, weightRecord(80, 8)),
          exercise('curl', 'Curl', 40, 12),
        ],
      }),
    });
    expect(model.highlight).toBeUndefined();
    expect(model.metrics).toEqual([
      { label: 'share.duration', value: '1h 01m' },
      { label: 'share.volume', value: '5,400 kg' },
      { label: 'share.sets', value: '18' },
      { label: 'share.prs', value: '2' },
    ]);
  });

  it('a top set with no weight on it leads with the volume, the top exercise under it', () => {
    const pullUp = top({ name: 'Pull-up', reason: 'record', topKg: 0, topReps: 12, gain: null });
    const model = card('summary', {
      summary: summary({ exercises: [exercise('pull-up', 'Pull-up', 0, 12)], top: pullUp }),
    });
    expect(model.hero).toEqual({ kind: 'volume', label: 'share.volume', value: '5,400 kg' });
    expect(model.highlight).toMatchObject({
      label: 'share.top',
      title: 'Pull-up',
      detail: '0 kg × 12',
    });
    // The volume is the hero: the tiles do not say it twice.
    expect(model.metrics.map((m) => m.label)).toEqual([
      'share.duration',
      'share.sets',
      'share.prs',
    ]);
  });

  it("writes its numbers in the lifter's style, as the app does", () => {
    const model = card('summary', {
      summary: summary({ top: top({ topKg: 62.5, topReps: 8 }) }),
      style: 'point-comma',
    });
    expect(model.hero.value).toBe('62,5 kg × 8');
    expect(model.metrics[1]).toEqual({ label: 'share.volume', value: '5.400 kg' });
  });
});

// The card and the summary screen write a set through ONE helper: the card
// used to print "60×8 kg" beside the screen's "60 kg × 8".
describe('the set text the card shares with the summary screen', () => {
  it.each([
    [102.5, 5, 'kg', 'comma-point'],
    [62.5, 8, 'kg', 'point-comma'],
    [500, 1, 'lb', 'comma-point'],
  ] as const)('%s kg × %s in %s, %s', (weightKg, reps, unit, style) => {
    const record = weightRecord(weightKg, reps);
    const session = summary({
      exercises: [exercise('bench', 'Bench Press', weightKg, reps, record)],
      top: top({ topKg: weightKg, topReps: reps, reason: 'record', record, gain: null }),
    });
    const expected = setText({ weightKg, reps }, unit, style);
    expect(card('summary', { summary: session, unit, style }).hero.value).toBe(expected);
    expect(card('records', { summary: session, unit, style }).records[0]?.set).toBe(expected);
  });
});

describe('sessionShareModel · records', () => {
  it('lists each record: the exercise, its record set and why it is one, in words', () => {
    const reps: ExerciseRecord = { kind: 'reps', weightKg: 40, reps: 13, e1rmKg: null };
    const model = card('records', {
      summary: summary({
        exercises: [
          exercise('bench', 'Bench Press', 100, 6, weightRecord(100, 6)),
          exercise('squat', 'Back Squat', 120, 5),
          exercise('curl', 'Curl', 40, 13, reps),
        ],
      }),
    });
    expect(model).toMatchObject({ eyebrow: 'share.newRecords', title: 'Side A', more: undefined });
    expect(model.records).toEqual([
      { name: 'Bench Press', set: '100 kg × 6', reason: 'record.weight' },
      {
        name: 'Curl',
        set: '40 kg × 13',
        reason: recordReason(reps, 'kg', t, 'comma-point'),
      },
    ]);
  });

  it('a story holds four records, a square three, and the rest is counted', () => {
    const many = summary({
      exercises: Array.from({ length: 6 }, (_, i) =>
        exercise(`e${i}`, `Exercise ${i}`, 50 + i, 10, weightRecord(50 + i, 10)),
      ),
    });
    const story = card('records', { summary: many, format: 'story' });
    expect(story.records.map((r) => r.name)).toEqual([
      'Exercise 0',
      'Exercise 1',
      'Exercise 2',
      'Exercise 3',
    ]);
    expect(story.more).toBe('share.more:{"n":2}');
    const square = card('records', { summary: many, format: 'square' });
    expect(square.records).toHaveLength(3);
    expect(square.more).toBe('share.more:{"n":3}');
  });
});

describe('sessionShareModel · sticker', () => {
  it('is the four stats and the split alone: no eyebrow, no footer, nothing to frame them', () => {
    expect(card('sticker')).toEqual({
      look: 'sticker',
      title: 'Side A',
      subtitle: 'Week 3',
      metrics: [
        { label: 'share.duration', value: '1h 01m' },
        { label: 'share.volume', value: '5,400 kg' },
        { label: 'share.sets', value: '18' },
        { label: 'share.prs', value: '0' },
      ],
    });
  });

  it('keeps the same card whatever the format', () => {
    expect(card('sticker', { format: 'square' })).toEqual(card('sticker', { format: 'story' }));
  });
});
