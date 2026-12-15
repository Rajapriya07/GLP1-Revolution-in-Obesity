import {
  ActivityLevel,
  BmiCategory,
  Glp1Classification,
  ModelAssumptions,
  PatientProfile,
  ScenarioDefinition,
  ScenarioId,
  SimulationDurationWeeks,
  TimelinePoint,
  ValidationErrors,
} from '../types/simulation';

export const GLP1_BMI_DISCLAIMER =
  'This is an educational BMI-based classification, not a medical diagnosis or prescription recommendation. Actual GLP-1 treatment decisions require individual medical assessment.';

export const DEFAULT_PATIENT_PROFILE: PatientProfile = {
  age: 42,
  heightCm: 168,
  weightKg: 98,
  sex: 'female',
  activityLevel: 'light',
  fastingGlucoseMgDl: 118,
  hba1cPct: 6.4,
  systolicBp: 136,
  diastolicBp: 86,
  totalCholesterolMgDl: 224,
};

export const DURATION_OPTIONS: SimulationDurationWeeks[] = [4, 8, 12, 16, 24];

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentary (minimal structured exercise)',
  light: 'Lightly Active (1–2 light sessions/week)',
  moderate: 'Moderately Active (3–4 sessions/week)',
  very_active: 'Very Active (5+ vigorous sessions/week)',
};

export const ACTIVITY_MODIFIERS: Record<ActivityLevel, number> = {
  sedentary: 0.9,
  light: 0.98,
  moderate: 1.06,
  very_active: 1.12,
};

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  baseline: {
    id: 'baseline',
    name: 'Baseline (No Simulated Change)',
    shortLabel: 'Baseline',
    summary:
      'Models a neutral steady-state reference trajectory with no new lifestyle or GLP-1-based intervention.',
    mechanismNote:
      'Used as the control reference to compare hypothetical interventions against an unchanged baseline.',
    accentColor: '#64748B',
    defaultAssumptions: {
      maxWeightShiftPct: 0,
      individualResponseFactor: 0,
      glucoseSensitivityPerPct: 0,
      hba1cSensitivityPerPct: 0,
      systolicSensitivityPerPct: 0,
      cholesterolSensitivityPerPct: 0,
    },
  },
  lifestyle: {
    id: 'lifestyle',
    name: 'Lifestyle Intervention',
    shortLabel: 'Lifestyle',
    summary:
      'Illustrative model exploring structured nutrition adjustments, sustainable calorie balance, and progressive physical activity.',
    mechanismNote:
      'Models gradual energy-balance changes coupled with physical activity sensitivity. Response varies widely across individuals.',
    accentColor: '#0891B2',
    defaultAssumptions: {
      maxWeightShiftPct: 6.0,
      individualResponseFactor: 1.0,
      glucoseSensitivityPerPct: 1.4,
      hba1cSensitivityPerPct: 0.055,
      systolicSensitivityPerPct: 0.9,
      cholesterolSensitivityPerPct: 1.8,
    },
  },
  glp1: {
    id: 'glp1',
    name: 'GLP-1-Based Treatment Scenario',
    shortLabel: 'GLP-1 Scenario',
    summary:
      'Educational model illustrating how GLP-1 receptor signaling pathways can support appetite regulation, satiety, and glucose-dependent insulin dynamics.',
    mechanismNote:
      'Hypothetical educational curve with adjustable biological response factor (can be set to 0 for a non-response/neutral outcome). Not a dosing guide.',
    accentColor: '#2563EB',
    defaultAssumptions: {
      maxWeightShiftPct: 11.5,
      individualResponseFactor: 1.0,
      glucoseSensitivityPerPct: 2.0,
      hba1cSensitivityPerPct: 0.085,
      systolicSensitivityPerPct: 0.85,
      cholesterolSensitivityPerPct: 1.9,
    },
  },
  combined: {
    id: 'combined',
    name: 'Combined Lifestyle & GLP-1 Scenario',
    shortLabel: 'Combined',
    summary:
      'Hypothetical model combining structured lifestyle habits with GLP-1 pathway support for holistic metabolic exploration.',
    mechanismNote:
      'Models complementary satiety signaling and muscular/metabolic conditioning. Adjustable assumptions allow testing neutral or modest responses.',
    accentColor: '#7C3AED',
    defaultAssumptions: {
      maxWeightShiftPct: 14.5,
      individualResponseFactor: 1.0,
      glucoseSensitivityPerPct: 2.2,
      hba1cSensitivityPerPct: 0.095,
      systolicSensitivityPerPct: 1.05,
      cholesterolSensitivityPerPct: 2.2,
    },
  },
};

export const PROFILE_BOUNDS = {
  age: { min: 18, max: 85, label: 'Age' },
  heightCm: { min: 140, max: 210, label: 'Height' },
  weightKg: { min: 40, max: 200, label: 'Starting body weight' },
  fastingGlucoseMgDl: { min: 70, max: 260, label: 'Fasting blood glucose' },
  hba1cPct: { min: 4.5, max: 12.0, label: 'HbA1c' },
  systolicBp: { min: 90, max: 190, label: 'Systolic blood pressure' },
  diastolicBp: { min: 55, max: 120, label: 'Diastolic blood pressure' },
  totalCholesterolMgDl: { min: 120, max: 350, label: 'Total cholesterol' },
} as const;

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || heightCm <= 0) {
    return 0;
  }
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obesity';
}

export function getGlp1BmiClassification(bmi: number): Glp1Classification {
  const category = getBmiCategory(bmi);

  if (bmi < 18.5) {
    return {
      bmi,
      category,
      isObesityRuleMet: false,
      statusHeading: 'GLP-1 is NOT REQUIRED',
      recommendation: 'GLP-1 is NOT REQUIRED. The patient is classified as underweight.',
      disclaimer: GLP1_BMI_DISCLAIMER,
    };
  }

  if (bmi < 25) {
    return {
      bmi,
      category,
      isObesityRuleMet: false,
      statusHeading: 'GLP-1 is NOT REQUIRED',
      recommendation: 'GLP-1 is NOT REQUIRED. The patient is within the normal BMI range.',
      disclaimer: GLP1_BMI_DISCLAIMER,
    };
  }

  if (bmi < 30) {
    return {
      bmi,
      category,
      isObesityRuleMet: false,
      statusHeading: 'GLP-1 is NOT REQUIRED',
      recommendation:
        "GLP-1 is NOT REQUIRED under this project's obesity-only rule. The patient is classified as overweight.",
      disclaimer: GLP1_BMI_DISCLAIMER,
    };
  }

  return {
    bmi,
    category,
    isObesityRuleMet: true,
    statusHeading: 'Further Medical Evaluation',
    recommendation:
      'GLP-1 treatment may be considered for further medical evaluation. The patient is classified as having obesity.',
    disclaimer: GLP1_BMI_DISCLAIMER,
  };
}

export function validateProfile(profile: PatientProfile): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!Number.isFinite(profile.age) || profile.age < PROFILE_BOUNDS.age.min || profile.age > PROFILE_BOUNDS.age.max) {
    errors.age = `Enter an age between ${PROFILE_BOUNDS.age.min} and ${PROFILE_BOUNDS.age.max} years.`;
  }
  if (!Number.isFinite(profile.heightCm) || profile.heightCm < PROFILE_BOUNDS.heightCm.min || profile.heightCm > PROFILE_BOUNDS.heightCm.max) {
    errors.heightCm = `Enter a height between ${PROFILE_BOUNDS.heightCm.min} and ${PROFILE_BOUNDS.heightCm.max} cm.`;
  }
  if (!Number.isFinite(profile.weightKg) || profile.weightKg < PROFILE_BOUNDS.weightKg.min || profile.weightKg > PROFILE_BOUNDS.weightKg.max) {
    errors.weightKg = `Enter a body weight between ${PROFILE_BOUNDS.weightKg.min} and ${PROFILE_BOUNDS.weightKg.max} kg.`;
  }
  if (
    !Number.isFinite(profile.fastingGlucoseMgDl) ||
    profile.fastingGlucoseMgDl < PROFILE_BOUNDS.fastingGlucoseMgDl.min ||
    profile.fastingGlucoseMgDl > PROFILE_BOUNDS.fastingGlucoseMgDl.max
  ) {
    errors.fastingGlucoseMgDl = `Enter fasting glucose between ${PROFILE_BOUNDS.fastingGlucoseMgDl.min} and ${PROFILE_BOUNDS.fastingGlucoseMgDl.max} mg/dL.`;
  }
  if (!Number.isFinite(profile.hba1cPct) || profile.hba1cPct < PROFILE_BOUNDS.hba1cPct.min || profile.hba1cPct > PROFILE_BOUNDS.hba1cPct.max) {
    errors.hba1cPct = `Enter HbA1c between ${PROFILE_BOUNDS.hba1cPct.min}% and ${PROFILE_BOUNDS.hba1cPct.max}%.`;
  }
  if (!Number.isFinite(profile.systolicBp) || profile.systolicBp < PROFILE_BOUNDS.systolicBp.min || profile.systolicBp > PROFILE_BOUNDS.systolicBp.max) {
    errors.systolicBp = `Enter systolic BP between ${PROFILE_BOUNDS.systolicBp.min} and ${PROFILE_BOUNDS.systolicBp.max} mmHg.`;
  }
  if (
    !Number.isFinite(profile.diastolicBp) ||
    profile.diastolicBp < PROFILE_BOUNDS.diastolicBp.min ||
    profile.diastolicBp > PROFILE_BOUNDS.diastolicBp.max
  ) {
    errors.diastolicBp = `Enter diastolic BP between ${PROFILE_BOUNDS.diastolicBp.min} and ${PROFILE_BOUNDS.diastolicBp.max} mmHg.`;
  } else if (profile.diastolicBp >= profile.systolicBp) {
    errors.diastolicBp = 'Diastolic blood pressure must be lower than systolic blood pressure.';
  }
  if (
    !Number.isFinite(profile.totalCholesterolMgDl) ||
    profile.totalCholesterolMgDl < PROFILE_BOUNDS.totalCholesterolMgDl.min ||
    profile.totalCholesterolMgDl > PROFILE_BOUNDS.totalCholesterolMgDl.max
  ) {
    errors.totalCholesterolMgDl = `Enter total cholesterol between ${PROFILE_BOUNDS.totalCholesterolMgDl.min} and ${PROFILE_BOUNDS.totalCholesterolMgDl.max} mg/dL.`;
  }

  return errors;
}

/**
 * Transparent mathematical simulation model generating weekly illustrative values.
 *
 * Key properties:
 * 1. Uses a smooth asymptotic curve: f(t) = (1 - exp(-k * t)) / (1 - exp(-k * 24))
 *    so week-24 corresponds to maxWeightShiftPct scaled by activity & individual factor.
 * 2. Protects against unsafe underweight drift: if baseline BMI is below 20, weight change
 *    scales down smoothly toward neutral so underweight profiles are not pushed into deficit.
 * 3. Allows neutral/no-change outcomes whenever individualResponseFactor === 0, scenario === 'baseline',
 *    or baseline metabolic values are already in a low-normal range.
 * 4. HbA1c responds with a physiological 8-week lag behind fasting glucose changes.
 */
export function generateSimulationTimeline(
  profile: PatientProfile,
  scenarioId: ScenarioId,
  durationWeeks: SimulationDurationWeeks,
  assumptions: ModelAssumptions
): TimelinePoint[] {
  const baselineBmi = calculateBmi(profile.weightKg, profile.heightCm);
  const activityMod = ACTIVITY_MODIFIERS[profile.activityLevel];

  // Guardrail for low/normal baseline BMI: avoid unrealistic drops below healthy floor
  const bmiHeadroomFactor =
    baselineBmi <= 18.5
      ? 0
      : baselineBmi < 23
      ? Math.max(0.15, (baselineBmi - 18.5) / 4.5)
      : baselineBmi >= 30
      ? 1.04
      : 0.96;

  // Age subtly softens metabolic rate velocity in older cohorts without blocking change
  const ageRateModifier = profile.age > 65 ? 0.93 : profile.age < 30 ? 1.03 : 1.0;

  // Rate constant k controls how quickly the asymptotic curve approaches plateau
  const k = scenarioId === 'lifestyle' ? 0.085 : 0.105;
  const norm24 = 1 - Math.exp(-k * 24);

  const points: TimelinePoint[] = [];
  const rawWeightChangesPct: number[] = [];

  for (let week = 0; week <= durationWeeks; week++) {
    const progressCurve = week === 0 ? 0 : (1 - Math.exp(-k * week)) / norm24;

    const effectiveMaxPct =
      assumptions.maxWeightShiftPct *
      assumptions.individualResponseFactor *
      activityMod *
      bmiHeadroomFactor *
      ageRateModifier;

    const weightChangePct = -(effectiveMaxPct * progressCurve);
    rawWeightChangesPct.push(weightChangePct);

    const weightKg = Math.max(38, profile.weightKg * (1 + weightChangePct / 100));
    const roundedWeight = Math.round(weightKg * 10) / 10;
    const weightChangeKg = Math.round((roundedWeight - profile.weightKg) * 10) / 10;
    const roundedWeightChangePct = Math.round(((roundedWeight - profile.weightKg) / profile.weightKg) * 1000) / 10;

    const bmi = calculateBmi(roundedWeight, profile.heightCm);
    const bmiChange = Math.round((bmi - baselineBmi) * 10) / 10;

    // Metabolic parameter coupling with physiological floor guards (allows neutral outcomes)
    const absLossPct = Math.abs(weightChangePct);

    // Fasting glucose: only shifts meaningfully when above optimal baseline (86 mg/dL)
    const glucoseExcess = Math.max(0, profile.fastingGlucoseMgDl - 86);
    const glucoseRawDrop =
      glucoseExcess > 0
        ? Math.min(glucoseExcess * 0.72, absLossPct * assumptions.glucoseSensitivityPerPct * (glucoseExcess / 32 + 0.35))
        : 0;
    const fastingGlucoseMgDl = Math.round(profile.fastingGlucoseMgDl - glucoseRawDrop);

    // HbA1c: lags behind glucose over an 8-week physiological integration window
    const windowStart = Math.max(0, week - 8);
    let avgLossPct = 0;
    for (let i = windowStart; i <= week; i++) {
      avgLossPct += Math.abs(rawWeightChangesPct[i]);
    }
    avgLossPct /= week - windowStart + 1;

    const hba1cExcess = Math.max(0, profile.hba1cPct - 5.1);
    const hba1cRawDrop =
      hba1cExcess > 0
        ? Math.min(hba1cExcess * 0.68, avgLossPct * assumptions.hba1cSensitivityPerPct * (hba1cExcess / 1.4 + 0.35))
        : 0;
    const hba1cPct = Math.round((profile.hba1cPct - hba1cRawDrop) * 10) / 10;

    // Blood pressure: shifts only when above optimal resting floor (112/72 mmHg)
    const sysExcess = Math.max(0, profile.systolicBp - 112);
    const diaExcess = Math.max(0, profile.diastolicBp - 72);
    const sysDrop =
      sysExcess > 0 ? Math.min(sysExcess * 0.65, absLossPct * assumptions.systolicSensitivityPerPct) : 0;
    const diaDrop =
      diaExcess > 0 ? Math.min(diaExcess * 0.6, absLossPct * assumptions.systolicSensitivityPerPct * 0.58) : 0;

    const systolicBp = Math.round(profile.systolicBp - sysDrop);
    const diastolicBp = Math.round(profile.diastolicBp - diaDrop);

    // Total cholesterol: shifts gently when above 155 mg/dL
    const cholExcess = Math.max(0, profile.totalCholesterolMgDl - 155);
    const cholDrop =
      cholExcess > 0 ? Math.min(cholExcess * 0.55, absLossPct * assumptions.cholesterolSensitivityPerPct) : 0;
    const totalCholesterolMgDl = Math.round(profile.totalCholesterolMgDl - cholDrop);

    points.push({
      week,
      label: week === 0 ? 'Start' : `Wk ${week}`,
      weightKg: roundedWeight,
      baselineWeightKg: profile.weightKg,
      weightChangeKg,
      weightChangePct: roundedWeightChangePct,
      bmi,
      baselineBmi,
      bmiChange,
      bmiCategory: getBmiCategory(bmi),
      fastingGlucoseMgDl,
      baselineGlucoseMgDl: profile.fastingGlucoseMgDl,
      hba1cPct,
      baselineHba1cPct: profile.hba1cPct,
      systolicBp,
      diastolicBp,
      totalCholesterolMgDl,
      baselineCholesterolMgDl: profile.totalCholesterolMgDl,
    });
  }

  return points;
}
