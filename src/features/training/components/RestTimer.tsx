import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';

import { CheckIcon, TimerIcon, XIcon } from '@/components/icons';
import { ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT, type TFunction } from '@/i18n';
import { announce } from '@/lib/announce';
import { mmss } from '@/lib/duration';
import { useTheme } from '@/theme/theme-context';

import { restLeft } from '../rest-state';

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
 * Shortcuts in one scrolling strip laid out like a number line: reductions on
 * the left (gray), extensions on the right (brand), the smallest of each at
 * the seam in the middle, where the strip opens — the common taps are the
 * ±30 s / ±1 min, the extremes scroll outward. Bounded on purpose (+5 /
 * −3 min): a longer rest is a new rest, and the strip must stay one line
 * (AGENTS.md: a strip of badges scrolls, it never wraps).
 */
const REDUCE_SECONDS = [-180, -120, -60, -30] as const;
const EXTEND_SECONDS = [30, 60, 120, 180, 240, 300] as const;

const shiftLabel = (t: TFunction, seconds: number): string => {
  const minutes = Math.abs(seconds) / 60;
  if (seconds === 30) return t('training.restPlus30');
  if (seconds === -30) return t('training.restMinus30');
  return seconds > 0
    ? t('training.restPlusMin', { n: minutes })
    : t('training.restMinusMin', { n: minutes });
};

const ShiftPill = ({
  seconds,
  onPress,
  t,
}: {
  seconds: number;
  onPress: (seconds: number) => void;
  t: TFunction;
}) => (
  <Pressable
    onPress={() => onPress(seconds)}
    accessibilityRole="button"
    accessibilityLabel={shiftLabel(t, seconds)}
    className={[
      'min-h-11 items-center justify-center rounded-field border px-3',
      seconds > 0 ? 'border-brand/30 bg-brand/10' : 'border-ink-700 bg-ink-800',
    ].join(' ')}
  >
    <Text
      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
      className={[
        'text-sm font-sans-semibold tabular-nums',
        seconds > 0 ? 'text-brand' : 'text-ink-300',
      ].join(' ')}
    >
      {shiftLabel(t, seconds)}
    </Text>
  </Pressable>
);

/**
 * The rest, as the top of the session's docked bar (owner's call, 2026-12-01):
 * shown while a rest runs, on one line under a progress line along its top
 * edge — what is left of the rest, shrinking as it runs out. The countdown
 * opens the line, the shortcuts sit in the middle (−30 s | +30 s at the seam,
 * where the strip opens) and Skip, or Ready once it is over, closes it; every
 * target at the 44 dp floor. Derives the remaining time from `endsAt` (never
 * decrements), so it stays exact across background/foreground; the matching
 * lock-screen notification is owned by `features/notifications/rest-notification`.
 */
export const RestTimer = ({ startedAt, endsAt, onExtend, onDone }: Props) => {
  const t = useT();
  const { brand, brandContrast } = useTheme();
  const [remaining, setRemaining] = useState(() => Math.ceil((endsAt - Date.now()) / 1000));
  const firedRef = useRef(false);
  const over = remaining <= 0;
  /** Content x of the seam between − and +, where the strip opens. */
  const [seamX, setSeamX] = useState<number>();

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
              accessibilityLabel={`${t('training.rest')}: ${mmss(Math.max(0, remaining))}`}
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="text-3xl font-sans-bold tabular-nums text-brand"
            >
              {mmss(Math.max(0, remaining))}
            </Text>
          )}
        </View>
        {/* Shares its line, so it never bleeds; the dock paints ink-900, the fade's default. */}
        <View className="min-w-0 flex-1">
          <ScrollRow className="items-center gap-1.5" centerX={seamX}>
            {REDUCE_SECONDS.map((s) => (
              <ShiftPill key={s} seconds={s} onPress={onExtend} t={t} />
            ))}
            <View
              className="mx-0.5 h-7 w-px bg-ink-600"
              onLayout={(e) => setSeamX(e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2)}
            />
            {EXTEND_SECONDS.map((s) => (
              <ShiftPill key={s} seconds={s} onPress={onExtend} t={t} />
            ))}
          </ScrollRow>
        </View>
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
          {over ? <CheckIcon color={brandContrast} size={16} /> : <XIcon color={brand} size={16} />}
        </Pressable>
      </View>
    </View>
  );
};
