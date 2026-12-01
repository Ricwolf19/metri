import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';

import { CheckIcon, TimerIcon, XIcon } from '@/components/icons';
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

/**
 * The rest, as the top of the session's docked bar (owner's call, 2026-12-01):
 * shown while a rest runs, on one line under a progress line along its top
 * edge — what is left of the rest, shrinking as it runs out. The countdown
 * opens the line, then ONE "−" and ONE "+", each shifting the rest by the
 * preset (a device setting, 30 s until changed): a hold opens the strip of
 * shifts in their place (a tap applies one once, a hold keeps it as the
 * preset), a screen reader gets the same choices as actions. Skip, or Ready
 * once it is over, closes the line. Every target sits at the 44 dp floor. Derives the remaining time from `endsAt` (never decrements), so
 * it stays exact across background/foreground; the matching lock-screen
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
        // Said once per rest, by the same latch: the countdown itself is never
        // a live region (a tick every half second would talk over everything).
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

  const shift = (sign: 1 | -1) => {
    const mark = stepSign(sign);
    return (
      <Pressable
        onPress={() => onExtend(sign * preset)}
        onLongPress={() => {
          haptic('tick');
          setStrip(sign);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${restLabel} ${mark}${amount(preset)}`}
        accessibilityActions={stepActions(REST_STEPS, preset, {
          once: (s) => t('training.stepOnce', { delta: `${mark}${amount(s)}` }),
          keep: (s) => t('training.stepKeep', { n: amount(s) }),
        })}
        onAccessibilityAction={(e) => {
          const action = readStepAction(e.nativeEvent.actionName);
          if (action?.kind === 'once') onExtend(sign * action.step);
          else if (action) keep(action.step);
        }}
        className={[
          'min-h-11 min-w-11 items-center justify-center rounded-field border px-3',
          sign > 0 ? 'border-brand/30 bg-brand/10' : 'border-ink-700 bg-ink-800',
        ].join(' ')}
      >
        <Text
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

  return (
    <View>
      <View testID="rest-progress" className="h-1 bg-ink-700">
        <View className="h-full bg-brand" style={{ width: `${left * 100}%` }} />
      </View>
      <View className="flex-row items-center gap-2 px-4 py-1">
        <View
          className={['flex-row items-center gap-1.5', over ? 'min-w-0 shrink' : 'shrink-0'].join(
            ' ',
          )}
        >
          <TimerIcon color={brand} size={18} />
          {over ? (
            <Text
              numberOfLines={2}
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="min-w-0 shrink text-sm font-sans-semibold leading-4 text-brand"
            >
              {t('training.restOver')}
            </Text>
          ) : (
            <Text
              accessibilityLabel={`${restLabel}: ${mmss(Math.max(0, remaining))}`}
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="text-3xl font-sans-bold tabular-nums text-brand"
            >
              {mmss(Math.max(0, remaining))}
            </Text>
          )}
        </View>
        {strip ? (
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
        ) : (
          <>
            {shift(-1)}
            {shift(1)}
            <View className="flex-1" />
            <Pressable
              onPress={onDone}
              accessibilityRole="button"
              className={[
                'min-h-11 shrink-0 flex-row items-center rounded-full px-3',
                over ? 'bg-brand' : 'bg-brand/15',
              ].join(' ')}
            >
              <Text
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className={[
                  'mr-1 text-sm font-sans-semibold',
                  over ? 'text-brandContrast' : 'text-brand',
                ].join(' ')}
              >
                {over ? t('training.restReady') : t('training.skip')}
              </Text>
              {over ? (
                <CheckIcon color={brandContrast} size={16} />
              ) : (
                <XIcon color={brand} size={16} />
              )}
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
};
