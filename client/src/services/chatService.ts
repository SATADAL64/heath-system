import axios from 'axios';
import type { PatientVitals, TriageResult } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface ChatContext {
  age?: number;
  heart_rate?: number;
  systolic_blood_pressure?: number;
  body_temperature?: number;
  pain_level?: number;
  chronic_disease_count?: number;
  risk_score?: number;
  triage_level?: string;
}

export interface ChatResponse {
  reply: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  source?: 'ai' | 'rules';
}

export function buildChatContext(
  vitals: PatientVitals | null,
  result: TriageResult | null
): ChatContext {
  return {
    age: vitals?.age,
    heart_rate: vitals?.heart_rate,
    systolic_blood_pressure: vitals?.systolic_blood_pressure,
    body_temperature: vitals?.body_temperature,
    pain_level: vitals?.pain_level,
    chronic_disease_count: vitals?.chronic_disease_count,
    risk_score: result?.risk_score,
    triage_level: result?.triage_level?.toLowerCase(),
  };
}

export async function sendChatMessage(
  message: string,
  context: ChatContext
): Promise<ChatResponse> {
  const { data } = await axios.post<ChatResponse>(`${API_BASE}/api/chat`, {
    message,
    context,
  });
  return data;
}
