import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import {
  AlertTriangle, MapPin, BarChart3, RefreshCw,
  Heart, Gauge, Thermometer, User, AlertCircle, Activity,
  ChevronRight, ShieldAlert, ShieldCheck, ShieldQuestion, Shield
} from 'lucide-react';
import type { TriageResult as TriageResultType, PatientVitals } from '../../types';

interface TriageResultProps {
  result: TriageResultType;
  vitals: PatientVitals;
  onViewHospitals: () => void;
  onViewDashboard: () => void;
  onNewAssessment: () => void;
}

const levelConfig = {
  LOW: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', ring: '#10b981', icon: ShieldCheck, label: 'Low Risk' },
  MEDIUM: { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', ring: '#f59e0b', icon: ShieldQuestion, label: 'Needs Monitoring' },
  HIGH: { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', ring: '#f97316', icon: Shield, label: 'Urgent Care Needed' },
  CRITICAL: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', ring: '#ef4444', icon: ShieldAlert, label: 'Critical Emergency' },
};

export default function TriageResult({ result, vitals, onViewHospitals, onViewDashboard, onNewAssessment }: TriageResultProps) {
  const meterRef = useRef<SVGCircleElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const config = levelConfig[result.triage_level];

  useEffect(() => {
    // Animate the risk meter
    if (meterRef.current) {
      const circumference = 2 * Math.PI * 90;
      const offset = circumference - (result.risk_score / 100) * circumference;

      gsap.fromTo(meterRef.current,
        { strokeDashoffset: circumference },
        { strokeDashoffset: offset, duration: 2, ease: 'power2.out' }
      );
    }

    // Animate the score counter
    if (scoreRef.current) {
      const obj = { val: 0 };
      gsap.to(obj, {
        val: Math.round(result.risk_score),
        duration: 2,
        ease: 'power2.out',
        onUpdate: () => {
          if (scoreRef.current) scoreRef.current.textContent = `${Math.round(obj.val)}%`;
        },
      });
    }
  }, [result.risk_score]);

  const circumference = 2 * Math.PI * 90;

  const vitalsList = [
    { icon: User, label: 'Age', value: `${vitals.age} yrs` },
    { icon: Heart, label: 'Heart Rate', value: `${vitals.heart_rate} bpm` },
    { icon: Gauge, label: 'Blood Pressure', value: `${vitals.systolic_blood_pressure} mmHg` },
    { icon: Thermometer, label: 'Temperature', value: `${vitals.body_temperature}°C` },
    { icon: AlertCircle, label: 'Pain Level', value: `${vitals.pain_level}/10` },
    { icon: Activity, label: 'Chronic Conditions', value: `${vitals.chronic_disease_count}` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen px-4 pt-24 pb-16"
    >
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center mb-10"
        >
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-2">
            Triage Assessment <span className="gradient-text">Complete</span>
          </h1>
          <p className="text-dark-400">AI-powered risk analysis results</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Meter */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="glass-card p-8 flex flex-col items-center"
          >
            <h3 className="text-sm font-medium text-dark-400 mb-6 uppercase tracking-wider">Risk Score</h3>

            <div className="relative w-56 h-56 mb-6">
              <svg width="224" height="224" viewBox="0 0 224 224" className="transform -rotate-90">
                {/* Background circle */}
                <circle
                  cx="112" cy="112" r="90"
                  fill="none"
                  stroke="rgba(30, 41, 59, 0.5)"
                  strokeWidth="12"
                />
                {/* Progress circle */}
                <circle
                  ref={meterRef}
                  cx="112" cy="112" r="90"
                  fill="none"
                  stroke={config.ring}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference}
                  className="drop-shadow-lg"
                  style={{ filter: `drop-shadow(0 0 12px ${config.ring}40)` }}
                />
              </svg>
              {/* Center text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span ref={scoreRef} className={`text-5xl font-display font-black ${config.color}`}>
                  0%
                </span>
                <span className="text-xs text-dark-400 mt-1">Risk Score</span>
              </div>
            </div>

            {/* Level badge */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${config.bg} ${config.border} border`}>
              <config.icon className={`w-5 h-5 ${config.color}`} />
              <span className={`font-semibold ${config.color}`}>{config.label}</span>
            </div>

            {/* Urgency category */}
            <p className="text-dark-300 text-sm mt-4 text-center">{result.urgency_category}</p>
          </motion.div>

          {/* Vitals Summary */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="glass-card p-8"
          >
            <h3 className="text-sm font-medium text-dark-400 mb-6 uppercase tracking-wider">Patient Vitals</h3>
            <div className="space-y-3">
              {vitalsList.map((vital, i) => (
                <motion.div
                  key={vital.label}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.08 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-dark-800/30 hover:bg-dark-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <vital.icon className="w-4 h-4 text-primary-400" />
                    <span className="text-dark-300 text-sm">{vital.label}</span>
                  </div>
                  <span className="text-white font-semibold font-mono text-sm">{vital.value}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Insights & Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {/* AI Insights */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-card p-6"
          >
            <h3 className="text-sm font-medium text-dark-400 mb-4 uppercase tracking-wider">AI Insights</h3>
            <div className="space-y-2">
              {result.insights.map((insight, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                  <span className="text-dark-300">{insight}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Recommendations */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-card p-6"
          >
            <h3 className="text-sm font-medium text-dark-400 mb-4 uppercase tracking-wider">Recommendations</h3>
            <div className="space-y-2">
              {result.recommendations.map((rec, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <ChevronRight className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                  <span className="text-dark-300">{rec}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-wrap items-center justify-center gap-4 mt-10"
        >
          {(result.triage_level === 'HIGH' || result.triage_level === 'CRITICAL') && (
            <button onClick={onViewHospitals} className="btn-danger flex items-center gap-2 cursor-pointer">
              <MapPin className="w-4 h-4" /> Find Nearby Hospitals
            </button>
          )}
          <button onClick={onViewDashboard} className="btn-primary flex items-center gap-2 cursor-pointer">
            <BarChart3 className="w-4 h-4" /> View Dashboard
          </button>
          <button
            onClick={onNewAssessment}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-dark-300 hover:text-white bg-dark-800/50 hover:bg-dark-800 transition-all cursor-pointer font-medium"
          >
            <RefreshCw className="w-4 h-4" /> New Assessment
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
