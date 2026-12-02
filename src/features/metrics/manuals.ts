import type { Manual } from '@/features/manuals/types';

/** The Metrics tab's manuals, one per section that takes reading (`ManualButton`). */
export const METRICS_MANUALS = {
  bodyMap: {
    title: 'stats.bodyMap',
    what: 'manual.metrics.bodyMap.what',
    how: 'manual.metrics.bodyMap.how',
    read: [
      'manual.metrics.bodyMap.read1',
      'manual.metrics.bodyMap.read2',
      'manual.metrics.bodyMap.read3',
      'manual.metrics.bodyMap.read4',
    ],
    act: 'manual.metrics.bodyMap.act',
    docId: 'volume-frequency',
  },
  weekSets: {
    title: 'metrics.weekSets',
    what: 'manual.metrics.weekSets.what',
    how: 'manual.metrics.weekSets.how',
    read: [
      'manual.metrics.weekSets.read1',
      'manual.metrics.weekSets.read2',
      'manual.metrics.weekSets.read3',
      'manual.metrics.weekSets.read4',
    ],
    act: 'manual.metrics.weekSets.act',
    docId: 'volume-frequency',
  },
  trends: {
    title: 'metrics.trends',
    what: 'manual.metrics.trends.what',
    how: 'manual.metrics.trends.how',
    read: [
      'manual.metrics.trends.read1',
      'manual.metrics.trends.read2',
      'manual.metrics.trends.read3',
    ],
    act: 'manual.metrics.trends.act',
    docId: 'records-and-suggestions',
  },
  body: {
    title: 'metrics.sectionBody',
    what: 'manual.metrics.body.what',
    how: 'manual.metrics.body.how',
    read: [
      'manual.metrics.body.read1',
      'manual.metrics.body.read2',
      'manual.metrics.body.read3',
      'manual.metrics.body.read4',
    ],
    act: 'manual.metrics.body.act',
    docId: 'reading-your-numbers',
  },
  health: {
    title: 'metrics.sectionHealth',
    what: 'manual.metrics.health.what',
    how: 'manual.metrics.health.how',
    read: [
      'manual.metrics.health.read1',
      'manual.metrics.health.read2',
      'manual.metrics.health.read3',
    ],
    act: 'manual.metrics.health.act',
    docId: 'cardio-and-neat',
  },
} as const satisfies Record<string, Manual>;
