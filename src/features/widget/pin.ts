import { requestPinWidget } from 'react-native-android-widget';

/**
 * Asks the launcher to pin the Metri widget. False when it cannot be done from
 * the app (a launcher without programmatic pinning): the caller then explains
 * the long-press way instead of leaving a dead button.
 */
export const pinWidget = (): Promise<boolean> =>
  requestPinWidget({ widgetName: 'Metri' }).catch(() => false);
