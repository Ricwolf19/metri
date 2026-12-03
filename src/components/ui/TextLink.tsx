import { Pressable, Text } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  size?: 'sm' | 'base';
  /** Centers the link in its row instead of hugging the left edge. */
  center?: boolean;
  className?: string;
  /** Its spoken name when the words alone repeat down a list. */
  accessibilityLabel?: string;
};

/**
 * Inline tappable text (lime + underline): the one look for "this is knowledge
 * you can open" — a guide, another screen, a page out. Never "Read more", which
 * shows more of the copy above it: that is `ReadMoreButton` (owner's call,
 * 2026-12-03: the two looked alike).
 */
export const TextLink = ({
  label,
  onPress,
  size = 'sm',
  center,
  className,
  accessibilityLabel,
}: Props) => (
  <Pressable
    onPress={onPress}
    hitSlop={6}
    accessibilityRole="link"
    accessibilityLabel={accessibilityLabel}
    className={[center ? 'self-center' : 'self-start', className ?? ''].join(' ')}
  >
    <Text
      className={[
        'font-sans-medium text-accent underline',
        size === 'sm' ? 'text-xs leading-4' : 'text-sm leading-5',
      ].join(' ')}
    >
      {label}
    </Text>
  </Pressable>
);
