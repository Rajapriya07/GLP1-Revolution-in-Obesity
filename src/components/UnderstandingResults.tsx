import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Info } from 'lucide-react';

interface TopicItem {
  id: string;
  question: string;
  summary: string;
  details: string;
}

const EDUCATIONAL_TOPICS: TopicItem[] = [
  {
    id: 'obesity',
    question: 'What is obesity?',
    summary:
      'Obesity is a complex, chronic health condition involving excess body fat accumulation that can influence metabolic and cardiovascular systems.',
    details:
      'It is shaped by genetics, hormones, appetite-regulation signals in the brain and gut, sleep, stress, environment, and nutrition—not simply willpower. Healthcare teams view obesity as a multi-factor physiological condition.',
  },
  {
    id: 'bmi',
    question: 'What is BMI?',
    summary:
      'Body Mass Index (BMI) is a simple screening ratio comparing body weight in kilograms to height in meters squared.',
    details:
      'For adults, BMI categories are: Underweight (below 18.5), Normal weight (18.5–24.9), Overweight (25.0–29.9), and Obesity (30.0 or above). Because BMI does not distinguish between muscle and fat or show where fat is stored, it is only a starting screening measure.',
  },
  {
    id: 'metabolic-health',
    question: 'What is metabolic health?',
    summary:
      'Metabolic health describes how smoothly your body converts food into energy and maintains balanced blood sugar, blood pressure, and blood lipids.',
    details:
      'Key screening markers include fasting glucose, HbA1c, blood pressure, triglycerides, and cholesterol. When multiple markers are elevated together, organs such as the liver, pancreas, and blood vessels experience extra strain.',
  },
  {
    id: 'blood-glucose',
    question: 'What is blood glucose?',
    summary:
      'Blood glucose is the amount of sugar circulating in your bloodstream to fuel muscles, organs, and the brain.',
    details:
      'After eating, insulin helps move glucose from the blood into cells. Fasting blood glucose (measured after 8+ hours without food) helps show how effectively the body keeps baseline sugar levels steady.',
  },
  {
    id: 'hba1c',
    question: 'What is HbA1c?',
    summary:
      'HbA1c (glycated hemoglobin) reflects your average blood sugar level over roughly the past 2 to 3 months.',
    details:
      'Because red blood cells circulate for about 120 days, glucose attaches to hemoglobin slowly over time. That is why HbA1c changes more gradually than a single daily fasting glucose reading.',
  },
  {
    id: 'glp1-obesity',
    question: 'What is the relationship between GLP-1 and obesity?',
    summary:
      'GLP-1 (glucagon-like peptide-1) is a natural gut hormone released after eating that signals fullness to the brain and supports insulin release.',
    details:
      'In educational physiology models, GLP-1 signaling slows stomach emptying slightly, reduces appetite signals in the hypothalamus, and stimulates insulin in a glucose-dependent manner—helping explain why GLP-1 pathways are studied for both weight and glycemic regulation.',
  },
  {
    id: 'weight-metabolic',
    question: 'Why can weight changes influence metabolic health?',
    summary:
      'Reducing excess adipose tissue—especially visceral fat around internal organs—can lower inflammatory signaling and improve insulin sensitivity.',
    details:
      'When cells respond more readily to insulin, fasting glucose and HbA1c often trend downward. Lower overall body mass and healthier vascular tone can also ease blood pressure and lipid processing demands.',
  },
  {
    id: 'individual-variation',
    question: 'Why do treatment responses differ between individuals?',
    summary:
      'No two people experience identical changes, and neutral or minimal responses can occur.',
    details:
      'Genetics, baseline metabolic rate, hormone receptor sensitivity, age, muscle mass, sleep quality, nutrition patterns, and concurrent health factors all shape outcomes. That is why this lab includes an adjustable Individual Biological Response slider—including a 0× neutral option.',
  },
];

export const UnderstandingResults: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>('obesity');

  return (
    <section id="understanding" aria-label="Understanding the Results" className="space-y-5">
      <div>
        <p className="text-xs font-medium text-cyan-700">Educational Reference</p>
        <h2 className="text-2xl font-bold text-slate-900 mt-0.5 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-cyan-600 shrink-0" aria-hidden="true" />
          <span>Understanding the Results</span>
        </h2>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Beginner-friendly explanations of the health concepts modeled in The Obesity Transformation Lab. Select any topic below to read more.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EDUCATIONAL_TOPICS.map((topic) => {
          const isOpen = expandedId === topic.id;
          return (
            <article
              key={topic.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : topic.id)}
                aria-expanded={isOpen}
                className="w-full text-left p-5 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div className="flex items-start gap-3">
                  <Info className="w-4 h-4 text-blue-600 mt-1 shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{topic.question}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{topic.summary}</p>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 mt-1 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 mt-1 shrink-0" aria-hidden="true" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-0 pl-12 text-sm text-slate-700 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                  <p className="pt-3">{topic.details}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
