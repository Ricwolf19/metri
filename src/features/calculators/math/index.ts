/**
 * Pure calculation logic for the 17 calculators — no framework or i18n deps so
 * it can be shared/tested anywhere. Mirrors metrifitness.com's lib/calculations. All
 * inputs metric (kg, cm, years); callers handle units and labels.
 */

export {
  type ActivityLevel,
  type BmrFormula,
  type Goal,
  type OneRmFormula,
  type Sex,
} from './shared';

export {
  PLATE_SETS,
  type PlateRack,
  RM_PERCENTAGES,
  dotsScore,
  oneRm,
  plateLoad,
} from './strength';

export {
  ACTIVITY_METS,
  bmr,
  calorieDeficit,
  caloriesBurned,
  macroTargets,
  proteinTarget,
  tdee,
} from './energy';

export {
  bmi,
  bmiCategory,
  bodyFatCategory,
  bodyFatNavy,
  ffmi,
  ffmiBand,
  healthyWeightRange,
  idealWeight,
  leanMass,
  waistToHeight,
  whtrBand,
} from './body';

export { HR_ZONES, heartRateZones, hydration } from './cardio';
export { KG_PER_LB, kgToLb, lbToKg } from './units';
