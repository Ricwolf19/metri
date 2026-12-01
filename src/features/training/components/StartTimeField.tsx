import { Pressable, Text, View } from 'react-native';

import { TimerIcon } from '@/components/icons';
import { TimePicker } from '@/components/ui';
import { useClockFormat } from '@/lib/useClockFormat';
import { useTheme } from '@/theme/theme-context';

import { formatClockTime, fromHourMinute, toHourMinute } from '../schedule';

type Props = {
  /**
   * Minutes after midnight. Always a time: every reminder carries one from its
   * defaults, so the chip never stood in for an unset one ("Pick a time" was
   * never drawn).
   */
  value: number;
  open: boolean;
  onToggle: () => void;
  onChange: (startMinute: number) => void;
};

/** Time chip that expands into an inline wheel picker (one open at a time is the caller's job). */
export const StartTimeField = ({ value, open, onToggle, onChange }: Props) => {
  const clock = useClockFormat();
  const { brand } = useTheme();

  return (
    <View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="mt-3 flex-row items-center justify-center gap-2 rounded-field border border-brand/40 bg-brand/10 py-2.5"
      >
        <TimerIcon color={brand} size={16} />
        <Text className="text-sm font-sans-semibold text-brand">
          {formatClockTime(value, clock)}
        </Text>
      </Pressable>
      {open ? (
        <View className="mt-3">
          <TimePicker
            {...toHourMinute(value)}
            clock={clock}
            onChange={({ hour, minute }) => onChange(fromHourMinute(hour, minute))}
          />
        </View>
      ) : null}
    </View>
  );
};
