import type { ComponentType } from 'react';

import { AnalyticsSection } from './components/AnalyticsSection';
import { BodySection } from './components/BodySection';
import { CalendarSection } from './components/CalendarSection';
import { ExerciseTrendsSection } from './components/ExerciseTrendsSection';
import { HealthSection } from './components/HealthSection';

export type MetricsSection = { id: string; Component: ComponentType };

/**
 * The Metrics tab, top to bottom: the screen renders this list and owns no
 * content. The order is fixed (owner's call, 2026-12-01: a simpler tab that
 * reads the same on every phone): the calendar first, with the way into the
 * timeline under it (owner's call, 2026-12-03: moved from Home), where the work
 * landed (the body map, with this week's sets per muscle right under it), what
 * each lift did, the body (the weigh-in and the check-in at its head), and the
 * phone's activity and sleep last. An id is only a React key — nothing persists it.
 */
export const METRICS_SECTIONS: readonly MetricsSection[] = [
  { id: 'calendar', Component: CalendarSection },
  { id: 'analytics', Component: AnalyticsSection },
  { id: 'exerciseTrends', Component: ExerciseTrendsSection },
  { id: 'body', Component: BodySection },
  { id: 'health', Component: HealthSection },
];
