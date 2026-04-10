export interface PatientVitals {
  age: number;
  heart_rate: number;
  systolic_blood_pressure: number;
  body_temperature: number;
  pain_level: number;
  chronic_disease_count: number;
}

export interface TriageResult {
  risk_score: number;
  triage_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  urgency_category: string;
  recommendations: string[];
  insights: string[];
  vitals: PatientVitals;
  _id?: string;
  timestamp?: string;
}

export interface Hospital {
  name: string;
  distance: string;
  eta: string;
  emergency_available: boolean;
  address: string;
  rating: number;
  phone: string;
}

export interface HistoryRecord {
  _id: string;
  vitals: PatientVitals;
  risk_score: number;
  triage_level: string;
  timestamp: string;
}

export type AppView = 'landing' | 'vitals' | 'results' | 'hospitals' | 'dashboard';
