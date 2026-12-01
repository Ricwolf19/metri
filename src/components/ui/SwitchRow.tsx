import { Text, View } from 'react-native';

import { Switch } from './Switch';

type Props = {
  title: string;
  body: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
};

/**
 * A settings card's head: what the switch turns on or off, a line on what that
 * means, and the switch, which speaks the title. The notifications screen's
 * events, its master switch and the phone-calendar card all open on one.
 */
export const SwitchRow = ({ title, body, value, onValueChange, disabled }: Props) => (
  <View className="flex-row items-center justify-between">
    <View className="flex-1 pr-4">
      <Text className="text-base font-sans-semibold text-ink-50">{title}</Text>
      <Text className="mt-0.5 text-xs leading-5 text-ink-400">{body}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={title}
    />
  </View>
);
