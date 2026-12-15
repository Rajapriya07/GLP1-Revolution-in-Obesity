import { jsPDF } from 'jspdf';
import { PatientProfile } from '../types/simulation';
import {
  ACTIVITY_LABELS,
  calculateBmi,
  getGlp1BmiClassification,
} from './simulationEngine';

export function downloadBmiPdfReport(profile: PatientProfile): void {
  const bmi = calculateBmi(profile.weightKg, profile.heightCm);
  const classification = getGlp1BmiClassification(bmi);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  // Header band
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('GLP-1 Revolution in Obesity', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Module 2: The Obesity Transformation Lab — BMI & Classification Report', margin, 19);

  y = 40;

  // Timestamp
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 10;

  // Patient Anthropometrics & BMI Summary Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('BMI Assessment Summary', margin + 5, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Height: ${Math.round(profile.heightCm)} cm`, margin + 5, y + 17);
  doc.text(`Weight: ${profile.weightKg.toFixed(1)} kg`, margin + 55, y + 17);
  doc.text(`Calculated BMI: ${bmi > 0 ? bmi.toFixed(1) : 'N/A'} kg/m²`, margin + 108, y + 17);

  doc.setFont('helvetica', 'bold');
  doc.text(`BMI Category: ${classification.category}`, margin + 5, y + 27);

  y += 42;

  // GLP-1 Educational Classification Highlight Box
  if (classification.isObesityRuleMet) {
    doc.setFillColor(245, 243, 255);
    doc.setDrawColor(124, 58, 237);
  } else {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
  }

  const recLines = doc.splitTextToSize(classification.recommendation, contentWidth - 10);
  const boxHeight = 16 + recLines.length * 5.5;
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

  if (classification.isObesityRuleMet) {
    doc.setTextColor(91, 33, 182);
  } else {
    doc.setTextColor(4, 120, 87);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Educational Classification: ${classification.statusHeading}`, margin + 5, y + 8);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(recLines, margin + 5, y + 15);

  y += boxHeight + 10;

  // Patient Profile & Baseline Metabolic Markers
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Patient Characteristics & Baseline Markers', margin, y);
  y += 6;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 7;

  const sexLabel =
    profile.sex === 'female'
      ? 'Female'
      : profile.sex === 'male'
      ? 'Male'
      : 'Prefer not to specify';

  const details: [string, string][] = [
    ['Age', `${Math.round(profile.age)} years`],
    ['Biological Sex', sexLabel],
    ['Physical Activity Level', ACTIVITY_LABELS[profile.activityLevel]],
    ['Fasting Blood Glucose', `${profile.fastingGlucoseMgDl} mg/dL`],
    ['Baseline HbA1c', `${profile.hba1cPct.toFixed(1)} %`],
    ['Blood Pressure', `${profile.systolicBp}/${profile.diastolicBp} mmHg`],
    ['Total Cholesterol', `${profile.totalCholesterolMgDl} mg/dL`],
  ];

  doc.setFontSize(10);
  details.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(value, margin + 58, y);
    y += 7;
  });

  y += 6;

  // Screening note
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const screeningLines = doc.splitTextToSize(
    'Note: BMI is a screening measure calculated from weight and height and does not directly measure body fat percentage or distribution.',
    contentWidth
  );
  doc.text(screeningLines, margin, y);
  y += screeningLines.length * 5 + 6;

  // Required Disclaimer Box
  const disclaimerLines = doc.splitTextToSize(classification.disclaimer, contentWidth - 10);
  const discBoxHeight = 12 + disclaimerLines.length * 5;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, discBoxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('Educational Disclaimer', margin + 5, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.text(disclaimerLines, margin + 5, y + 12);

  doc.save('glp1-obesity-lab-bmi-report.pdf');
}
