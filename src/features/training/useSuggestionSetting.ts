import { useMMKVString } from 'react-native-mmkv';

import { parseJsonArray } from '@/lib/safe-json';
import { SettingKeys, storage } from '@/lib/storage';

import { suggestionEnabled, suggestionOffered } from './set-suggestion';

/** The program ids switched on, as stored; a value an older build or a bad write left reads as none. */
const switchedOn = (raw: string | undefined): string[] =>
  parseJsonArray<unknown>(raw, []).filter((id): id is string => typeof id === 'string');

/**
 * The set suggestion's switch for the program `templateId` (a template id: an
 * enrolled copy keeps its template's), reactive: the program screen writes it
 * while a session of that program may be open under it. `offered` on a custom
 * program only (`suggestionOffered`), and off there until the lifter turns it
 * on. A device setting, like the prefill.
 */
export const useSuggestionSetting = (templateId: string | null | undefined) => {
  const [raw] = useMMKVString(SettingKeys.setSuggestion, storage);
  return {
    offered: suggestionOffered(templateId),
    enabled: suggestionEnabled(switchedOn(raw), templateId),
    setEnabled: (next: boolean) => {
      if (!templateId || !suggestionOffered(templateId)) return;
      // Read at the write, not from the render: another program's switch may have moved since.
      const others = switchedOn(storage.getString(SettingKeys.setSuggestion)).filter(
        (id) => id !== templateId,
      );
      storage.set(
        SettingKeys.setSuggestion,
        JSON.stringify(next ? [...others, templateId] : others),
      );
    },
  };
};
