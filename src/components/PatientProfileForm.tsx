import React from 'react';
import { Play, RefreshCw, RotateCcw, UserCheck } from 'lucide-react';
import {
  ActivityLevel,
  BiologicalSex,
  PatientProfile,
  ValidationErrors,
} from '../types/simulation';
import { ACTIVITY_LABELS, PROFILE_BOUNDS } from '../utils/simulationEngine';
import { InfoTooltip } from './InfoTooltip';
import { BmiCalculatorCard } from './BmiCalculatorCard';

interface PatientProfileFormProps {
  draftProfile: PatientProfile;
  appliedProfile: PatientProfile;
  errors: ValidationErrors;
  hasPendingChanges: boolean;
  onFieldChange: <K extends keyof PatientProfile>(key: K, value: PatientProfile[K]) => void;
  onUpdatePatient: () => void;
  onResetProfile: () => void;
  onStartSimulation: () => void;
}

interface SliderNumberRowProps {
  id: string;
  label: string;
  unit: string;
  explanation: string;
  tooltipTerm: string;
  tooltipBody: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  error?: string;
  onChange: (val: number) => void;
}

const SliderNumberRow: React.FC<SliderNumberRowProps> = ({
  id,
  label,
  unit,
  explanation,
  tooltipTerm,
  tooltipBody,
  value,
  min,
  max,
  step = 1,
  error,
  onChange,
}) => {
  const safeSliderValue = Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : min;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800 flex items-center">
          <span>{label}</span>
          <InfoTooltip term={tooltipTerm} explanation={tooltipBody} />
        </label>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => {
              const parsed = e.target.value === '' ? NaN : Number(e.target.value);
              onChange(parsed);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : `${id}-help`}
            className={`w-20 px-2.5 py-1.5 text-right text-sm font-mono-tabular rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 ${
              error
                ? 'border-rose-400 focus:ring-rose-500/30'
                : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          <span className="text-xs text-slate-500 font-mono-tabular w-11">{unit}</span>
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeSliderValue}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${label} slider`}
        className="w-full clinical-slider"
      />

      <p id={`${id}-help`} className="text-xs text-slate-500 leading-snug">
        {explanation}
      </p>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
};

export const PatientProfileForm: React.FC<PatientProfileFormProps> = ({
  draftProfile,
  errors,
  hasPendingChanges,
  onFieldChange,
  onUpdatePatient,
  onResetProfile,
  onStartSimulation,
}) => {
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className="space-y-4">
      <section
        aria-label="Patient Characteristics"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-cyan-700">Section A · Input Profile</p>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              Patient Characteristics
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Profile</span>
          </button>
        </div>

        <div className="space-y-5 mt-5">
          {/* 1. Age */}
          <SliderNumberRow
            id="patient-age"
            label="1. Age"
            unit="yrs"
            explanation="Adult metabolic baseline shifts gradually with age."
            tooltipTerm="Age"
            tooltipBody="Resting metabolic rate and body composition shift gently across adulthood (valid range: 18–85 years)."
            value={draftProfile.age}
            min={PROFILE_BOUNDS.age.min}
            max={PROFILE_BOUNDS.age.max}
            error={errors.age}
            onChange={(val) => onFieldChange('age', val)}
          />

          {/* 2. Height */}
          <SliderNumberRow
            id="patient-height"
            label="2. Height"
            unit="cm"
            explanation="Used automatically to compute BMI and 3D avatar stature."
            tooltipTerm="Height"
            tooltipBody="Height in centimeters is converted to meters (cm / 100) to calculate Body Mass Index instantly."
            value={draftProfile.heightCm}
            min={PROFILE_BOUNDS.heightCm.min}
            max={PROFILE_BOUNDS.heightCm.max}
            error={errors.heightCm}
            onChange={(val) => onFieldChange('heightCm', val)}
          />

          {/* 3. Starting Body Weight */}
          <SliderNumberRow
            id="patient-weight"
            label="3. Starting Body Weight"
            unit="kg"
            explanation="Baseline weight before starting the hypothetical scenario."
            tooltipTerm="Starting Body Weight"
            tooltipBody="Total body mass in kilograms at Week 0. Adjust this to see instant BMI and 3D silhouette updates."
            value={draftProfile.weightKg}
            min={PROFILE_BOUNDS.weightKg.min}
            max={PROFILE_BOUNDS.weightKg.max}
            step={0.5}
            error={errors.weightKg}
            onChange={(val) => onFieldChange('weightKg', val)}
          />

          {/* 4. Biological Sex */}
          <div className="space-y-1.5">
            <label htmlFor="patient-sex" className="text-sm font-medium text-slate-800 flex items-center">
              <span>4. Biological Sex</span>
              <InfoTooltip
                term="Biological Sex"
                explanation="Shapes average shoulder-to-hip proportions on the 3D avatar. Select 'Prefer not to specify' for a neutral body frame."
              />
            </label>
            <select
              id="patient-sex"
              value={draftProfile.sex}
              onChange={(e) => onFieldChange('sex', e.target.value as BiologicalSex)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="unspecified">Prefer not to specify</option>
            </select>
            <p className="text-xs text-slate-500">
              Adjusts reference anatomical proportions with an optional neutral setting.
            </p>
          </div>

          {/* 5. Physical Activity Level */}
          <div className="space-y-1.5">
            <label htmlFor="patient-activity" className="text-sm font-medium text-slate-800 flex items-center">
              <span>5. Physical Activity Level</span>
              <InfoTooltip
                term="Physical Activity Level"
                explanation="Regular movement supports lean mass, energy expenditure, and insulin sensitivity during lifestyle or combined scenarios."
              />
            </label>
            <select
              id="patient-activity"
              value={draftProfile.activityLevel}
              onChange={(e) => onFieldChange('activityLevel', e.target.value as ActivityLevel)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
                <option key={level} value={level}>
                  {ACTIVITY_LABELS[level]}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              Modulates daily energy demand and metabolic responsiveness.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-5">
            <p className="text-xs font-medium text-slate-500">
              Baseline Metabolic Markers
            </p>

            {/* 6. Baseline Fasting Blood Glucose */}
            <SliderNumberRow
              id="patient-glucose"
              label="6. Fasting Blood Glucose"
              unit="mg/dL"
              explanation="Sugar level in blood after an overnight fast (typical normal < 100 mg/dL)."
              tooltipTerm="Fasting Blood Glucose"
              tooltipBody="Measures blood sugar concentration after at least 8 hours without food. Elevated values suggest reduced insulin sensitivity."
              value={draftProfile.fastingGlucoseMgDl}
              min={PROFILE_BOUNDS.fastingGlucoseMgDl.min}
              max={PROFILE_BOUNDS.fastingGlucoseMgDl.max}
              error={errors.fastingGlucoseMgDl}
              onChange={(val) => onFieldChange('fastingGlucoseMgDl', val)}
            />

            {/* 7. Baseline HbA1c */}
            <SliderNumberRow
              id="patient-hba1c"
              label="7. Baseline HbA1c"
              unit="%"
              explanation="Reflects average blood sugar levels over roughly 2–3 months."
              tooltipTerm="HbA1c (Glycated Hemoglobin)"
              tooltipBody="Shows the percentage of red blood cell hemoglobin attached to glucose, giving a 2–3 month average glycemic picture."
              value={draftProfile.hba1cPct}
              min={PROFILE_BOUNDS.hba1cPct.min}
              max={PROFILE_BOUNDS.hba1cPct.max}
              step={0.1}
              error={errors.hba1cPct}
              onChange={(val) => onFieldChange('hba1cPct', val)}
            />

            {/* 8. Baseline Blood Pressure */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800 flex items-center">
                  <span>8. Blood Pressure (Sys / Dia)</span>
                  <InfoTooltip
                    term="Blood Pressure (mmHg)"
                    explanation="Systolic is peak pressure when the heart contracts; diastolic is resting pressure between beats."
                  />
                </span>
                <span className="text-xs font-mono-tabular text-slate-500">mmHg</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="patient-systolic" className="block text-xs text-slate-500 mb-1">
                    Systolic (top)
                  </label>
                  <input
                    id="patient-systolic"
                    type="number"
                    min={PROFILE_BOUNDS.systolicBp.min}
                    max={PROFILE_BOUNDS.systolicBp.max}
                    value={Number.isFinite(draftProfile.systolicBp) ? draftProfile.systolicBp : ''}
                    onChange={(e) =>
                      onFieldChange('systolicBp', e.target.value === '' ? NaN : Number(e.target.value))
                    }
                    className={`w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 ${
                      errors.systolicBp
                        ? 'border-rose-400 focus:ring-rose-500/30'
                        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                  />
                </div>
                <div>
                  <label htmlFor="patient-diastolic" className="block text-xs text-slate-500 mb-1">
                    Diastolic (bottom)
                  </label>
                  <input
                    id="patient-diastolic"
                    type="number"
                    min={PROFILE_BOUNDS.diastolicBp.min}
                    max={PROFILE_BOUNDS.diastolicBp.max}
                    value={Number.isFinite(draftProfile.diastolicBp) ? draftProfile.diastolicBp : ''}
                    onChange={(e) =>
                      onFieldChange('diastolicBp', e.target.value === '' ? NaN : Number(e.target.value))
                    }
                    className={`w-full px-3 py-1.5 text-sm font-mono-tabular rounded-lg border bg-white text-slate-900 focus:outline-none focus:ring-2 ${
                      errors.diastolicBp
                        ? 'border-rose-400 focus:ring-rose-500/30'
                        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Force exerted on arterial walls; weight shifts can ease vascular load.
              </p>
              {(errors.systolicBp || errors.diastolicBp) && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {errors.systolicBp || errors.diastolicBp}
                </p>
              )}
            </div>

            {/* 9. Baseline Total Cholesterol */}
            <SliderNumberRow
              id="patient-cholesterol"
              label="9. Total Cholesterol"
              unit="mg/dL"
              explanation="Combined blood lipid measure influenced by diet, metabolism, and genetics."
              tooltipTerm="Total Cholesterol"
              tooltipBody="Sum of cholesterol carried in blood lipoproteins (LDL, HDL, and triglycerides fraction). Optimal screening is generally below 200 mg/dL."
              value={draftProfile.totalCholesterolMgDl}
              min={PROFILE_BOUNDS.totalCholesterolMgDl.min}
              max={PROFILE_BOUNDS.totalCholesterolMgDl.max}
              error={errors.totalCholesterolMgDl}
              onChange={(val) => onFieldChange('totalCholesterolMgDl', val)}
            />
          </div>

          {hasPendingChanges && !hasErrors && (
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
              Profile edits ready. Click <span className="font-semibold">Update Patient</span> to refresh the 3D patient and timeline, or press <span className="font-semibold">Start Simulation</span> directly.
            </div>
          )}

          {hasErrors && (
            <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              Please fix the highlighted values above before updating or starting the simulation.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onUpdatePatient}
              disabled={hasErrors}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <UserCheck className="w-4 h-4 text-cyan-600" aria-hidden="true" />
              <span>Update Patient</span>
            </button>
            <button
              type="button"
              onClick={onStartSimulation}
              disabled={hasErrors}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Start Simulation</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onResetProfile}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Default Sample Patient</span>
          </button>
        </div>
      </section>

      {/* Real-time BMI updates instantly with draft height & weight */}
      <BmiCalculatorCard
        weightKg={draftProfile.weightKg}
        heightCm={draftProfile.heightCm}
        profile={draftProfile}
        label="Real-Time BMI Calculator"
      />
    </div>
  );
};
