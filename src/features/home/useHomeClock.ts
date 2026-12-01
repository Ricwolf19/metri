import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { formatYmd } from '@/lib/date';

/**
 * Today's 'YYYY-MM-DD' and the hour, re-read whenever Home comes into view AND
 * whenever the app comes back to the foreground. Home is the tab the app opens
 * on and stays mounted (`lazy: false`, frozen when blurred), so a phone left
 * on it overnight returns without a focus event: read on focus alone, the
 * food card showed yesterday's totals and the evening nudge never came.
 */
export const useHomeClock = (): { today: string; hour: number } => {
  const [today, setToday] = useState(() => formatYmd(new Date()));
  const [hour, setHour] = useState(() => new Date().getHours());

  const refresh = useCallback(() => {
    const now = new Date();
    setToday(formatYmd(now));
    setHour(now.getHours());
  }, []);
  useFocusEffect(refresh);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return { today, hour };
};
