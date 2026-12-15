import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Play, X } from 'lucide-react';
import {
  AvatarViewMode,
  ModelAssumptions,
  PatientProfile,
  ScenarioId,
  SimulationDurationWeeks,
} from './types/simulation';
import {
  calculateBmi,
  DEFAULT_PATIENT_PROFILE,
  generateSimulationTimeline,
  getBmiCategory,
  SCENARIOS,
  validateProfile,
} from './utils/simulationEngine';
import { PatientProfileForm } from './components/PatientProfileForm';
import { VirtualPatient3D } from './components/VirtualPatient3D';
import { TransformationControlDeck } from './components/TransformationControlDeck';
import { TransformationCharts } from './components/TransformationCharts';
import { BeforeAfterComparison } from './components/BeforeAfterComparison';
import { UnderstandingResults } from './components/UnderstandingResults';

export default function App() {
  const [draftProfile, setDraftProfile] = useState<PatientProfile>(DEFAULT_PATIENT_PROFILE);
  const [appliedProfile, setAppliedProfile] = useState<PatientProfile>(DEFAULT_PATIENT_PROFILE);

  const [scenarioId, setScenarioId] = useState<ScenarioId>('glp1');
  const [durationWeeks, setDurationWeeks] = useState<SimulationDurationWeeks>(16);
  const [assumptions, setAssumptions] = useState<ModelAssumptions>(
    SCENARIOS.glp1.defaultAssumptions
  );

  const [currentWeek, setCurrentWeek] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<AvatarViewMode>('current');
  const [showGuideBanner, setShowGuideBanner] = useState<boolean>(true);

  const scenarioSectionRef = useRef<HTMLDivElement | null>(null);
  const comparisonSectionRef = useRef<HTMLDivElement | null>(null);
  const labSectionRef = useRef<HTMLElement | null>(null);

  const validationErrors = useMemo(() => validateProfile(draftProfile), [draftProfile]);

  const hasPendingChanges = useMemo(
    () => JSON.stringify(draftProfile) !== JSON.stringify(appliedProfile),
    [draftProfile, appliedProfile]
  );

  const timeline = useMemo(
    () => generateSimulationTimeline(appliedProfile, scenarioId, durationWeeks, assumptions),
    [appliedProfile, scenarioId, durationWeeks, assumptions]
  );

  const safeWeek = Math.min(currentWeek, timeline.length - 1);
  const currentPoint = timeline[safeWeek] ?? timeline[0];
  const baselineBmi = calculateBmi(appliedProfile.weightKg, appliedProfile.heightCm);

  // Playback timer advancing the animated simulation timeline
  useEffect(() => {
    if (!isPlaying) return;
    if (currentWeek >= durationWeeks) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentWeek((prev) => {
        if (prev >= durationWeeks) {
          setIsPlaying(false);
          return prev;
        }
        const next = prev + 1;
        if (next >= durationWeeks) {
          setIsPlaying(false);
        }
        return next;
      });
    }, 550);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentWeek, durationWeeks]);

  const handleFieldChange = <K extends keyof PatientProfile>(
    key: K,
    value: PatientProfile[K]
  ) => {
    setDraftProfile((prev) => ({ ...prev, [key]: value }));
  };

  const commitDraftProfile = (): boolean => {
    const errs = validateProfile(draftProfile);
    if (Object.keys(errs).length > 0) return false;
    setAppliedProfile(draftProfile);
    return true;
  };

  const handleUpdatePatient = () => {
    if (!commitDraftProfile()) return;
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentWeek(0);
  };

  const handleResetProfile = () => {
    setDraftProfile(DEFAULT_PATIENT_PROFILE);
    setAppliedProfile(DEFAULT_PATIENT_PROFILE);
    setIsPlaying(false);
    setHasStarted(false);
    setCurrentWeek(0);
    setViewMode('current');
  };

  const handleStartSimulation = () => {
    if (!commitDraftProfile()) return;
    setHasStarted(true);
    setCurrentWeek((prev) => (prev >= durationWeeks ? 0 : prev));
    setIsPlaying(true);
    labSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePause = () => setIsPlaying(false);

  const handleResume = () => {
    if (currentWeek >= durationWeeks) {
      setCurrentWeek(0);
    }
    setHasStarted(true);
    setIsPlaying(true);
  };

  const handleRestart = () => {
    if (!commitDraftProfile()) return;
    setCurrentWeek(0);
    setHasStarted(true);
    setIsPlaying(true);
  };

  const handleScenarioChange = (id: ScenarioId) => {
    setScenarioId(id);
    setAssumptions(SCENARIOS[id].defaultAssumptions);
    setCurrentWeek((prev) => Math.min(prev, durationWeeks));
  };

  const handleDurationChange = (weeks: SimulationDurationWeeks) => {
    setDurationWeeks(weeks);
    setCurrentWeek((prev) => Math.min(prev, weeks));
  };

  const handleAssumptionChange = <K extends keyof ModelAssumptions>(
    key: K,
    value: ModelAssumptions[K]
  ) => {
    setAssumptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetAssumptions = () => {
    setAssumptions(SCENARIOS[scenarioId].defaultAssumptions);
  };

  const handleWeekSelect = (week: number) => {
    setIsPlaying(false);
    setHasStarted(true);
    setCurrentWeek(Math.max(0, Math.min(durationWeeks, week)));
  };

  const handleCompareResults = () => {
    comparisonSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3-Zone Single Row */}
      <header className="sticky top-0 z-30 bg-white/95 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            GLP-1 Revolution
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#lab"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Simulation Lab
            </a>
            <a
              href="#charts"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Graphs
            </a>
            <a
              href="#comparison"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Before &amp; After
            </a>
            <a
              href="#understanding"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Understanding Results
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleStartSimulation}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Start Simulation</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
        {/* Module Header & Educational Notice */}
        <section aria-label="Module Introduction" className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-slate-500">
                GLP-1 Revolution in Obesity · Module 2 · Interactive Virtual Patient Simulation
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
                The Obesity Transformation Lab
              </h1>
              <p className="text-base text-slate-600 mt-2 leading-relaxed">
                Adjust virtual patient characteristics, inspect real-time BMI and 3D body composition changes, and explore hypothetical treatment scenarios over 4 to 24 weeks.
              </p>
            </div>

            {!showGuideBanner && (
              <button
                type="button"
                onClick={() => setShowGuideBanner(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline self-start lg:self-end whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
                <span>Show First-Time User Guide</span>
              </button>
            )}
          </div>

          {/* Beginner-friendly 3-Step Quick Guide */}
          {showGuideBanner && (
            <div className="rounded-xl border border-cyan-200 bg-white p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 text-xs sm:text-sm">
                <div>
                  <p className="font-semibold text-slate-900">1. Customize Patient</p>
                  <p className="text-slate-600 mt-0.5">
                    Edit age, height, weight, and lab markers on the left. BMI updates instantly.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">2. Choose Scenario &amp; Duration</p>
                  <p className="text-slate-600 mt-0.5">
                    Pick 4–24 weeks and a hypothetical scenario on the right, then press Start Simulation.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900">3. Inspect 3D &amp; Graphs</p>
                  <p className="text-slate-600 mt-0.5">
                    Rotate or zoom the 3D virtual patient in the center and scrub any week to compare results.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideBanner(false)}
                aria-label="Dismiss quick guide"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 self-end md:self-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Main 3-Section Dashboard: Left = Characteristics, Center = 3D Patient, Right = Health Transformation */}
        <section
          ref={labSectionRef}
          id="lab"
          aria-label="Interactive Simulation Dashboard"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Section A: Patient Characteristics */}
          <div className="lg:col-span-5 xl:col-span-4 order-2 lg:order-1">
            <PatientProfileForm
              draftProfile={draftProfile}
              appliedProfile={appliedProfile}
              errors={validationErrors}
              hasPendingChanges={hasPendingChanges}
              onFieldChange={handleFieldChange}
              onUpdatePatient={handleUpdatePatient}
              onResetProfile={handleResetProfile}
              onStartSimulation={handleStartSimulation}
            />
          </div>

          {/* Section B: Virtual Patient (Center Focal Anchor) */}
          <div className="lg:col-span-7 xl:col-span-4 order-1 lg:order-2 xl:sticky xl:top-20">
            <VirtualPatient3D
              heightCm={appliedProfile.heightCm}
              age={appliedProfile.age}
              sex={appliedProfile.sex}
              baselineWeightKg={appliedProfile.weightKg}
              baselineBmi={baselineBmi}
              currentWeightKg={currentPoint.weightKg}
              currentBmi={currentPoint.bmi}
              currentBmiCategory={getBmiCategory(currentPoint.bmi)}
              currentWeek={safeWeek}
              totalWeeks={durationWeeks}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
            />
          </div>

          {/* Section C: Health Transformation Dashboard */}
          <div className="lg:col-span-12 xl:col-span-4 order-3">
            <TransformationControlDeck
              profile={appliedProfile}
              scenarioId={scenarioId}
              durationWeeks={durationWeeks}
              assumptions={assumptions}
              timeline={timeline}
              currentWeek={safeWeek}
              isPlaying={isPlaying}
              hasStarted={hasStarted}
              onScenarioChange={handleScenarioChange}
              onDurationChange={handleDurationChange}
              onAssumptionChange={handleAssumptionChange}
              onResetAssumptions={handleResetAssumptions}
              onStart={handleStartSimulation}
              onPause={handlePause}
              onResume={handleResume}
              onRestart={handleRestart}
              onResetPatient={handleResetProfile}
              onWeekSelect={handleWeekSelect}
              onCompareResults={handleCompareResults}
              scenarioSectionRef={scenarioSectionRef}
            />
          </div>
        </section>

        {/* Interactive Graphs Section */}
        <TransformationCharts
          timeline={timeline}
          currentWeek={safeWeek}
          scenarioId={scenarioId}
        />

        {/* Before and After Comparison Section */}
        <div ref={comparisonSectionRef}>
          <BeforeAfterComparison
            profile={appliedProfile}
            timeline={timeline}
            currentWeek={safeWeek}
            scenarioId={scenarioId}
          />
        </div>

        {/* Educational Guide: Understanding the Results */}
        <UnderstandingResults />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            GLP-1 Revolution in Obesity · Module 2: The Obesity Transformation Lab
          </p>
          <p>
            Educational simulation using transparent mathematical assumptions. Not medical advice, diagnosis, or prescribing guidance.
          </p>
        </div>
      </footer>
    </div>
  );
}
