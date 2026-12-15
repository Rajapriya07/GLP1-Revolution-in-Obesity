import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileDown,
  Info,
  Scale,
  Stethoscope,
} from 'lucide-react';
import { BmiCategory, PatientProfile } from '../types/simulation';
import {
  calculateBmi,
  DEFAULT_PATIENT_PROFILE,
  getGlp1BmiClassification,
} from '../utils/simulationEngine';
import { downloadBmiPdfReport } from '../utils/pdfReport';

interface BmiCalculatorCardProps {
  weightKg: number;
  heightCm: number;
  profile?: PatientProfile;
  label?: string;
}

const CATEGORY_STYLE: Record<
  BmiCategory,
  { textColor: string; icon: React.ReactNode; summary: string }
> = {
  Underweight: {
    textColor: 'text-sky-700',
    icon: <Info className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />,
    summary: 'Below 18.5 kg/m²',
  },
  'Normal weight': {
    textColor: 'text-emerald-700',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />,
    summary: '18.5–24.9 kg/m²',
  },
  Overweight: {
    textColor: 'text-amber-700',
    icon: <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />,
    summary: '25.0–29.9 kg/m²',
  },
  Obesity: {
    textColor: 'text-purple-700',
    icon: <AlertCircle className="w-4 h-4 text-purple-600 shrink-0" aria-hidden="true" />,
    summary: '30.0 kg/m² or above',
  },
};

export const BmiCalculatorCard: React.FC<BmiCalculatorCardProps> = ({
  weightKg,
  heightCm,
  profile,
  label = 'Automatic BMI Calculator',
}) => {
  const [downloaded, setDownloaded] = useState(false);

  const safeWeight = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 0;
  const safeHeight = Number.isFinite(heightCm) && heightCm > 0 ? heightCm : 0;
  const bmi = calculateBmi(safeWeight, safeHeight);
  const classification = getGlp1BmiClassification(bmi);
  const style = CATEGORY_STYLE[classification.category];

  // Map BMI 14..45 onto 0..100% scale bar
  const markerPct = Math.max(2, Math.min(98, ((bmi - 14) / (45 - 14)) * 100));

  const handleDownloadPdf = () => {
    const reportProfile: PatientProfile = profile
      ? { ...profile, weightKg: safeWeight, heightCm: safeHeight }
      : { ...DEFAULT_PATIENT_PROFILE, weightKg: safeWeight, heightCm: safeHeight };

    downloadBmiPdfReport(reportProfile);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  return (
    <section
      aria-label="Automatic BMI Calculator and GLP-1 Classification"
      className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
        </div>
        <span className="text-xs text-slate-500 font-mono-tabular">Weight / Height²</span>
      </div>

      <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100">
        <div>
          <p className="text-xs text-slate-500">Current weight</p>
          <p className="text-lg font-semibold text-slate-900 font-mono-tabular mt-0.5">
            {safeWeight > 0 ? safeWeight.toFixed(1) : '—'}
            <span className="text-xs font-normal text-slate-500 ml-1">kg</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Height</p>
          <p className="text-lg font-semibold text-slate-900 font-mono-tabular mt-0.5">
            {safeHeight > 0 ? Math.round(safeHeight) : '—'}
            <span className="text-xs font-normal text-slate-500 ml-1">cm</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Calculated BMI</p>
          <p className="text-2xl font-bold text-blue-700 font-mono-tabular mt-0.5">
            {bmi > 0 ? bmi.toFixed(1) : '—'}
          </p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            {style.icon}
            <span className={`text-sm font-semibold ${style.textColor}`}>
              BMI Category: {classification.category}
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono-tabular">{style.summary}</span>
        </div>

        {/* Continuous BMI Reference Scale */}
        <div className="relative h-2.5 rounded-full overflow-hidden flex bg-slate-100" aria-hidden="true">
          <div className="h-full bg-sky-300" style={{ width: '14.5%' }} />
          <div className="h-full bg-emerald-400" style={{ width: '21%' }} />
          <div className="h-full bg-amber-400" style={{ width: '16%' }} />
          <div className="h-full bg-purple-500" style={{ width: '48.5%' }} />
        </div>
        <div className="relative h-3 mt-1" aria-hidden="true">
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-transform duration-150"
            style={{ left: `${markerPct}%` }}
          >
            <div className="w-2.5 h-2.5 rotate-45 bg-slate-900 border border-white" />
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-slate-500 font-mono-tabular">
          <span>14</span>
          <span>18.5</span>
          <span>25</span>
          <span>30</span>
          <span>45</span>
        </div>
      </div>

      {/* Educational GLP-1 Classification Status */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-lg border p-3.5 ${
          classification.isObesityRuleMet
            ? 'bg-purple-50 border-purple-300 text-purple-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {classification.isObesityRuleMet ? (
            <Stethoscope className="w-4 h-4 text-purple-700 mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-wide ${
                classification.isObesityRuleMet ? 'text-purple-800' : 'text-emerald-800'
              }`}
            >
              {classification.statusHeading}
            </p>
            <p className="text-sm font-medium mt-1 leading-snug">
              {classification.recommendation}
            </p>
          </div>
        </div>
      </div>

      {/* PDF BMI Report Action */}
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={safeWeight <= 0 || safeHeight <= 0}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{downloaded ? 'PDF BMI Report Downloaded' : 'Download PDF BMI Report'}</span>
      </button>

      {/* Screening & Required Educational Disclaimers */}
      <div className="space-y-2 text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">
        <p>
          BMI is a quick screening measure based on weight and height. It does not directly measure body fat percentage, muscle mass, or fat distribution.
        </p>
        <p className="text-slate-700 font-medium">{classification.disclaimer}</p>
      </div>
    </section>
  );
};
