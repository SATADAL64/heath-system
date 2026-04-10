import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import {
  User, Heart, Gauge, Thermometer, Activity, AlertCircle,
  ArrowRight, ArrowLeft, Loader2
} from 'lucide-react';
import { submitTriage } from '../../services/api';
import type { PatientVitals, TriageResult } from '../../types';

interface VitalsFormProps {
  onTriageComplete: (result: TriageResult, vitals: PatientVitals) => void;
}

const formFields = [
  { key: 'age', label: 'Patient Age', icon: User, unit: 'years', type: 'number', min: 0, max: 120, step: 1, placeholder: 'e.g. 45' },
  { key: 'heart_rate', label: 'Heart Rate', icon: Heart, unit: 'bpm', type: 'number', min: 30, max: 250, step: 1, placeholder: 'e.g. 110' },
  { key: 'systolic_blood_pressure', label: 'Systolic Blood Pressure', icon: Gauge, unit: 'mmHg', type: 'number', min: 60, max: 250, step: 1, placeholder: 'e.g. 145' },
  { key: 'body_temperature', label: 'Body Temperature', icon: Thermometer, unit: '°C', type: 'number', min: 34, max: 43, step: 0.1, placeholder: 'e.g. 38.2' },
  { key: 'pain_level', label: 'Pain Level', icon: AlertCircle, unit: '/10', type: 'slider', min: 1, max: 10, step: 1, placeholder: '' },
  { key: 'chronic_disease_count', label: 'Chronic Conditions', icon: Activity, unit: 'conditions', type: 'number', min: 0, max: 20, step: 1, placeholder: 'e.g. 2' },
];

export default function VitalsForm({ onTriageComplete }: VitalsFormProps) {
  const [step, setStep] = useState<number>(() => {
    const saved = localStorage.getItem('carelens_vitals_step');
    return saved ? parseInt(saved, 10) : 0;
  });
  
  const [vitals, setVitals] = useState<Partial<PatientVitals>>(() => {
    const saved = localStorage.getItem('carelens_vitals_data');
    return saved ? JSON.parse(saved) : { pain_level: 5 };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-save to localStorage
  useEffect(() => {
    localStorage.setItem('carelens_vitals_step', step.toString());
  }, [step]);

  useEffect(() => {
    localStorage.setItem('carelens_vitals_data', JSON.stringify(vitals));
  }, [vitals]);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formRef.current) {
      gsap.fromTo(formRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
    }
  }, [step]);

  const currentField = formFields[step];
  const totalSteps = formFields.length;
  const progress = ((step + 1) / totalSteps) * 100;

  const handleValueChange = (value: number) => {
    setVitals(prev => ({ ...prev, [currentField.key]: value }));
    setError(null);
  };

  const handleNext = () => {
    const val = vitals[currentField.key as keyof PatientVitals];
    if (val === undefined || val === null || (typeof val === 'string' && val === '')) {
      setError('Please enter a value');
      return;
    }
    if (step < totalSteps - 1) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSubmit = async () => {
    const val = vitals[currentField.key as keyof PatientVitals];
    if (val === undefined || val === null) {
      setError('Please enter a value');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await submitTriage(vitals as PatientVitals);
      // Clear auto-save on successful submission
      localStorage.removeItem('carelens_vitals_step');
      localStorage.removeItem('carelens_vitals_data');
      onTriageComplete(result, vitals as PatientVitals);
    } catch (err: any) {
      console.error('Triage submission failed:', err);
      setError('Failed to process triage. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentValue = vitals[currentField.key as keyof PatientVitals];

  const painColors = [
    'bg-emerald-500', 'bg-emerald-400', 'bg-lime-400', 'bg-yellow-400', 'bg-yellow-500',
    'bg-amber-500', 'bg-orange-500', 'bg-orange-600', 'bg-red-500', 'bg-red-600'
  ];

  const painLabels = ['Minimal', 'Minor', 'Mild', 'Moderate', 'Moderate+', 'Significant', 'Severe', 'Very Severe', 'Intense', 'Worst'];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen flex items-center justify-center px-4 pt-24 pb-16"
    >
      <div className="w-full max-w-lg">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-dark-400">Patient Vitals Assessment</span>
            <span className="text-sm font-mono text-primary-400">{step + 1}/{totalSteps}</span>
          </div>
          <div className="h-1.5 bg-dark-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
          {/* Step indicators */}
          <div className="flex justify-between mt-3">
            {formFields.map((field, i) => (
              <div key={field.key} className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                  i < step ? 'bg-primary-500 text-white' :
                  i === step ? 'bg-primary-500/20 text-primary-400 ring-2 ring-primary-400' :
                  'bg-dark-800 text-dark-500'
                }`}>
                  {i < step ? '✓' : <field.icon className="w-3.5 h-3.5" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            ref={formRef}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="glass-card p-8"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center">
                <currentField.icon className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <h2 className="text-xl font-display font-semibold text-white">{currentField.label}</h2>
                <p className="text-sm text-dark-400">Step {step + 1} of {totalSteps}</p>
              </div>
            </div>

            {currentField.type === 'slider' ? (
              <div className="space-y-6">
                <div className="text-center">
                  <span className="text-6xl font-display font-bold gradient-text">{currentValue || 5}</span>
                  <span className="text-2xl text-dark-400 ml-2">{currentField.unit}</span>
                </div>
                <div className="text-center text-sm font-medium text-dark-300">
                  {painLabels[(currentValue as number || 5) - 1]}
                </div>
                <div className="px-2">
                  <input
                    type="range"
                    min={currentField.min}
                    max={currentField.max}
                    step={currentField.step}
                    value={currentValue || 5}
                    onChange={(e) => handleValueChange(Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #10b981 0%, #f59e0b 50%, #ef4444 100%)`,
                    }}
                  />
                  <div className="flex justify-between mt-2">
                    <span className="text-xs text-emerald-400">1 - Low</span>
                    <span className="text-xs text-red-400">10 - Severe</span>
                  </div>
                </div>
                {/* Pain level dots */}
                <div className="flex justify-center gap-2">
                  {painColors.map((color, i) => (
                    <button
                      key={i}
                      onClick={() => handleValueChange(i + 1)}
                      className={`w-7 h-7 rounded-full ${color} transition-all cursor-pointer ${
                        (currentValue || 5) === i + 1 ? 'ring-2 ring-white scale-125' : 'opacity-40 hover:opacity-70'
                      }`}
                    >
                      <span className="sr-only">{i + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="number"
                    min={currentField.min}
                    max={currentField.max}
                    step={currentField.step}
                    value={currentValue ?? ''}
                    onChange={(e) => handleValueChange(Number(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        step < totalSteps - 1 ? handleNext() : handleSubmit();
                      }
                    }}
                    placeholder={currentField.placeholder}
                    autoFocus
                    className="input-medical text-2xl font-display font-semibold text-center py-6"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 font-medium">
                    {currentField.unit}
                  </span>
                </div>
                <p className="text-xs text-dark-500 text-center">
                  Normal range: {currentField.min} – {currentField.max} {currentField.unit}
                </p>
              </div>
            )}

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-danger-400 text-sm mt-4 text-center"
              >
                {error}
              </motion.p>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8">
              <button
                onClick={handleBack}
                disabled={step === 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              {step < totalSteps - 1 ? (
                <button
                  onClick={handleNext}
                  className="btn-primary flex items-center gap-2 px-6 py-2.5 cursor-pointer"
                >
                  Next <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="btn-primary flex items-center gap-2 px-6 py-2.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Run AI Triage <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Summary preview */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-6 glass-card-light p-4"
        >
          <p className="text-xs text-dark-400 font-medium mb-3">Current Vitals</p>
          <div className="grid grid-cols-3 gap-2">
            {formFields.map((field) => {
              const val = vitals[field.key as keyof PatientVitals];
              return (
                <div key={field.key} className={`text-center p-2 rounded-lg ${val !== undefined ? 'bg-primary-500/10' : 'bg-dark-800/50'}`}>
                  <div className="text-[10px] text-dark-500 mb-0.5">{field.label.split(' ')[0]}</div>
                  <div className={`text-sm font-semibold ${val !== undefined ? 'text-primary-300' : 'text-dark-600'}`}>
                    {val !== undefined ? `${val}` : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
