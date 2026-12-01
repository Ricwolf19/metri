import type { ComponentType } from 'react';

import { AnalyticsSection } from './components/AnalyticsSection';
import { BodySection } from './components/BodySection';
import { ConsistencySection } from './components/ConsistencySection';
import { ExerciseHistorySection } from './components/ExerciseHistorySection';
import { ExerciseTrendsSection } from './components/ExerciseTrendsSection';
import { HealthSection } from './components/HealthSection';
import { PhotosSection } from './components/PhotosSection';
import { SummarySection } from './components/SummarySection';

export type MetricsSection = { id: string; Component: ComponentType };

/**
 * The Metrics tab, top to bottom: the screen renders this list and owns no
 * content. The order is fixed (owner's call, 2026-12-01: a simpler tab that
 * reads the same on every phone), so an id is only a React key — nothing
 * persists it.
 */
export const METRICS_SECTIONS: readonly MetricsSection[] = [
  { id: 'body', Component: BodySection },
  { id: 'photos', Component: PhotosSection },
  { id: 'consistency', Component: ConsistencySection },
  { id: 'summary', Component: SummarySection },
  { id: 'health', Component: HealthSection },
  { id: 'analytics', Component: AnalyticsSection },
  { id: 'exercises', Component: ExerciseHistorySection },
  { id: 'exerciseTrends', Component: ExerciseTrendsSection },
];
