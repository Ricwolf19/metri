import { useSyncExternalStore } from 'react';

/**
 * Where the chrome at the top of the screen in focus ends, under the status
 * bar: the height of its top bar, or 0 on a screen that has none — a tab,
 * whose navigation is the docked bar at the bottom. Toasts drop in from there
 * (`ToastProvider`): ONE rule for every screen, never a constant guessed for a
 * floating pill (the old `HEADER_PILL_BOTTOM` left a toast hanging 60 dp
 * below the status bar on a tab that no longer has a bar there).
 *
 * A bar claims the anchor while its screen is in focus (`TopBarFrame`) and
 * releases it on blur. A release clears only its OWN claim: pushing a screen
 * over another can deliver the new screen's focus before the old one's blur,
 * and that late blur must not undo the bar now on top.
 */
type Claim = { height: number };

let current: Claim | null = null;
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

/** Hold the anchor at `height`; returns the release. */
export const claimTopBar = (height: number): (() => void) => {
  const claim: Claim = { height };
  current = claim;
  emit();
  return () => {
    if (current !== claim) return;
    current = null;
    emit();
  };
};

/** The focused screen's top bar height, 0 when it draws none. */
export const topBarHeight = (): number => current?.height ?? 0;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** `topBarHeight`, re-rendering when the screen in focus changes it. */
export const useTopBarHeight = (): number =>
  useSyncExternalStore(subscribe, topBarHeight, topBarHeight);
