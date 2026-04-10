/**
 * Medical Rules Engine
 * Adjusts triage results based on clinical rule-based logic.
 */

function applyMedicalRules(vitals, prediction) {
  let { risk_score, triage_level } = prediction;
  const insights = [];
  const recommendations = [];

  const { age, heart_rate, systolic_blood_pressure, body_temperature, pain_level, chronic_disease_count } = vitals;

  // Rule 1: Tachycardia with high pain
  if (heart_rate > 120 && pain_level > 7) {
    risk_score = Math.min(100, risk_score + 15);
    insights.push('Elevated heart rate (>120 bpm) combined with severe pain (>7/10) indicates acute distress.');
    recommendations.push('Immediate cardiac monitoring recommended.');
  }

  // Rule 2: Fever with chronic conditions
  if (body_temperature > 39 && chronic_disease_count > 2) {
    risk_score = Math.min(100, risk_score + 12);
    insights.push('High fever (>39°C) in a patient with multiple chronic conditions increases complication risk.');
    recommendations.push('Comprehensive blood panel and infection screening advised.');
  }

  // Rule 3: Hypertensive crisis
  if (systolic_blood_pressure > 180) {
    risk_score = Math.min(100, risk_score + 20);
    insights.push('Systolic blood pressure exceeds 180 mmHg — potential hypertensive emergency.');
    recommendations.push('Immediate blood pressure management required. Consider IV antihypertensives.');
  }

  // Rule 4: Elderly with multiple risk factors
  if (age > 65 && chronic_disease_count > 1 && pain_level > 5) {
    risk_score = Math.min(100, risk_score + 10);
    insights.push('Elderly patient (65+) with chronic conditions and moderate-to-severe pain requires priority assessment.');
    recommendations.push('Geriatric assessment and fall risk evaluation recommended.');
  }

  // Rule 5: Bradycardia
  if (heart_rate < 50) {
    risk_score = Math.min(100, risk_score + 15);
    insights.push('Heart rate below 50 bpm indicates possible bradycardia.');
    recommendations.push('ECG monitoring and cardiology consultation recommended.');
  }

  // Rule 6: Hypothermia
  if (body_temperature < 35.5) {
    risk_score = Math.min(100, risk_score + 10);
    insights.push('Body temperature below 35.5°C indicates possible hypothermia.');
    recommendations.push('Active warming measures and core temperature monitoring advised.');
  }

  // Rule 7: Severe pain indicates urgency
  if (pain_level >= 9) {
    risk_score = Math.min(100, risk_score + 8);
    insights.push('Patient reports extreme pain (9-10/10). Pain management is a priority.');
    recommendations.push('Immediate pain assessment and analgesic administration.');
  }

  // Rule 8: Young adult with very high vitals
  if (age < 30 && heart_rate > 140) {
    risk_score = Math.min(100, risk_score + 10);
    insights.push('Unusually high heart rate for a young adult may indicate panic, arrhythmia, or substance reaction.');
    recommendations.push('12-lead ECG and toxicology screen recommended.');
  }

  // Add baseline recommendations if none matched
  if (recommendations.length === 0) {
    if (risk_score < 30) {
      recommendations.push('Continue routine health monitoring.');
      recommendations.push('Schedule a follow-up appointment within 30 days.');
      insights.push('Patient vitals are within normal parameters.');
    } else if (risk_score < 60) {
      recommendations.push('Monitor vitals closely over next 24-48 hours.');
      recommendations.push('Consult with primary care physician if symptoms persist.');
      insights.push('Some vital signs show mild elevation, requiring attention.');
    } else {
      recommendations.push('Seek medical attention within 2-4 hours.');
      recommendations.push('Avoid strenuous activity until evaluated by a physician.');
      insights.push('Multiple vital signs suggest elevated health risk.');
    }
  }

  // Recalculate triage level based on final risk score
  if (risk_score >= 85) triage_level = 'CRITICAL';
  else if (risk_score >= 65) triage_level = 'HIGH';
  else if (risk_score >= 40) triage_level = 'MEDIUM';
  else triage_level = 'LOW';

  // Urgency category text
  let urgency_category;
  switch (triage_level) {
    case 'CRITICAL':
      urgency_category = 'Critical Emergency — Immediate medical intervention required';
      break;
    case 'HIGH':
      urgency_category = 'Urgent Care Needed — Seek medical attention within 1-2 hours';
      break;
    case 'MEDIUM':
      urgency_category = 'Needs Monitoring — Schedule medical consultation soon';
      break;
    default:
      urgency_category = 'Low Risk — Continue routine health monitoring';
  }

  return {
    risk_score: Math.round(risk_score),
    triage_level,
    urgency_category,
    recommendations,
    insights,
  };
}

module.exports = { applyMedicalRules };
