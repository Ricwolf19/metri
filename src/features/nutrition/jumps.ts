import type { JumpItem } from '@/components/ui/section-jump';

/**
 * The Nutrition tab's jump row, in page order: the day, what sets its
 * targets, the week's reports, and the diary in and out last (its one row,
 * owner's call 2026-12-03). Each id is the `anchor` of its section's heading
 * (the data row carries its own).
 */
export const NUTRITION_JUMPS: readonly JumpItem[] = [
  { id: 'today', label: 'diary.today' },
  { id: 'phase', label: 'nutrition.phaseSection' },
  { id: 'reports', label: 'reports.title' },
  { id: 'foodData', label: 'jump.foodData' },
];

/** With no phase running the start card leads the tab and the phase's section is not drawn. */
export const NUTRITION_JUMPS_NO_PHASE: readonly JumpItem[] = NUTRITION_JUMPS.filter(
  (j) => j.id !== 'phase',
);
