import { Text, type TextProps } from 'react-native';

/**
 * Text on a share card: never scaled with the phone's font size, since the
 * card is a fixed-size image a larger font would overflow.
 */
export const CardText = (props: TextProps) => <Text {...props} allowFontScaling={false} />;
