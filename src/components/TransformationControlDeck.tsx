import React, { useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GitCompare,
  Minus,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Shuffle,
} from 'lucide-react';
import {
  ModelAssumptions,
  PatientProfile,
  ScenarioId,
  SimulationDurationWeeks,
  TimelinePoint,
} from '../types/simulation';
import { DURATION_OPTIONS, SCENARIOS } from '../utils/simulationEngine';
import { InfoTooltip } from './InfoTooltip';

interface TransformationControlDeckProps {
  profile: PatientProfile;
  scenarioId: ScenarioId;
  durationWeeks: SimulationDurationWeeks;
  assumptions: ModelAssumptions;
  timeline: TimelinePoint[];
  currentWeek: number;
  isPlaying: boolean;
  hasStarted: boolean;
  onScenarioChange: (id: ScenarioId) => void;
  onDurationChange: (weeks: SimulationDurationWeeks) => void;
  onAssumptionChange: <K extends keyof ModelAssumptions>(key: K, val: ModelAssumptions[K]) => void;
  onResetAssumptions: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onResetPatient: () => void;
  onWeekSelect: (week: number) => void;
  onCompareResults: () => void;
  scenarioSectionRef: React.RefObject<HTMLDivElement | null>;
}

export const TransformationControlDeck: React.FC<TransformationControlDeckProps> = ({
  profile,
  scenarioId,
  durationWeeks,
  assumptions,
  timeline,
  currentWeek,
  isPlaying,
  hasStarted,
  onScenarioChange,
  onDurationChange,
  onAssumptionChange,
  onResetAssumptions,
  onStart,
  onPause,
  onResume,
  onRestart,
  onResetPatient,
  onWeekSelect,
  onCompareResults,
  scenarioSectionRef,
}) => {
  const [showAssumptions, setShowAssumptions] = useState(false);

  const startPoint = timeline[0];
  const currentPoint = timeline[Math.min(currentWeek, timeline.length - 1)] ?? startPoint;
  const activeScenario = SCENARIOS[scenarioId];

  const progressPct = durationWeeks > 0 ? Math.round((currentWeek / durationWeeks) * 100) : 0;

  const cycleScenario = () => {
    const order: ScenarioId[] = ['baseline', 'lifestyle', 'glp1', 'combined'];
    const idx = order.indexOf(scenarioId);
    const next = order[(idx + 1) % order.length];
    onScenarioChange(next);
    scenarioSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const formatDelta = (delta: number, unit: string, decimals = 1) => {
    if (Math.abs(delta) < 0.05) {
      return (
        <span className="inline-flex items-center gap-1 text-slate-600 font-mono-tabular">
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>No change (0 {unit})</span>
        </span>
      );
    }
    const sign = delta > 0 ? '+' : '';
    return (
      <span className="inline-flex items-center gap-1 text-blue-700 font-mono-tabular font-medium">
        <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          {sign}
          {delta.toFixed(decimals)} {unit}
        </span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Scenario & Duration Selector */}
      <section
        ref={scenarioSectionRef}
        aria-label="Explore Your Virtual Patient's Transformation"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="pb-4 border-b border-slate-100">
          <p className="text-xs font-medium text-purple-700">Section C · Health Transformation</p>
          <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
            Explore Your Virtual Patient&apos;s Transformation
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Educational hypothetical scenarios only — not medical recommendations, prescriptions, or individual clinical predictions.
          </p>
        </div>

        {/* Duration Pills (Interactive Control Tabs) */}
        <div className="mt-4">
          <span className="block text-xs font-medium text-slate-700 mb-2">
            Hypothetical Simulation Duration
          </span>
          <div className="grid grid-cols-5 gap-1.5 p-1 bg-slate-100 rounded-lg">
            {DURATION_OPTIONS.map((wks) => (
              <button
                key={wks}
                type="button"
                onClick={() => onDurationChange(wks)}
                className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  durationWeeks === wks
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {wks} wks
              </button>
            ))}
          </div>
        </div>

        {/* Scenario Selector */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-700">Simulation Scenario</span>
            <span className="text-xs text-slate-500">Select one to model</span>
          </div>
          <div className="space-y-2">
            {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => {
              const sc = SCENARIOS[id];
              const selected = scenarioId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onScenarioChange(id)}
                  aria-pressed={selected}
                  className={`w-full text-left p-3 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    selected
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{sc.name}</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: sc.accentColor }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sc.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transparent Adjustable Assumptions Drawer */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setShowAssumptions((prev) => !prev)}
            aria-expanded={showAssumptions}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100/70 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600" aria-hidden="true" />
              <span>Model Assumptions &amp; Individual Variability</span>
            </span>
            {showAssumptions ? (
              <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
            )}
          </button>

          {showAssumptions && (
            <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200 space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed">
                {activeScenario.mechanismNote} Adjust these transparent mathematical assumptions to test modest, neutral (0×), or stronger hypothetical responses.
              </p>

              {/* Individual Response Multiplier */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="assumption-response" className="font-medium text-slate-800">
                    Individual Biological Response
                  </label>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {assumptions.individualResponseFactor.toFixed(2)}×{' '}
                    {assumptions.individualResponseFactor === 0 ? '(Neutral / No change)' : ''}
                  </span>
                </div>
                <input
                  id="assumption-response"
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={assumptions.individualResponseFactor}
                  onChange={(e) =>
                    onAssumptionChange('individualResponseFactor', Number(e.target.value))
                  }
                  className="w-full clinical-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <button
                    type="button"
                    onClick={() => onAssumptionChange('individualResponseFactor', 0)}
                    className="underline hover:text-slate-800"
                  >
                    Test 0× (Neutral)
                  </button>
                  <button
                    type="button"
                    onClick={() => onAssumptionChange('individualResponseFactor', 0.5)}
                    className="underline hover:text-slate-800"
                  >
                    0.5× (Modest)
                  </button>
                  <button
                    type="button"
                    onClick={() => onAssumptionChange('individualResponseFactor', 1.0)}
                    className="underline hover:text-slate-800"
                  >
                    1.0× (Standard)
                  </button>
                </div>
              </div>

              {/* Max 24-week shift assumption */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="assumption-maxshift" className="font-medium text-slate-800">
                    Illustrative 24-Wk Weight Curve Ceiling
                  </label>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {assumptions.maxWeightShiftPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  id="assumption-maxshift"
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={assumptions.maxWeightShiftPct}
                  onChange={(e) =>
                    onAssumptionChange('maxWeightShiftPct', Number(e.target.value))
                  }
                  className="w-full clinical-slider"
                />
              </div>

              {/* Glucose sensitivity */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="assumption-glucose" className="font-medium text-slate-800">
                    Glucose Sensitivity (per 1% weight shift)
                  </label>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {assumptions.glucoseSensitivityPerPct.toFixed(1)} mg/dL
                  </span>
                </div>
                <input
                  id="assumption-glucose"
                  type="range"
                  min={0}
                  max={3.5}
                  step={0.1}
                  value={assumptions.glucoseSensitivityPerPct}
                  onChange={(e) =>
                    onAssumptionChange('glucoseSensitivityPerPct', Number(e.target.value))
                  }
                  className="w-full clinical-slider"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-500">
                  Formula: asymptotic curve scaled by activity &amp; BMI headroom.
                </span>
                <button
                  type="button"
                  onClick={onResetAssumptions}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                >
                  Reset defaults
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Simulation Playback Controls */}
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap gap-2">
            {!hasStarted ? (
              <button
                type="button"
                onClick={onStart}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Start Simulation</span>
              </button>
            ) : isPlaying ? (
              <button
                type="button"
                onClick={onPause}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
              >
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onResume}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restart</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onResetPatient}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span>Reset Patient</span>
            </button>
            <button
              type="button"
              onClick={cycleScenario}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Change Scenario</span>
            </button>
            <button
              type="button"
              onClick={onCompareResults}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600"
            >
              <GitCompare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Compare Results</span>
            </button>
          </div>

          {/* Animated Progress Timeline Scrubber */}
          <div className="pt-2">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700">
                Timeline Progress · Week {currentWeek} of {durationWeeks}
              </span>
              <span className="font-mono-tabular text-slate-500">{progressPct}%</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onWeekSelect(Math.max(0, currentWeek - 1))}
                disabled={currentWeek <= 0}
                aria-label="Step back 1 week"
                className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <input
                type="range"
                min={0}
                max={durationWeeks}
                step={1}
                value={currentWeek}
                onChange={(e) => onWeekSelect(Number(e.target.value))}
                aria-label="Simulation timeline week scrubber"
                className="flex-1 clinical-slider"
              />

              <button
                type="button"
                onClick={() => onWeekSelect(Math.min(durationWeeks, currentWeek + 1))}
                disabled={currentWeek >= durationWeeks}
                aria-label="Step forward 1 week"
                className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Health Transformation Live Metrics (A-F) */}
      <section
        aria-label="Simulated Health Parameters"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Live Simulated Parameters (Week {currentWeek})
            </h3>
          </div>
          <span className="text-xs text-slate-500">{activeScenario.shortLabel}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {/* A. Body Weight */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>A. Body Weight</span>
              <span>Start {startPoint.weightKg.toFixed(1)} kg</span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.weightKg.toFixed(1)} <span className="text-xs font-normal text-slate-500">kg</span>
            </p>
            <div className="mt-1 text-xs flex flex-wrap items-center gap-1.5">
              {formatDelta(currentPoint.weightChangeKg, 'kg')}
              <span className="text-slate-400">·</span>
              <span className="font-mono-tabular text-slate-600">
                {currentPoint.weightChangePct > 0 ? '+' : ''}
                {currentPoint.weightChangePct.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* B. BMI */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>B. Body Mass Index</span>
              <span>Start {startPoint.bmi.toFixed(1)}</span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.bmi.toFixed(1)}{' '}
              <span className="text-xs font-normal text-slate-500">{currentPoint.bmiCategory}</span>
            </p>
            <div className="mt-1 text-xs">{formatDelta(currentPoint.bmiChange, 'pts')}</div>
          </div>

          {/* C. Blood Glucose */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center">
                C. Fasting Glucose
                <InfoTooltip
                  term="Illustrative Glucose"
                  explanation="Shifts downward only if baseline glucose exceeds optimal resting floor (~86 mg/dL) and individual response > 0."
                />
              </span>
              <span>Start {profile.fastingGlucoseMgDl}</span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.fastingGlucoseMgDl}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </p>
            <div className="mt-1 text-xs">
              {formatDelta(currentPoint.fastingGlucoseMgDl - profile.fastingGlucoseMgDl, 'mg/dL', 0)}
            </div>
          </div>

          {/* D. HbA1c */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center">
                D. HbA1c
                <InfoTooltip
                  term="Illustrative HbA1c"
                  explanation="Models a gradual 8-week physiological lag behind fasting glucose shifts."
                />
              </span>
              <span>Start {profile.hba1cPct.toFixed(1)}%</span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.hba1cPct.toFixed(1)}
              <span className="text-xs font-normal text-slate-500 ml-0.5">%</span>
            </p>
            <div className="mt-1 text-xs">
              {formatDelta(currentPoint.hba1cPct - profile.hba1cPct, '% pts')}
            </div>
          </div>

          {/* E. Blood Pressure */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>E. Blood Pressure</span>
              <span>
                Start {profile.systolicBp}/{profile.diastolicBp}
              </span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.systolicBp}/{currentPoint.diastolicBp}{' '}
              <span className="text-xs font-normal text-slate-500">mmHg</span>
            </p>
            <div className="mt-1 text-xs">
              {formatDelta(currentPoint.systolicBp - profile.systolicBp, 'mmHg sys', 0)}
            </div>
          </div>

          {/* F. Lipid Profile */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>F. Total Cholesterol</span>
              <span>Start {profile.totalCholesterolMgDl}</span>
            </div>
            <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
              {currentPoint.totalCholesterolMgDl}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </p>
            <div className="mt-1 text-xs">
              {formatDelta(currentPoint.totalCholesterolMgDl - profile.totalCholesterolMgDl, 'mg/dL', 0)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
