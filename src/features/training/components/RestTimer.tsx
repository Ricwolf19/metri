import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';

import { AlarmIcon, CheckIcon, SkipNextIcon, TimerIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { mmss } from '@/lib/duration';
import { haptic } from '@/lib/haptics';
import { settings } from '@/lib/storage';
import { useTheme } from '@/theme/theme-context';

import { restLeft } from '../rest-state';
import { REST_STEPS, readStepAction, restAmount, stepActions, stepSign } from '../step-presets';
import { StepStrip } from './StepStrip';
import { useStepPreset } from './useStepPreset';

type Props = {
  /** When the rest began (epoch ms): the progress line reads what is left of it. */
  startedAt: number;
  /** Wall-clock target (epoch ms) from the persisted rest state. */
  endsAt: number;
  /** Positive extends, negative shortens; the owner ends the rest when it hits zero. */
  onExtend: (seconds: number) => void;
  onDone: () => void;
};

const ICON = 18;
/** The clock's share of the bar at most: the rest is the two side zones'. */
const CLOCK_MAX = '36%';

/**
 * The rest, as the top of the session's docked bar (owner's calls, 2026-12-01
 * to 2026-12-03): shown while a rest runs, on one line under a progress line
 * along its top edge — what is left of the rest, shrinking as it runs out.
 * Three zones: ONE "−" and ONE "+" together on the left, the clock CENTRED on
 * the bar, and the way out on the right. The two side zones share the room
 * left over equally, so the clock sits on the bar's middle whatever either
 * side holds, and nothing moves as the countdown ticks. Each of "−" / "+"
 * shifts the rest by the preset (a device setting, 30 s until changed): a hold
 * opens the strip of shifts in their place (a tap applies one once, a hold
 * keeps it as the preset), a screen reader gets the same choices as actions.
 * The way out is a Skip glyph while the rest runs; once it is over, the
 * clock's zone says so in words — "Rest over" and the overrun counting up, as
 * the notification counts it — and Ready, filled, takes Skip's place. Every
 * target sits at the 44 dp floor. Derives the remaining time from `endsAt` (never decrements), so it
 * stays exact across background/foreground; the matching lock-screen
 * notification is owned by `features/notifications/rest-notification`, and the
 * 5:00 cap by `rest-state` (`MAX_REST_SECONDS`), where the end is set.
 */
export const RestTimer = ({ startedAt, endsAt, onExtend, onDone }: Props) => {
  const t = useT();
  const { brand, brandContrast } = useTheme();
  const [remaining, setRemaining] = useState(() => Math.ceil((endsAt - Date.now()) / 1000));
  const firedRef = useRef(false);
  const over = remaining <= 0;
  const amount = (seconds: number) => restAmount(seconds, t);
  const { preset, keep } = useStepPreset(
    () => settings.getRestStep(),
    (seconds) => settings.setRestStep(seconds),
    amount,
  );
  /** The strip a hold on − / + opened, by its sign; null while the chips show. */
  const [strip, setStrip] = useState<1 | -1 | null>(null);
  const restLabel = t('training.rest');

  useEffect(() => {
    firedRef.current = false;
    const tick = () => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      setRemaining(left);
      // Reaching zero alerts but does NOT clear the rest: the alarm keeps going
      // until the lifter says they are back. The sound and the repeating buzz
      // belong to the rest foreground service, which is the only thing still
      // running once the screen goes off; this screen just changes its face.
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        // Said once per rest, by the same latch: the countdown and the overrun
        // are never live regions (a tick every half second would talk over
        // everything), and Ready taking Skip's place says nothing of its own.
        announce(t('training.restOver'));
      }
    };
    const interval = setInterval(tick, 500);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') tick();
    });
    tick();
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [endsAt, t]);

  // A shortened or extended rest keeps its start: the line reads against the new length.
  const left = restLeft(startedAt, endsAt, remaining);
  /** How long the lifter has been over ("0:12"); "0:00" while the rest runs. */
  const overrun = mmss(Math.max(0, -remaining));

  const shift = (sign: 1 | -1) => {
    const mark = stepSign(sign);
    // Over, "−" could only end the rest, which Ready already says: it stays
    // in its place, dimmed, so the pair keeps its middle and "+" never moves.
    const disabled = sign < 0 && over;
    return (
      <Pressable
        onPress={() => onExtend(sign * preset)}
        onLongPress={() => {
          haptic('tick');
          setStrip(sign);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${restLabel} ${mark}${amount(preset)}`}
        accessibilityState={{ disabled }}
        accessibilityActions={
          disabled
            ? undefined
            : stepActions(REST_STEPS, preset, {
                once: (s) => t('training.stepOnce', { delta: `${mark}${amount(s)}` }),
                keep: (s) => t('training.stepKeep', { n: amount(s) }),
              })
        }
        onAccessibilityAction={(e) => {
          const action = readStepAction(e.nativeEvent.actionName);
          if (action?.kind === 'once') onExtend(sign * action.step);
          else if (action) keep(action.step);
        }}
        className={[
          'min-h-11 min-w-11 shrink items-center justify-center rounded-field border px-2',
          sign > 0 ? 'border-brand/30 bg-brand/10' : 'border-ink-700 bg-ink-800',
          disabled ? 'opacity-40' : '',
        ].join(' ')}
      >
        {/* Two of them share a side zone: the preset shrinks before it clips. */}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className={[
            'text-sm font-sans-semibold tabular-nums',
            sign > 0 ? 'text-brand' : 'text-ink-300',
          ].join(' ')}
        >
          {`${mark}${amount(preset)}`}
        </Text>
      </Pressable>
    );
  };

  // The clock's zone, the bar's middle: the countdown, or — once it reaches
  // zero — the words that say the rest is over, with a glyph (never colour
  // alone) beside the overrun counting up. It takes its own width and the side
  // zones share the rest; each text shrinks rather than push them out.
  const clock = over ? (
    <View
      accessible
      accessibilityLabel={`${t('training.restOver')}, ${t('training.restOvertime', { time: overrun })}`}
      className="items-center"
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="text-sm font-sans-semibold text-ink-50"
      >
        {t('training.restOver')}
      </Text>
      <View className="flex-row items-center gap-1">
        <AlarmIcon color={brand} size={16} />
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="shrink text-base font-sans-bold tabular-nums text-ink-300"
        >
          {`+${overrun}`}
        </Text>
      </View>
    </View>
  ) : (
    <View className="flex-row items-center gap-1.5">
      <TimerIcon color={brand} size={ICON} />
      <Text
        accessibilityLabel={`${restLabel}: ${mmss(Math.max(0, remaining))}`}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="shrink text-3xl font-sans-bold tabular-nums text-brand"
      >
        {mmss(Math.max(0, remaining))}
      </Text>
    </View>
  );

  // The way out: Skip as a glyph that keeps its word for a screen reader, or
  // Ready, filled, once the rest is over. Both end the rest (`onDone`).
  const exit = over ? (
    <Pressable
      onPress={onDone}
      accessibilityRole="button"
      accessibilityLabel={t('training.restReady')}
      className="min-h-11 shrink flex-row items-center justify-center gap-1 rounded-full bg-brand px-3"
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="shrink text-sm font-sans-semibold text-brandContrast"
      >
        {t('training.restReady')}
      </Text>
      <CheckIcon color={brandContrast} size={16} />
    </Pressable>
  ) : (
    <Pressable
      onPress={onDone}
      accessibilityRole="button"
      accessibilityLabel={t('training.skipRest')}
      className="min-h-11 min-w-11 items-center justify-center rounded-full bg-brand/15"
    >
      <SkipNextIcon color={brand} size={20} />
    </Pressable>
  );

  // The middle at its own width, capped so the side zones keep the room the
  // pair and Ready need on a narrow phone (a long "Descanso terminado" shrinks).
  const clockZone = (
    <View
      testID="rest-clock"
      style={{ maxWidth: CLOCK_MAX }}
      className="min-h-11 shrink-0 justify-center"
    >
      {clock}
    </View>
  );

  return (
    <View>
      <View testID="rest-progress" className="h-1 bg-ink-700">
        <View className="h-full bg-brand" style={{ width: `${left * 100}%` }} />
      </View>
      <View className="flex-row items-center gap-2 px-4 py-1">
        {strip ? (
          // The strip takes the pair's place and Skip's room, the clock beside
          // it at its own width (squeezed into the pair's zone, the strip
          // showed two values and no close). Ready stays once the rest is over.
          <>
            <View className="min-w-0 flex-1">
              <StepStrip
                steps={REST_STEPS}
                preset={preset}
                sign={strip}
                stepText={amount}
                accessibilityLabel={restLabel}
                onApply={onExtend}
                onKeep={keep}
                onClose={() => setStrip(null)}
              />
            </View>
            {clockZone}
            {over ? exit : null}
          </>
        ) : (
          <>
            <View testID="rest-shifts" className="min-w-0 flex-1 flex-row items-center gap-1.5">
              {shift(-1)}
              {shift(1)}
            </View>
            {clockZone}
            <View testID="rest-exit" className="min-w-0 flex-1 items-end">
              {exit}
            </View>
          </>
        )}
      </View>
    </View>
  );
};
