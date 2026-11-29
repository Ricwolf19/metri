import { useRouter } from 'expo-router';
import { useLiveQuery } from '@/db/useLiveQuery';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { TopBar } from '@/components/TopBar';
import {
  Button,
  Card,
  Input,
  Screen,
  ScreenLead,
  SegmentedControl,
  Select,
  TextLink,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useI18n, useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';

import { calcFormat } from '../_shared';
import { CALC_CONTENT } from '../content';
import { energySnapshot } from '../energy-snapshot';
import { storeEnergySnapshot } from '../energy-snapshot.repo';
import { readCalcFacts } from '../facts.repo';
import { calculationHistoryQuery, keptValue, recordCalculation } from '../history.repo';
import { initialCalcValues } from '../prefill';
import { type ActivityLevel, type BmrFormula, type Sex, bodyFatNavy } from '../math';
import { CALCULATORS } from '../registry';
import {
  type CalcChart as ChartSpec,
  type CalcField,
  type CalcId,
  type CalcValues,
  fieldInUse,
} from '../types';
import { CalcChart } from './CalcChart';

/** Reserved height per chart kind (size="lg") — the plate stack, bar rows or
 * gauge can redraw with every input without ever resizing the layout. */
const CHART_HEIGHT: Record<ChartSpec['kind'], number> = {
  scale: 265,
  split: 115,
  bars: 200,
  ring: 185,
  barbell: 135,
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

const STEP_BUTTON =
  'min-h-11 min-w-11 items-center justify-center rounded-field border border-ink-600 bg-ink-800 active:bg-ink-700';

const NumberField = ({
  field,
  value,
  onChange,
  disabled,
}: {
  field: Extract<CalcField, { kind: 'number' }>;
  value: number | string;
  onChange: (v: number | string) => void;
  disabled: boolean;
}) => {
  const t = useT();
  const min = field.min ?? 0;
  const max = field.max ?? 9999;
  const step = field.step ?? 1;
  const current = Number(value) || 0;
  const name = field.unit ? `${t(field.labelKey)} (${field.unit})` : t(field.labelKey);

  // While the input has focus the user edits a local draft — the result only
  // recomputes on commit (blur or steppers), so charts and layout never mutate
  // under their thumbs mid-typing. Commit clamps to the field's real-world
  // bounds, so impossible values can't reach the math.
  const [draft, setDraft] = useState<string | null>(null);
  const parseDraft = (): number => {
    if (draft === null) return current;
    const n = Number(draft.replace(',', '.'));
    return Number.isFinite(n) && draft.trim() !== '' ? n : current;
  };
  const commit = () => {
    onChange(clamp(Math.round(parseDraft() * 100) / 100, min, max));
    setDraft(null);
  };
  const nudge = (dir: 1 | -1) => {
    onChange(clamp(Math.round((parseDraft() + dir * step) * 100) / 100, min, max));
    setDraft(null);
  };

  return (
    <View>
      <Text
        className={[
          'mb-1.5 font-mono-medium text-xs uppercase tracking-wider',
          disabled ? 'text-ink-500' : 'text-ink-300',
        ].join(' ')}
      >
        {t(field.labelKey)}
        {field.unit ? <Text className="text-ink-500"> ({field.unit})</Text> : null}
      </Text>
      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => nudge(-1)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={t('common.decreaseNamed', { label: name })}
          accessibilityState={{ disabled }}
          className={[STEP_BUTTON, disabled ? 'opacity-40' : ''].join(' ')}
        >
          <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className="text-lg text-ink-100">
            −
          </Text>
        </Pressable>
        <View className="flex-1">
          <Input
            value={draft ?? String(value)}
            onChangeText={setDraft}
            onFocus={() => setDraft(String(value))}
            onBlur={commit}
            keyboardType="decimal-pad"
            className="text-center font-mono"
            maxLength={7}
            accessibilityLabel={name}
            disabled={disabled}
          />
        </View>
        <Pressable
          onPress={() => nudge(1)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={t('common.increaseNamed', { label: name })}
          accessibilityState={{ disabled }}
          className={[STEP_BUTTON, disabled ? 'opacity-40' : ''].join(' ')}
        >
          <Text maxFontSizeMultiplier={CONTROL_FONT_SCALE} className="text-lg text-ink-100">
            +
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const FieldControl = ({
  field,
  value,
  onChange,
  disabled,
}: {
  field: CalcField;
  value: number | string;
  onChange: (v: number | string) => void;
  disabled: boolean;
}) => {
  const t = useT();
  if (field.kind === 'number') {
    return <NumberField field={field} value={value} onChange={onChange} disabled={disabled} />;
  }
  const items = field.options.map((o) => ({ value: o.value, label: t(o.labelKey, o.labelVars) }));
  // Few options fit a segmented control; more open a dropdown.
  if (items.length <= 3) {
    return (
      <SegmentedControl
        label={t(field.labelKey)}
        segments={items}
        value={String(value)}
        onChange={(val) => onChange(val)}
        disabled={disabled}
      />
    );
  }
  return (
    <Select
      label={t(field.labelKey)}
      items={items}
      value={String(value)}
      onChange={(val) => onChange(val)}
      disabled={disabled}
    />
  );
};

/** One input. A field the current formula ignores (`usedWhen`) stays visible
 * but disabled, with one line saying why, rather than disappearing: the form
 * keeps its shape when the formula or sex changes. */
const Field = ({
  field,
  values,
  onChange,
}: {
  field: CalcField;
  values: CalcValues;
  onChange: (v: number | string) => void;
}) => {
  const t = useT();
  const inUse = fieldInUse(field, values);
  return (
    <View>
      <FieldControl
        field={field}
        value={values[field.name]}
        onChange={onChange}
        disabled={!inUse}
      />
      {!inUse && field.usedWhen?.reasonKey ? (
        <Text className="mt-1.5 text-xs leading-5 text-ink-400">{t(field.usedWhen.reasonKey)}</Text>
      ) : null}
    </View>
  );
};

const Section = ({ title, paragraphs }: { title: string; paragraphs: string[] }) => {
  if (!paragraphs.length) return null;
  return (
    <View className="mt-6">
      <Text className="mb-2 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
        {title}
      </Text>
      <View className="gap-2">
        {paragraphs.map((p, i) => (
          <Text key={i} className="text-sm leading-6 text-ink-300">
            {p}
          </Text>
        ))}
      </View>
    </View>
  );
};

export const Calculator = ({ id, docId }: { id: CalcId; docId?: string }) => {
  const t = useT();
  const { locale } = useI18n();
  const { user, updateMyProfile, reload } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const config = CALCULATORS[id];
  const content = CALC_CONTENT[id][locale];

  // Seeded once, on open, from what the phone knows (profile, latest logs,
  // the active phase, kept runs); nothing re-seeds under the lifter's edits.
  const [values, setValues] = useState<CalcValues>(() =>
    initialCalcValues(config, user ? readCalcFacts(user, CALCULATORS) : null),
  );
  const setValue = (name: string, v: number | string) =>
    setValues((prev) => ({ ...prev, [name]: v }));

  const { style } = useNumberFormat();
  const result = useMemo(() => config.compute(values, calcFormat(style)), [config, values, style]);
  const { date } = useDateFormat();
  const { data: history } = useLiveQuery(calculationHistoryQuery(user?.id ?? '', id), [
    user?.id,
    id,
  ]);

  // A couple of calculators feed the user profile (Home energy card, Katch/FFMI
  // prefills). Offer to persist their result.
  const num = (k: string) => Number(values[k]) || 0;
  const str = (k: string) => String(values[k] ?? '');
  const savable = !!user && (id === 'tdee' || id === 'bodyfat');
  const onSave = () => {
    if (!user || !result) return;
    if (id === 'tdee') {
      const snap = energySnapshot({
        formula: str('formula') as BmrFormula,
        sex: str('sex') as Sex,
        activityLevel: str('activity') as ActivityLevel,
        weightKg: num('weight'),
        heightCm: num('height'),
        age: num('age'),
        bodyFatPct: num('bodyFat'),
      });
      if (!snap) return;
      storeEnergySnapshot(user.id, snap);
      reload();
    } else {
      const bf = bodyFatNavy({
        sex: str('sex') as Sex,
        heightCm: num('height'),
        neckCm: num('neck'),
        waistCm: num('waist'),
        hipCm: num('hip'),
      });
      if (bf <= 0) return;
      updateMyProfile({ bodyFatPct: bf });
    }
    recordCalculation(
      user.id,
      id,
      { ...values },
      keptValue(result.primaryValue, result.primaryUnit),
    );
    toast.success(t('calc.savedToast'));
    router.back();
  };

  return (
    <Screen
      scroll
      contentClassName="px-5 pb-12"
      header={<TopBar showBack title={content.h1} docId={docId} />}
    >
      <ScreenLead text={content.tagline} />

      {/* Actions sit on top, ahead of everything whose height follows the
          inputs (the result, its note and rows, the disabled-field reasons),
          so they never move while the calculator is in use. Present for the
          whole visit — disabled while there's no result — never appearing
          and disappearing with the values. */}
      {savable ? (
        <View className="mb-5 flex-row">
          <Button
            label={t('calc.saveProfile')}
            variant="brandSoft"
            size="sm"
            fullWidth={false}
            disabled={!result}
            onPress={onSave}
          />
        </View>
      ) : null}

      {/* Live result */}
      {result ? (
        <View className="overflow-hidden rounded-card border border-brand/20 bg-ink-850 p-5">
          <Text className="font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t(result.primaryLabelKey)}
          </Text>
          <View className="mt-1 flex-row items-baseline">
            <Text className="font-mono-medium text-4xl text-brand">{result.primaryValue}</Text>
            {result.primaryUnit ? (
              <Text className="ml-1 text-lg text-ink-300">{result.primaryUnit}</Text>
            ) : null}
          </View>
          {result.noteKey ? (
            <View className="mt-3 flex-row self-start items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1">
              <View className="h-1.5 w-1.5 rounded-full bg-brand" />
              <Text className="shrink text-xs font-sans-semibold text-brand">
                {t(result.noteKey)}
              </Text>
            </View>
          ) : null}

          {/* Fixed height per chart kind: input changes never resize the area. */}
          {result.chart ? (
            <View
              style={{ height: CHART_HEIGHT[result.chart.kind] }}
              className="mt-5 justify-center"
            >
              <CalcChart chart={result.chart} size="lg" />
            </View>
          ) : null}

          {result.rows && result.rows.length > 0 ? (
            <View className="mt-5 gap-2 border-t border-ink-700 pt-4">
              {result.rows.map((row, i) => (
                <View key={i} className="flex-row items-center justify-between">
                  <Text className="min-w-0 flex-1 pr-3 text-sm text-ink-300">
                    {row.labelKey ? t(row.labelKey) : row.label}
                  </Text>
                  <Text className="shrink-0 font-mono text-sm text-ink-100">{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <View className="items-center justify-center rounded-card border border-dashed border-ink-600 bg-ink-800 p-8">
          <Text className="text-center text-sm text-ink-400">{t('calc.emptyPrompt')}</Text>
        </View>
      )}

      {/* Inputs */}
      <View className="mt-6 gap-5">
        {config.fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            values={values}
            onChange={(v) => setValue(field.name, v)}
          />
        ))}
      </View>

      {history?.length ? (
        <View className="mt-7">
          <Text className="mb-2 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t('calc.history')}
          </Text>
          <Card className="gap-3">
            {history.map((h) => (
              <View key={h.id} className="flex-row items-center justify-between">
                <Text className="text-sm text-ink-300">{date(h.createdAt)}</Text>
                <Text className="font-mono text-sm text-ink-100">{h.primaryValue}</Text>
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      {/* Educational content */}
      <Section title={t('calc.overviewTitle')} paragraphs={content.about} />
      {content.formula ? (
        <View className="mt-6">
          <Text className="mb-2 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t('calc.formula')}
          </Text>
          <Card padded surface="sunken">
            <Text className="font-mono text-[13px] leading-5 text-ink-100">{content.formula}</Text>
          </Card>
          {docId ? (
            <TextLink
              className="mt-2"
              label={t('calc.readGuide')}
              onPress={() => router.push({ pathname: '/docs/[id]', params: { id: docId } })}
            />
          ) : null}
        </View>
      ) : null}
      <Section title={t('calc.howTitle')} paragraphs={content.how} />
      <Section title={t('calc.interpretTitle')} paragraphs={content.interpret} />

      {content.faq.length > 0 ? (
        <View className="mt-6">
          <Text className="mb-2 font-mono-medium text-xs uppercase tracking-wider text-ink-400">
            {t('calc.faqTitle')}
          </Text>
          <View className="gap-3">
            {content.faq.map((item, i) => (
              <Card key={i} padded className="bg-ink-850">
                <Text className="text-sm font-sans-semibold text-ink-50">{item.q}</Text>
                <Text className="mt-1.5 text-sm leading-6 text-ink-300">{item.a}</Text>
              </Card>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
};
