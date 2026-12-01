import type { ComponentType } from 'react';

import { AnalyticsSection } from './components/AnalyticsSection';
import { BodySection } from './components/BodySection';
import { ExerciseTrendsSection } from './components/ExerciseTrendsSection';
import { HealthSection } from './components/HealthSection';

export type MetricsSection = { id: string; Component: ComponentType };

/**
 * The Metrics tab, top to bottom: the screen renders this list and owns no
 * content. The order is fixed (owner's call, 2026-12-01: a simpler tab that
 * reads the same on every phone): where the work landed (the body map, with
 * this week's sets per muscle right under it), what each lift did, the body,
 * and the phone's activity and sleep last. An id is only a React key — nothing
 * persists it.
 */
export const METRICS_SECTIONS: readonly MetricsSection[] = [
  { id: 'analytics', Component: AnalyticsSection },
  { id: 'exerciseTrends', Component: ExerciseTrendsSection },
  { id: 'body', Component: BodySection },
  { id: 'health', Component: HealthSection },
];
