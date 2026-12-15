import React from 'react';
import { ArrowRight, ArrowDownRight, FileDown, GitCompare, Minus } from 'lucide-react';
import { PatientProfile, ScenarioId, TimelinePoint } from '../types/simulation';
import {
  ACTIVITY_LABELS,
  getGlp1BmiClassification,
  SCENARIOS,
} from '../utils/simulationEngine';
import { downloadBmiPdfReport } from '../utils/pdfReport';

interface BeforeAfterComparisonProps {
  profile: PatientProfile;
  timeline: TimelinePoint[];
  currentWeek: number;
  scenarioId: ScenarioId;
}

interface ComparisonRow {
  label: string;
  before: string;
  after: string;
  deltaText: string;
  changed: boolean;
  note: string;
}

export const BeforeAfterComparison: React.FC<BeforeAfterComparisonProps> = ({
  profile,
  timeline,
  currentWeek,
  scenarioId,
}) => {
  const startPoint = timeline[0];
  const endPoint = timeline[Math.min(currentWeek, timeline.length - 1)] ?? startPoint;
  const scenario = SCENARIOS[scenarioId];
  const baselineClassification = getGlp1BmiClassification(startPoint.bmi);

  const rows: ComparisonRow[] = [
    {
      label: 'Body Weight',
      before: `${startPoint.weightKg.toFixed(1)} kg`,
      after: `${endPoint.weightKg.toFixed(1)} kg`,
      deltaText:
        Math.abs(endPoint.weightChangeKg) < 0.05
          ? 'No change (0.0 kg)'
          : `${endPoint.weightChangeKg.toFixed(1)} kg (${endPoint.weightChangePct.toFixed(1)}%)`,
      changed: Math.abs(endPoint.weightChangeKg) >= 0.05,
      note:
        Math.abs(endPoint.weightChangeKg) < 0.05
          ? 'Weight remained stable at baseline.'
          : 'Reflects cumulative hypothetical energy balance & satiety curve.',
    },
    {
      label: 'Body Mass Index (BMI)',
      before: `${startPoint.bmi.toFixed(1)} (${startPoint.bmiCategory})`,
      after: `${endPoint.bmi.toFixed(1)} (${endPoint.bmiCategory})`,
      deltaText:
        Math.abs(endPoint.bmiChange) < 0.05
          ? 'No change (0.0 pts)'
          : `${endPoint.bmiChange.toFixed(1)} kg/m²`,
      changed: Math.abs(endPoint.bmiChange) >= 0.05,
      note:
        startPoint.bmiCategory !== endPoint.bmiCategory
          ? `Category shifted from ${startPoint.bmiCategory} to ${endPoint.bmiCategory}.`
          : 'Calculated from current simulated weight and fixed height.',
    },
    {
      label: 'Fasting Blood Glucose',
      before: `${startPoint.baselineGlucoseMgDl} mg/dL`,
      after: `${endPoint.fastingGlucoseMgDl} mg/dL`,
      deltaText:
        endPoint.fastingGlucoseMgDl === startPoint.baselineGlucoseMgDl
          ? 'No change (0 mg/dL)'
          : `${endPoint.fastingGlucoseMgDl - startPoint.baselineGlucoseMgDl} mg/dL`,
      changed: endPoint.fastingGlucoseMgDl !== startPoint.baselineGlucoseMgDl,
      note:
        endPoint.fastingGlucoseMgDl === startPoint.baselineGlucoseMgDl
          ? 'Remained neutral (either baseline scenario, 0× response, or already optimal).'
          : 'Illustrative improvement in insulin-mediated glucose clearance.',
    },
    {
      label: 'HbA1c (2–3 Month Avg)',
      before: `${startPoint.baselineHba1cPct.toFixed(1)}%`,
      after: `${endPoint.hba1cPct.toFixed(1)}%`,
      deltaText:
        Math.abs(endPoint.hba1cPct - startPoint.baselineHba1cPct) < 0.05
          ? 'No change (0.0%)'
          : `${(endPoint.hba1cPct - startPoint.baselineHba1cPct).toFixed(1)}% points`,
      changed: Math.abs(endPoint.hba1cPct - startPoint.baselineHba1cPct) >= 0.05,
      note: 'Models gradual physiological lag behind fasting glucose trends.',
    },
    {
      label: 'Blood Pressure',
      before: `${startPoint.systolicBp}/${startPoint.diastolicBp} mmHg`,
      after: `${endPoint.systolicBp}/${endPoint.diastolicBp} mmHg`,
      deltaText:
        endPoint.systolicBp === startPoint.systolicBp &&
        endPoint.diastolicBp === startPoint.diastolicBp
          ? 'No change (0 mmHg)'
          : `${endPoint.systolicBp - startPoint.systolicBp}/${endPoint.diastolicBp - startPoint.diastolicBp} mmHg`,
      changed:
        endPoint.systolicBp !== startPoint.systolicBp ||
        endPoint.diastolicBp !== startPoint.diastolicBp,
      note: 'Models vascular workload responsiveness when baseline BP is elevated.',
    },
    {
      label: 'Total Cholesterol',
      before: `${startPoint.baselineCholesterolMgDl} mg/dL`,
      after: `${endPoint.totalCholesterolMgDl} mg/dL`,
      deltaText:
        endPoint.totalCholesterolMgDl === startPoint.baselineCholesterolMgDl
          ? 'No change (0 mg/dL)'
          : `${endPoint.totalCholesterolMgDl - startPoint.baselineCholesterolMgDl} mg/dL`,
      changed: endPoint.totalCholesterolMgDl !== startPoint.baselineCholesterolMgDl,
      note: 'Illustrative shift in circulating total lipid load.',
    },
  ];

  const sexLabel =
    profile.sex === 'female'
      ? 'Female'
      : profile.sex === 'male'
      ? 'Male'
      : 'Not specified';

  return (
    <section id="comparison" aria-label="Before and After Comparison" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-purple-700">Side-by-Side Assessment</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-0.5 flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-purple-600 shrink-0" aria-hidden="true" />
            <span>Before &amp; After Simulation Comparison</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Comparing the virtual patient&apos;s Week 0 baseline against the illustrative Week {currentWeek} state under {scenario.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadBmiPdfReport(profile)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Download PDF BMI Report</span>
        </button>
      </div>

      {/* Educational BMI Classification Strip */}
      <div
        className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
          baselineClassification.isObesityRuleMet
            ? 'bg-purple-50 border-purple-200 text-purple-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div>
          <span className="font-semibold">
            Baseline BMI Classification ({baselineClassification.category}):
          </span>{' '}
          <span>{baselineClassification.recommendation}</span>
        </div>
        <span className="text-xs opacity-80 shrink-0 font-mono-tabular">
          BMI {baselineClassification.bmi.toFixed(1)} kg/m²
        </span>
      </div>

      {/* Side-by-Side Summary Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* BEFORE PANEL */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-xs font-medium text-slate-500">Week 0 · Starting State</span>
              <h3 className="text-lg font-bold text-slate-900">Before Simulation</h3>
            </div>
            <span className="text-xs font-mono-tabular text-slate-600">
              {profile.age} yrs · {Math.round(profile.heightCm)} cm · {sexLabel}
            </span>
          </div>

          <p className="text-xs text-slate-600 mt-3 mb-4">
            Activity Level: <span className="font-medium text-slate-800">{ACTIVITY_LABELS[profile.activityLevel]}</span>
          </p>

          <dl className="divide-y divide-slate-100 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">{row.label}</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">{row.before}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* AFTER PANEL */}
        <div className="rounded-xl border border-blue-200 bg-white p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-xs font-medium text-blue-700">
                Week {currentWeek} · {scenario.shortLabel}
              </span>
              <h3 className="text-lg font-bold text-slate-900">After Simulation (Hypothetical)</h3>
            </div>
            <span className="text-xs font-mono-tabular text-blue-700">
              {profile.age} yrs · {Math.round(profile.heightCm)} cm · {sexLabel}
            </span>
          </div>

          <p className="text-xs text-slate-600 mt-3 mb-4">
            Scenario modeled: <span className="font-medium text-slate-800">{scenario.name}</span>
          </p>

          <dl className="divide-y divide-slate-100 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">{row.label}</dt>
                <dd className="text-right">
                  <span className="font-mono-tabular font-semibold text-slate-900 block">
                    {row.after}
                  </span>
                  <span
                    className={`text-xs inline-flex items-center gap-1 font-mono-tabular ${
                      row.changed ? 'text-blue-700 font-medium' : 'text-slate-500'
                    }`}
                  >
                    {row.changed ? (
                      <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{row.deltaText}</span>
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Plain-Language Visual Change Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          What Changed &amp; Why (Visual Indicators)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map((row) => (
            <div key={row.label} className="rounded-lg bg-slate-50 border border-slate-100 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                <span>{row.label}</span>
                <span className={row.changed ? 'text-blue-700' : 'text-slate-500'}>
                  {row.changed ? 'Shifted' : 'Neutral'}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs font-mono-tabular text-slate-700">
                <span>{row.before}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span className="font-semibold text-slate-900">{row.after}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{row.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
