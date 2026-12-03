import { useState } from 'react';
import { Text, View, type NativeSyntheticEvent, type TextLayoutEventData } from 'react-native';

import { ReadMoreButton } from './ReadMoreButton';

type Props = {
  children: string;
  /** Visible lines while clamped. */
  lines: number;
  className?: string;
  /** When given, "Read more" navigates instead of expanding in place. */
  onReadMore?: () => void;
};

/**
 * Body copy that may not fit: clamps to `lines` and shows a "Read more" only
 * when the text actually overflows (measured, not guessed) — a `ReadMoreButton`,
 * never a link. Expands in place ("Read less" folds it again), or hands off to
 * `onReadMore` (e.g. open the detail screen).
 */
export const ClampedText = ({ children, lines, className, onReadMore }: Props) => {
  const [overflows, setOverflows] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Measured once unclamped; the clamped render never fires a longer layout.
  const onLayout = (e: NativeSyntheticEvent<TextLayoutEventData>) => {
    if (e.nativeEvent.lines.length > lines) setOverflows(true);
  };

  const clamped = overflows && !expanded;
  return (
    <View>
      <Text
        key={children}
        className={className}
        numberOfLines={clamped ? lines : undefined}
        onTextLayout={overflows ? undefined : onLayout}
      >
        {children}
      </Text>
      {overflows ? (
        <ReadMoreButton
          className="mt-0.5"
          expanded={onReadMore ? undefined : expanded}
          onPress={onReadMore ?? (() => setExpanded((v) => !v))}
        />
      ) : null}
    </View>
  );
};
