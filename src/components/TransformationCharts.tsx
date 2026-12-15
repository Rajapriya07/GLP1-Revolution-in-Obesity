import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { ScenarioId, TimelinePoint } from '../types/simulation';
import { SCENARIOS } from '../utils/simulationEngine';

interface TransformationChartsProps {
  timeline: TimelinePoint[];
  currentWeek: number;
  scenarioId: ScenarioId;
}

export const TransformationCharts: React.FC<TransformationChartsProps> = ({
  timeline,
  currentWeek,
  scenarioId,
}) => {
  const startPoint = timeline[0];
  const currentPoint = timeline[Math.min(currentWeek, timeline.length - 1)] ?? startPoint;
  const activeLabel = currentPoint?.label ?? 'Start';
  const scenario = SCENARIOS[scenarioId];

  // Prepare normalized comparison bar data (Baseline = 100%, Current relative index + raw values)
  const comparisonData = [
    {
      metric: 'Weight (kg)',
      Baseline: startPoint.weightKg,
      Simulated: currentPoint.weightKg,
    },
    {
      metric: 'Glucose (mg/dL)',
      Baseline: startPoint.fastingGlucoseMgDl,
      Simulated: currentPoint.fastingGlucoseMgDl,
    },
    {
      metric: 'Systolic BP (mmHg)',
      Baseline: startPoint.systolicBp,
      Simulated: currentPoint.systolicBp,
    },
    {
      metric: 'Cholesterol (mg/dL)',
      Baseline: startPoint.totalCholesterolMgDl,
      Simulated: currentPoint.totalCholesterolMgDl,
    },
  ];

  const weightMin = Math.floor(Math.min(...timeline.map((p) => p.weightKg)) - 4);
  const weightMax = Math.ceil(Math.max(...timeline.map((p) => p.baselineWeightKg)) + 3);

  const bmiMin = Math.floor(Math.min(...timeline.map((p) => p.bmi), 18) - 2);
  const bmiMax = Math.ceil(Math.max(...timeline.map((p) => p.baselineBmi), 32) + 2);

  const glucoseMin = Math.floor(Math.min(...timeline.map((p) => p.fastingGlucoseMgDl)) - 10);
  const glucoseMax = Math.ceil(Math.max(...timeline.map((p) => p.baselineGlucoseMgDl)) + 10);

  const hba1cMin = Math.max(4, Number((Math.min(...timeline.map((p) => p.hba1cPct)) - 0.5).toFixed(1)));
  const hba1cMax = Number((Math.max(...timeline.map((p) => p.baselineHba1cPct)) + 0.5).toFixed(1));

  return (
    <section id="charts" aria-label="Interactive Simulation Graphs" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">Dynamic Analytics · Week {currentWeek} Highlighted</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-0.5 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-600 shrink-0" aria-hidden="true" />
            <span>Interactive Transformation Graphs</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            All charts update automatically when you edit patient inputs, change scenario, adjust duration, or scrub the timeline.
          </p>
        </div>
        <div className="text-xs text-slate-600 font-mono-tabular">
          Active Scenario: <span className="font-semibold text-slate-900">{scenario.shortLabel}</span> · Start vs Week {currentWeek}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Weight Change Over Time */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">1. Weight Change Over Time</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Start: {startPoint.weightKg.toFixed(1)} kg · Current (Wk {currentWeek}): {currentPoint.weightKg.toFixed(1)} kg
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-blue-700">
              {currentPoint.weightChangeKg > 0 ? '+' : ''}
              {currentPoint.weightChangeKg.toFixed(1)} kg
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  domain={[weightMin, weightMax]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748B' } }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={activeLabel} stroke="#0F172A" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="baselineWeightKg"
                  name="Baseline Reference (kg)"
                  stroke="#94A3B8"
                  strokeDasharray="5 5"
                  dot={false}
                  strokeWidth={1.75}
                />
                <Area
                  type="monotone"
                  dataKey="weightKg"
                  name="Simulated Weight (kg)"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#weightFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* 2. BMI Change Over Time */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">2. BMI Change Over Time</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Start: {startPoint.bmi.toFixed(1)} · Current (Wk {currentWeek}): {currentPoint.bmi.toFixed(1)} ({currentPoint.bmiCategory})
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-cyan-700">
              {currentPoint.bmiChange > 0 ? '+' : ''}
              {currentPoint.bmiChange.toFixed(1)} BMI
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  domain={[bmiMin, bmiMax]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  label={{ value: 'BMI (kg/m²)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748B' } }}
                />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={activeLabel} stroke="#0F172A" strokeDasharray="4 4" />
                <ReferenceLine y={30} stroke="#7C3AED" strokeDasharray="3 3" label={{ value: 'Obesity (30)', position: 'insideTopRight', fill: '#7C3AED', fontSize: 10 }} />
                <ReferenceLine y={25} stroke="#059669" strokeDasharray="3 3" label={{ value: 'Normal (<25)', position: 'insideTopRight', fill: '#059669', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="baselineBmi"
                  name="Baseline BMI"
                  stroke="#94A3B8"
                  strokeDasharray="5 5"
                  dot={false}
                  strokeWidth={1.75}
                />
                <Line
                  type="monotone"
                  dataKey="bmi"
                  name="Simulated BMI"
                  stroke="#0891B2"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* 3. Blood Glucose Change Over Time */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">3. Fasting Blood Glucose Over Time</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Start: {startPoint.baselineGlucoseMgDl} mg/dL · Current (Wk {currentWeek}): {currentPoint.fastingGlucoseMgDl} mg/dL
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-purple-700">
              {currentPoint.fastingGlucoseMgDl - startPoint.baselineGlucoseMgDl} mg/dL
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="glucoseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  domain={[glucoseMin, glucoseMax]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  label={{ value: 'Glucose (mg/dL)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748B' } }}
                />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={activeLabel} stroke="#0F172A" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="baselineGlucoseMgDl"
                  name="Baseline Glucose"
                  stroke="#94A3B8"
                  strokeDasharray="5 5"
                  dot={false}
                  strokeWidth={1.75}
                />
                <Area
                  type="monotone"
                  dataKey="fastingGlucoseMgDl"
                  name="Simulated Glucose (mg/dL)"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  fill="url(#glucoseFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* 4. HbA1c Change Over Time */}
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">4. HbA1c Change Over Time</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Start: {startPoint.baselineHba1cPct.toFixed(1)}% · Current (Wk {currentWeek}): {currentPoint.hba1cPct.toFixed(1)}%
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-blue-700">
              {(currentPoint.hba1cPct - startPoint.baselineHba1cPct).toFixed(1)}% pts
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  domain={[hba1cMin, hba1cMax]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  label={{ value: 'HbA1c (%)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748B' } }}
                />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={activeLabel} stroke="#0F172A" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="baselineHba1cPct"
                  name="Baseline HbA1c (%)"
                  stroke="#94A3B8"
                  strokeDasharray="5 5"
                  dot={false}
                  strokeWidth={1.75}
                />
                <Line
                  type="monotone"
                  dataKey="hba1cPct"
                  name="Simulated HbA1c (%)"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      {/* 5. Metabolic Parameter Comparison (Full-width) */}
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              5. Metabolic Parameter Comparison (Start vs. Week {currentWeek})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side comparison of baseline values against simulated Week {currentWeek} markers.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono-tabular">
            HbA1c: {startPoint.baselineHba1cPct.toFixed(1)}% → {currentPoint.hba1cPct.toFixed(1)}% · BMI: {startPoint.bmi.toFixed(1)} → {currentPoint.bmi.toFixed(1)}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#334155' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                label={{ value: 'Value (Parameter Units)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748B' } }}
              />
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Baseline" name="Before Simulation (Wk 0)" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Simulated" name={`Simulated Value (Wk ${currentWeek})`} fill="#0891B2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
};
