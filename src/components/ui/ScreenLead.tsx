import { Text } from 'react-native';

import { LEAD_TEXT } from './typography';

/**
 * A nested screen's lead line: the sentence that says what the page is for or
 * how it works ("Drag to reorder…"), as its first block. The title lives in
 * the top bar (`TopBar`), whose one-line subtitle would cut a sentence off;
 * here it runs full width, wraps, and scrolls away with the content.
 */
export const ScreenLead = ({ text }: { text: string }) => (
  <Text className={`mb-5 ${LEAD_TEXT}`}>{text}</Text>
);
