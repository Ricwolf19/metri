import { Pressable, Text, View, type AccessibilityActionEvent } from 'react-native';

import { CheckIcon, EditIcon, SkipIcon, XIcon } from '@/components/icons';
import { OnSurface, ScrollRow } from '@/components/ui';
import type { Tint } from '@/components/ui/edge-fade';
import type { EffortMode, SetLog } from '@/db/schema';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { MISSED } from '../adherence-colors';
import { effortWords } from '../labels';
import { isPair } from '../load';
import { loggedSetLabel } from '../session-a11y';
import { weightText } from '../set-prefill';
import { WeightButton } from './WeightButton';

/**
 * Every row is at least 44 dp: the logged and skipped rows carry a 40 dp
 * control at their right edge, and the pending ones match so the list keeps
 * one rhythm. A row's text is ONE line that scrolls sideways when it runs long
 * (a Spanish "AL FALLO" after the RIR, a long prescription): wrapped, the row
 * grew and shoved every row under it; clipped, it hid the reps.
 */
const ROW = 'min-h-11 flex-row items-center rounded-field';

/**
 * The translucent fills of the skipped and pending rows, as their classes
 * paint them (`bg-red-500/10`, `bg-ink-850/40`): change a class, change its
 * tint. The line's fade ends in the fill laid over the surface under the row
 * (the screen, since the session's page lost its card), not in that surface —
 * the skipped row's red used to end in a dark band.
 */
const SKIPPED_TINT: Tint = { token: '--red-500', alpha: 0.1 };
const PENDING_TINT: Tint = { token: '--ink-850', alpha: 0.4 };

/**
 * The row's text line: fills what the label and the control leave, scrolls
 * past it, and fades into whatever the row paints — the inset fill on a
 * logged row (`sunken`), a tint over the screen on a skipped or pending one.
 */
const RowLine = ({
  children,
  sunken,
  tint,
}: {
  children: React.ReactNode;
  sunken?: boolean;
  tint?: Tint;
}) => {
  const line = (
    <View className="min-w-0 flex-1">
      <ScrollRow className="items-center pr-2" surface={sunken ? 'sunken' : undefined}>
        {children}
      </ScrollRow>
    </View>
  );
  return tint ? <OnSurface tint={tint}>{line}</OnSurface> : line;
};

/**
 * A planned set the lifter skipped: it counts as missed; the X restores it —
 * except while another set is open for a correction (`locked`), when the
 * restore waits, dimmed.
 */
export const SkippedRow = ({
  label,
  text,
  onRestore,
  locked = false,
}: {
  label: string;
  text: string;
  onRestore: () => void;
  locked?: boolean;
}) => {
  const t = useT();
  const { muted } = useTheme();
  return (
    <View className={`${ROW} border border-red-500/30 bg-red-500/10 py-0.5 pl-3 pr-0.5`}>
      <View className="mr-2.5 h-5 w-5 items-center justify-center rounded-full bg-red-500/30">
        <SkipIcon color={MISSED} size={12} />
      </View>
      <Text className="w-7 text-xs font-sans-semibold text-red-400">{label}</Text>
      <RowLine tint={SKIPPED_TINT}>
        <Text numberOfLines={1} className="text-xs text-red-400">
          {text}
        </Text>
      </RowLine>
      {/* Restoring is the undo of a skip, so one tap is enough. */}
      <Pressable
        onPress={onRestore}
        disabled={locked}
        accessibilityRole="button"
        accessibilityLabel={t('training.restoreSet', { n: label })}
        className={[
          'h-10 w-10 items-center justify-center rounded-full active:bg-red-500/20',
          locked ? 'opacity-40' : '',
        ].join(' ')}
      >
        <XIcon color={muted} size={15} />
      </Pressable>
    </View>
  );
};

/** A set that has not come up yet: the plan, dimmed, no inputs. Sets are done in order. */
export const PendingRow = ({ label, legend }: { label: string; legend: string | null }) => (
  <View className={`${ROW} bg-ink-850/40 px-3 py-2.5`}>
    <Text className="w-7 text-xs font-sans-semibold text-ink-500">{label}</Text>
    <RowLine tint={PENDING_TINT}>
      <Text numberOfLines={1} className="text-xs text-ink-500">
        {legend}
      </Text>
    </RowLine>
  </View>
);

/**
 * A set already logged. The check disc only says so — it does nothing; the
 * weight opens its picture (plates, pin, dumbbells) and the pencil at the
 * right reopens the set in place for a correction, where it can also be
 * deleted (a hold). A delete one hold away on every logged row was a shortcut
 * nobody needed mid-workout. For a screen reader the row is two elements: the
 * set read whole ("Set 2: 60 kg, 8 reps, 2 in reserve"), offering the picture
 * as an action, then the pencil. While another set is open for a correction
 * the pencil waits, dimmed (`locked`): one correction at a time, and opening a
 * second one dropped what the first held.
 */
export const LoggedRow = ({
  label,
  logged,
  unit,
  effortMode,
  onEdit,
  onWeightPress,
  locked = false,
}: {
  label: string;
  logged: SetLog;
  unit: Units;
  /** How this session reads effort (`effortModeFor`): "@ Hard" in simple mode. */
  effortMode: EffortMode;
  onEdit?: () => void;
  onWeightPress?: () => void;
  locked?: boolean;
}) => {
  const t = useT();
  const { brandContrast, muted } = useTheme();
  const { style } = useNumberFormat();
  const twoDumbbells = isPair(logged.load);
  const effort = effortWords(logged, t, effortMode);
  const actions = onWeightPress ? [{ name: 'showLoad', label: t('loadView.title') }] : undefined;
  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'showLoad') onWeightPress?.();
  };
  return (
    <View className={`${ROW} bg-ink-850 py-0.5 pl-3 pr-0.5`}>
      <View
        accessible
        accessibilityLabel={loggedSetLabel(
          {
            n: label,
            weight: weightText(logged.weightKg, unit, style),
            unit,
            reps: logged.reps,
            twoDumbbells,
            effort: { rir: logged.rir, failure: logged.isFailure },
          },
          t,
          effortMode,
        )}
        accessibilityActions={actions}
        onAccessibilityAction={actions ? onAction : undefined}
        className="min-w-0 flex-1 flex-row items-center"
      >
        <View className="mr-2.5 h-5 w-5 items-center justify-center rounded-full bg-brand">
          <CheckIcon color={brandContrast} size={13} />
        </View>
        <Text className="w-7 text-xs font-sans-semibold text-ink-400">{label}</Text>
        <RowLine sunken>
          {/* Two dumbbells read as "2 × 30 kg × 10": the count goes first so it
              cannot be mistaken for the reps. */}
          {twoDumbbells ? (
            <Text className="text-sm font-sans-medium text-ink-400">2 × </Text>
          ) : null}
          <WeightButton
            kg={logged.weightKg}
            unit={unit}
            onPress={onWeightPress}
            accessible={false}
          />
          {/* The effort in the plan's own notation ("12 reps @ RIR 2"): "× 8 @ RIR 2",
              "× 8 @ Failure" — a failure set stores RIR 0, which never reads. Simple
              mode reads the band: "× 8 @ Hard". */}
          <Text numberOfLines={1} className="text-sm font-sans-medium text-ink-50">
            {' '}
            × {logged.reps}
            {effort ? ` @ ${effort}` : ''}
          </Text>
        </RowLine>
      </View>
      {/* Just the glyph, no disc: the row's one control, the skipped row's
          restore box plus a 2 dp slop. */}
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          disabled={locked}
          hitSlop={2}
          accessibilityRole="button"
          accessibilityLabel={t('training.editSet', { n: label })}
          className={[
            'h-10 w-10 items-center justify-center active:opacity-50',
            locked ? 'opacity-40' : '',
          ].join(' ')}
        >
          <EditIcon color={muted} size={16} />
        </Pressable>
      ) : null}
    </View>
  );
};
