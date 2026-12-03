import { describe, expect, it, vi } from 'vitest';

// `@/lib/env` (the web's address on the card) reads `expo-constants`.
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));

const { calcFormat } = await import('./_shared');
const { tdeeConfig } = await import('./configs/energy');
const { onerm } = await import('./configs/strength');
const { valuesIn } = await import('./measures');
const { initialCalcValues } = await import('./prefill');
const { calcShareModel } = await import('./share-model');

type TFunction = import('@/i18n').TFunction;
type CalcConfig = import('./types').CalcConfig;
type CalcUnits = import('./measures').CalcUnits;

// The card copy is the key plus its params: what the model asked for is what is asserted.
const t = ((key: string, params?: Record<string, unknown>) =>
  params ? `${key}:${JSON.stringify(params)}` : key) as unknown as TFunction;

const KG: CalcUnits = { body: 'kg', equipment: 'kg' };
const LB: CalcUnits = { body: 'lb', equipment: 'lb' };

const card = (
  config: CalcConfig,
  units: CalcUnits,
  edits: Record<string, number | string> = {},
  format: 'story' | 'square' = 'story',
) => {
  const values = valuesIn(config, { ...initialCalcValues(config, null, units), ...edits }, units);
  const result = config.compute(values, calcFormat('comma-point'), units);
  if (!result) throw new Error('no result');
  return calcShareModel({
    config,
    title: '1RM Calculator',
    result,
    values,
    units,
    format,
    locale: 'en',
    t,
    style: 'comma-point',
  });
};

describe("a calculator's share card", () => {
  it('leads with the result as the screen writes it, and prints the web page', () => {
    const model = card(onerm, KG, { weight: 100, reps: 5 });
    expect(model.look).toBe('calc');
    expect(model.eyebrow).toBe('calcShare.eyebrow');
    expect(model.title).toBe('1RM Calculator');
    expect(model.hero).toEqual({
      label: 'calc.result.oneRm',
      value: '116.7',
      unit: 'kg',
      note: undefined,
    });
    expect(model.footer).toBe('metrifitness.com/tools/1rm-calculator');
  });

  it("writes the inputs in the lifter's units, a select by its option's name", () => {
    // 225 lb is held as kg and read back in lb, as the field shows it.
    const model = card(onerm, LB, { weight: 225 * 0.45359237, reps: 5 });
    expect(model.inputsLabel).toBe('calcShare.inputs');
    expect(model.inputs).toEqual([
      { label: 'calc.weight', value: '225 lb' },
      { label: 'calc.reps', value: '5' },
      { label: 'calc.formula', value: 'calc.formula.epley' },
    ]);
    expect(model.hero.unit).toBe('lb');
  });

  it('says only what the formula read', () => {
    const mifflin = card(tdeeConfig, KG);
    expect(mifflin.inputs.map((i) => i.label)).not.toContain('calc.bodyFat');
    const katch = card(tdeeConfig, KG, { formula: 'katch' });
    expect(katch.inputs.map((i) => i.label)).toContain('calc.bodyFat');
  });

  it("keeps the result's rows to what each format holds", () => {
    const story = card(onerm, KG, { weight: 100, reps: 5 });
    const square = card(onerm, KG, { weight: 100, reps: 5 }, 'square');
    expect(story.rows.length).toBeLessThanOrEqual(3);
    expect(square.rows.length).toBeLessThanOrEqual(3);
    expect(story.rows[0]).toEqual({ label: '95% · 2', value: '110.9 kg' });
  });
});
