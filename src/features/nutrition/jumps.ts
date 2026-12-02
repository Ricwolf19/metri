import type { JumpItem } from '@/components/ui/section-jump';

/**
 * The Nutrition tab's jump row, in page order: the day, what sets its
 * targets, the diary in and out, and the week's reports last. Each id is the
 * `anchor` of its section's heading.
 */
export const NUTRITION_JUMPS: readonly JumpItem[] = [
  { id: 'today', label: 'diary.today' },
  { id: 'phase', label: 'nutrition.phaseSection' },
  { id: 'foodData', label: 'jump.foodData' },
  { id: 'reports', label: 'reports.title' },
];

/** With no phase running the start card leads the tab and the phase's section is not drawn. */
export const NUTRITION_JUMPS_NO_PHASE: readonly JumpItem[] = NUTRITION_JUMPS.filter(
  (j) => j.id !== 'phase',
);
