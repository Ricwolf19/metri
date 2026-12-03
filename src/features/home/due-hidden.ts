import { storage } from '@/lib/storage';

/**
 * The day Home's due banner was hidden ('YYYY-MM-DD'): hidden that day only, so
 * the next day asks again (owner's call, 2026-12-03: never put away for good).
 * Device-only, like every reading aid.
 */
const KEY = 'home.dueHiddenOn';

export const dueHiddenOn = (): string => storage.getString(KEY) ?? '';

export const hideDueFor = (day: string): void => storage.set(KEY, day);
