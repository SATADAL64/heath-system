import axios from 'axios';
import type { PatientVitals, TriageResult, HistoryRecord } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export async function submitTriage(vitals: PatientVitals): Promise<TriageResult> {
  const { data } = await api.post('/triage', vitals);
  return data;
}

export async function getHistory(): Promise<HistoryRecord[]> {
  const { data } = await api.get('/history');
  return data;
}

export async function sendEmergencyAlert(patientId: string, location?: { lat: number; lng: number }): Promise<void> {
  await api.post('/emergency', { patientId, location });
}

export async function getNearbyHospitals(lat: number, lng: number) {
  const { data } = await api.get(`/hospitals?lat=${lat}&lng=${lng}`);
  return data;
}
