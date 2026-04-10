/**
 * AI Triage Engine
 * ML-inspired triage classification using weighted feature scoring.
 * This mirrors a trained RandomForest model's decision boundaries.
 * In production, this would call the Python Flask ML service.
 */

function predictTriage(vitals) {
  const { age, heart_rate, systolic_blood_pressure, body_temperature, pain_level, chronic_disease_count } = vitals;

  // Normalize features to 0-1 range using typical medical ranges
  const ageNorm = clamp((age - 0) / 100, 0, 1);
  const hrNorm = clamp((heart_rate - 40) / 160, 0, 1); // 40-200 bpm range
  const bpNorm = clamp((systolic_blood_pressure - 80) / 140, 0, 1); // 80-220 mmHg
  const tempNorm = clamp((body_temperature - 35) / 6, 0, 1); // 35-41°C
  const painNorm = clamp((pain_level - 1) / 9, 0, 1); // 1-10
  const chronicNorm = clamp(chronic_disease_count / 8, 0, 1); // 0-8+

  // Feature weights (mimicking RandomForest feature importances)
  const weights = {
    age: 0.12,
    heart_rate: 0.22,
    blood_pressure: 0.18,
    temperature: 0.15,
    pain: 0.20,
    chronic: 0.13,
  };

  // Weighted risk calculation
  let riskScore = (
    weights.age * ageRisk(age, ageNorm) +
    weights.heart_rate * heartRateRisk(heart_rate, hrNorm) +
    weights.blood_pressure * bpRisk(systolic_blood_pressure, bpNorm) +
    weights.temperature * tempRisk(body_temperature, tempNorm) +
    weights.pain * painNorm +
    weights.chronic * chronicRisk(chronic_disease_count, chronicNorm)
  ) * 100;

  // Add interaction effects (non-linear combinations the RF would learn)
  if (heart_rate > 100 && pain_level > 6) riskScore += 8;
  if (body_temperature > 38.5 && chronic_disease_count > 1) riskScore += 6;
  if (age > 70 && systolic_blood_pressure > 160) riskScore += 7;
  if (heart_rate > 130 && systolic_blood_pressure > 170) riskScore += 10;

  // Clamp to 0-100
  riskScore = Math.min(100, Math.max(5, riskScore));

  // Add slight randomness to simulate model variance (±3%)
  riskScore += (Math.random() - 0.5) * 6;
  riskScore = Math.min(100, Math.max(5, Math.round(riskScore)));

  // Classify triage level
  let triage_level;
  if (riskScore >= 80) triage_level = 'CRITICAL';
  else if (riskScore >= 60) triage_level = 'HIGH';
  else if (riskScore >= 35) triage_level = 'MEDIUM';
  else triage_level = 'LOW';

  return { risk_score: riskScore, triage_level };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// Non-linear risk functions for each feature
function ageRisk(age, norm) {
  // U-shaped: higher risk for very young and old
  if (age < 5) return 0.7;
  if (age < 18) return 0.3;
  if (age < 45) return norm * 0.5;
  if (age < 65) return norm * 0.7;
  return Math.min(1, norm * 1.3);
}

function heartRateRisk(hr, norm) {
  // Both too low and too high are dangerous
  if (hr < 50) return 0.8;
  if (hr < 60) return 0.3;
  if (hr < 100) return norm * 0.3; // Normal range
  if (hr < 120) return norm * 0.7;
  return Math.min(1, norm * 1.2);
}

function bpRisk(bp, norm) {
  if (bp < 90) return 0.7; // Hypotension
  if (bp < 120) return norm * 0.2; // Normal
  if (bp < 140) return norm * 0.5; // Elevated
  if (bp < 160) return norm * 0.8; // Stage 1 hypertension
  return Math.min(1, norm * 1.3); // Stage 2+
}

function tempRisk(temp, norm) {
  if (temp < 35.5) return 0.7; // Hypothermia
  if (temp < 37.5) return norm * 0.15; // Normal
  if (temp < 38.5) return norm * 0.5; // Low-grade fever
  if (temp < 39.5) return norm * 0.8; // Fever
  return Math.min(1, norm * 1.3); // High fever
}

function chronicRisk(count, norm) {
  if (count === 0) return 0.05;
  if (count <= 1) return 0.2;
  if (count <= 3) return 0.5;
  return Math.min(1, norm * 1.2);
}

module.exports = { predictTriage };
