import { Pressable, Text, View } from 'react-native';

import {
  CheckIcon,
  ChevronDownIcon,
  DumbbellIcon,
  SkipIcon,
  TrashIcon,
  XIcon,
} from '@/components/icons';
import { ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useTheme } from '@/theme/theme-context';

import type { LoadDetail } from '../load';
import type { RowDraft } from '../workout-drafts';
import { LoadBreakdown } from './LoadBreakdown';
import { LoadPickerField } from './LoadPickerField';
import { SetInput } from './SetInput';
import { SetSuggestionLine, type SuggestionLine } from './SetSuggestionLine';

/** A plate-loaded row: the field holds the weight PER SIDE; the base is a tag. */
type SideInput = {
  /** The bar or sled weight in the display unit, as the tag shows it. */
  baseLabel: string;
  /** 2 = per side (two horns), 1 = every plate on one post. */
  sides: 1 | 2;
  value: string;
  onChange: (text: string) => void;
};

type Props = {
  label: string;
  legend: string | null;
  draft: RowDraft;
  unit: Units;
  onChange: (patch: Partial<RowDraft>) => void;
  onConfirm: () => void;
  onRemove?: () => void;
  /** What the X does here, for screen readers: drop an extra row, or stop a correction. */
  removeLabel?: string;
  /** Mark this planned set as missed and move on (the card confirms first). */
  onSkip?: () => void;
  /**
   * A correction only: the trash where the live row keeps Skip set, so the
   * check stays under the thumb. A tap; the card asks in a dialog, whose
   * full-size hold deletes (a hold on a glyph among inputs was too small).
   */
  onDelete?: () => void;
  /** "Delete set 2", for screen readers. */
  deleteLabel?: string;
  onOpenCalculator?: () => void;
  /** A load detail is saved for this exercise: the sheet icon says so in `info`. */
  detailActive?: boolean;
  /** Per-hand / total, or how the load is built — the row stays a plain number. */
  caption?: string | null;
  /** The detail the row currently describes, drawn as one compact line. */
  breakdown?: LoadDetail | null;
  /** Present on plate-loaded exercises: the weight field takes the per-side number. */
  side?: SideInput;
  /** The weight field lost focus: the card snaps the number onto the rack. */
  onBlurWeight?: () => void;
  /** A stack machine's tag (there is no base to name); plate rows derive theirs from `side`. */
  kindTag?: string;
  /** On a machine the tag is the way to re-choose plates / one post / stack. */
  onChangeKind?: () => void;
  /**
   * Plates, a pin stack or rack dumbbells: the weight is picked in the load
   * sheet (or typed there as an exact weight), never typed in the row. The
   * field shows the total and opens the sheet; the separate calculator button
   * goes (the field IS the button).
   */
  picker?: boolean;
  /**
   * Another set of the exercise is open for a correction: this row stays in
   * view, dimmed, and none of its controls take input until that correction
   * is saved or cancelled.
   */
  locked?: boolean;
  /**
   * The live row's set suggestion (`suggestSet`): while the program's switch
   * is on, present on every live row — a value with Use, or how to start — and
   * on none while it is off, so the row keeps its height from set to set;
   * never on a correction.
   */
  suggestion?: SuggestionLine | null;
  /** Read with the weight field, where an empty weight logs as 0 (body weight, a band). */
  weightHint?: string;
};

/**
 * The set being filled, on four lines. The header is ONE uppercase mono line
 * ("SET 1 | 12 REPS @ FAILURE") that scrolls sideways rather than wrapping or
 * clipping: a long Spanish target still reads whole, and the row keeps its
 * height so the fields never move under the thumb. On the live row the
 * suggestion follows — a hint the lifter takes with Use, never a fill. Then
 * the two number fields with nothing beside them. Then the action line: the base
 * weight, the derived total and its plate breakdown on the left as ONE
 * sideways-scrolling line of fixed height (the data never grows the row, so
 * the check stays where the thumb left it from set to set), Skip set in the
 * middle (a correction holds its delete there instead), the calculator and
 * the check on the right. No placeholders: the header names the target, and a
 * grey number in an empty field read as one already typed. One line for everything
 * clipped "132.5" behind a base prefix and an arrow on a phone. The ± / effort
 * controls are the session's docked bar (`SessionControlBar`), driving this row.
 */
export const ActiveSetRow = ({
  label,
  legend,
  draft,
  unit,
  onChange,
  onConfirm,
  onRemove,
  removeLabel,
  onSkip,
  onDelete,
  deleteLabel,
  onOpenCalculator,
  detailActive = false,
  caption,
  breakdown,
  side,
  onBlurWeight,
  kindTag,
  onChangeKind,
  picker = false,
  locked = false,
  suggestion = null,
  weightHint,
}: Props) => {
  const t = useT();
  const { brandContrast, muted, info, danger } = useTheme();
  const tag = side
    ? t(side.sides === 1 ? 'training.platesTag' : 'training.baseTag', { n: side.baseLabel, unit })
    : (kindTag ?? null);

  return (
    // Dims as a whole while locked, so it stays a view of its own (AGENTS.md:
    // a dimming view that Fabric re-hosts can crash the mount).
    <View
      collapsable={false}
      className={[
        'rounded-field border border-brand/40 bg-ink-850 px-3 py-2',
        locked ? 'opacity-40' : '',
      ].join(' ')}
    >
      <View className="mb-2 flex-row items-center gap-2">
        <View className="min-w-0 flex-1">
          <ScrollRow className="items-center pr-2" surface="sunken">
            <Text
              numberOfLines={1}
              className="font-mono-medium text-[11px] uppercase leading-4 tracking-wider text-brand"
            >
              {label}
              {legend ? ` | ${legend}` : ''}
            </Text>
          </ScrollRow>
        </View>
        {/* A 31.5 dp disc (`h-9`: rem is 14) plus a 4 dp slop; the negative
            margins keep the header one text line tall, so the fields below
            never move. */}
        {onRemove ? (
          <Pressable
            onPress={onRemove}
            disabled={locked}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={removeLabel ?? t('training.removeSet')}
            className="-my-2.5 -mr-2 h-9 w-9 items-center justify-center rounded-full active:bg-ink-700"
          >
            <XIcon color={muted} size={14} />
          </Pressable>
        ) : null}
      </View>
      {suggestion ? (
        <SetSuggestionLine
          {...suggestion}
          unit={unit}
          disabled={locked}
          // The total is the truth: `side` re-derives from it, and the effort is never touched.
          onFill={({ weight, reps }) => onChange({ weight, reps, side: undefined })}
        />
      ) : null}
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          {picker && onOpenCalculator ? (
            <LoadPickerField
              value={draft.weight}
              unitLabel={unit}
              onPress={onOpenCalculator}
              disabled={locked}
            />
          ) : (
            <SetInput
              value={side ? side.value : draft.weight}
              onChangeText={side ? side.onChange : (weight) => onChange({ weight })}
              onBlur={onBlurWeight}
              disabled={locked}
              unitLabel={unit}
              keyboardType="decimal-pad"
              maxLength={6}
              accessibilityLabel={
                side
                  ? `${t(side.sides === 1 ? 'training.plates' : 'training.perSide')} (${unit})`
                  : `${t('training.weight')} (${unit})`
              }
              accessibilityHint={weightHint}
            />
          )}
        </View>
        <View className="flex-1">
          <SetInput
            value={draft.reps}
            onChangeText={(reps) => onChange({ reps })}
            disabled={locked}
            unitLabel={t('training.repsShort')}
            keyboardType="number-pad"
            maxLength={3}
            accessibilityLabel={t('training.reps')}
          />
        </View>
      </View>
      <View className="mt-2 flex-row items-center gap-2">
        <View className="min-h-11 min-w-0 flex-1 justify-center">
          {tag || caption || breakdown ? (
            <ScrollRow className="items-center gap-x-1.5" surface="sunken">
              {tag ? (
                <Pressable
                  onPress={onChangeKind}
                  disabled={!onChangeKind || locked}
                  accessibilityRole={onChangeKind ? 'button' : undefined}
                  accessibilityHint={onChangeKind ? t('training.loadKindHint') : undefined}
                  className="min-h-11 flex-row items-center gap-0.5"
                >
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                    className={[
                      'font-mono-medium text-[10px] uppercase tracking-wider',
                      onChangeKind ? 'text-ink-300 underline' : 'text-ink-400',
                    ].join(' ')}
                  >
                    {tag}
                  </Text>
                  {onChangeKind ? <ChevronDownIcon color={muted} size={12} /> : null}
                </Pressable>
              ) : null}
              {tag && (caption || breakdown) ? (
                <Text className="text-xs text-ink-600">·</Text>
              ) : null}
              {caption ? (
                <Text numberOfLines={1} className="text-xs text-ink-400">
                  {caption}
                </Text>
              ) : null}
              {caption && breakdown ? <Text className="text-xs text-ink-600">·</Text> : null}
              {breakdown ? <LoadBreakdown load={breakdown} unit={unit} /> : null}
            </ScrollRow>
          ) : null}
        </View>
        {onSkip ? (
          <Pressable
            onPress={onSkip}
            disabled={locked}
            accessibilityRole="button"
            accessibilityLabel={t('training.skipSet')}
            className="min-h-11 shrink-0 items-center justify-center gap-0.5 rounded-field px-2"
          >
            <SkipIcon color={muted} size={16} />
            <Text
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="text-[10px] font-sans-semibold text-ink-400"
            >
              {t('training.skipSet')}
            </Text>
          </Pressable>
        ) : null}
        {onDelete ? (
          <Pressable
            onPress={onDelete}
            disabled={locked}
            accessibilityRole="button"
            accessibilityLabel={deleteLabel}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-field active:bg-ink-700"
          >
            <TrashIcon color={danger} size={18} />
          </Pressable>
        ) : null}
        {onOpenCalculator && !picker ? (
          <Pressable
            onPress={onOpenCalculator}
            disabled={locked}
            accessibilityRole="button"
            accessibilityLabel={t('training.calculatorTitle')}
            className={[
              'h-11 w-11 shrink-0 items-center justify-center rounded-field border',
              detailActive ? 'border-info/40 bg-info/10' : 'border-ink-700 bg-ink-800',
            ].join(' ')}
          >
            <DumbbellIcon color={detailActive ? info : muted} size={18} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={onConfirm}
          disabled={locked}
          accessibilityRole="button"
          accessibilityLabel={t('training.addSet')}
          className="h-11 w-12 shrink-0 items-center justify-center rounded-field bg-brand"
        >
          <CheckIcon color={brandContrast} size={22} />
        </Pressable>
      </View>
    </View>
  );
};
