export type BiologicalSex = 'female' | 'male' | 'unspecified';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active';

export type SimulationDurationWeeks = 4 | 8 | 12 | 16 | 24;

export type ScenarioId = 'baseline' | 'lifestyle' | 'glp1' | 'combined';

export type BmiCategory = 'Underweight' | 'Normal weight' | 'Overweight' | 'Obesity';

export interface Glp1Classification {
  bmi: number;
  category: BmiCategory;
  isObesityRuleMet: boolean;
  statusHeading: string;
  recommendation: string;
  disclaimer: string;
}

export type AvatarViewMode = 'current' | 'overlay' | 'split';

export interface PatientProfile {
  age: number;
  heightCm: number;
  weightKg: number;
  sex: BiologicalSex;
  activityLevel: ActivityLevel;
  fastingGlucoseMgDl: number;
  hba1cPct: number;
  systolicBp: number;
  diastolicBp: number;
  totalCholesterolMgDl: number;
}

export interface ValidationErrors {
  age?: string;
  heightCm?: string;
  weightKg?: string;
  fastingGlucoseMgDl?: string;
  hba1cPct?: string;
  systolicBp?: string;
  diastolicBp?: string;
  totalCholesterolMgDl?: string;
}

export interface ModelAssumptions {
  /** Maximum illustrative plateau weight shift (%) over 24 weeks before individual factor */
  maxWeightShiftPct: number;
  /** Individual biological response multiplier: 0 = neutral/no change, 1 = standard illustrative model */
  individualResponseFactor: number;
  /** Illustrative fasting glucose shift (mg/dL per 1% weight change when elevated) */
  glucoseSensitivityPerPct: number;
  /** Illustrative HbA1c shift (% points per 1% weight change when elevated) */
  hba1cSensitivityPerPct: number;
  /** Illustrative systolic BP shift (mmHg per 1% weight change when elevated) */
  systolicSensitivityPerPct: number;
  /** Illustrative total cholesterol shift (mg/dL per 1% weight change when elevated) */
  cholesterolSensitivityPerPct: number;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  name: string;
  shortLabel: string;
  summary: string;
  mechanismNote: string;
  accentColor: string;
  defaultAssumptions: ModelAssumptions;
}

export interface TimelinePoint {
  week: number;
  label: string;
  weightKg: number;
  baselineWeightKg: number;
  weightChangeKg: number;
  weightChangePct: number;
  bmi: number;
  baselineBmi: number;
  bmiChange: number;
  bmiCategory: BmiCategory;
  fastingGlucoseMgDl: number;
  baselineGlucoseMgDl: number;
  hba1cPct: number;
  baselineHba1cPct: number;
  systolicBp: number;
  diastolicBp: number;
  totalCholesterolMgDl: number;
  baselineCholesterolMgDl: number;
}
