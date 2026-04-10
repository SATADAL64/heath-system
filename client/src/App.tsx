import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import Lenis from 'lenis';
import Landing from './components/Landing/Landing';
import VitalsForm from './components/VitalsForm/VitalsForm';
import TriageResult from './components/TriageResult/TriageResult';
import HospitalFinder from './components/HospitalFinder/HospitalFinder';
import Dashboard from './components/Dashboard/Dashboard';
import EmergencySOS from './components/EmergencySOS/EmergencySOS';
import Navbar from './components/ui/Navbar';
import ChatAssistant from './components/ChatAssistant/ChatAssistant';
import type { AppView, PatientVitals, TriageResult as TriageResultType } from './types';

function App() {
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [triageResult, setTriageResult] = useState<TriageResultType | null>(null);
  const [patientVitals, setPatientVitals] = useState<PatientVitals | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => lenis.destroy();
  }, []);

  const handleStartTriage = useCallback(() => {
    setCurrentView('vitals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTriageComplete = useCallback((result: TriageResultType, vitals: PatientVitals) => {
    setTriageResult(result);
    setPatientVitals(vitals);
    setCurrentView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Auto-navigate to hospital finder for CRITICAL risk after showing results briefly
    if (result.triage_level === 'CRITICAL') {
      setTimeout(() => {
        setCurrentView('hospitals');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 3000);
    }
  }, []);

  const handleViewHospitals = useCallback(() => {
    setCurrentView('hospitals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleViewDashboard = useCallback(() => {
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBackToHome = useCallback(() => {
    setCurrentView('landing');
    setTriageResult(null);
    setPatientVitals(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNewAssessment = useCallback(() => {
    setTriageResult(null);
    setPatientVitals(null);
    setCurrentView('vitals');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-dark-950 relative">
      {/* Background gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-primary-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-accent-500/8 rounded-full blur-[150px]" />
        <div className="absolute -bottom-40 left-1/3 w-80 h-80 bg-primary-600/8 rounded-full blur-[120px]" />
      </div>

      <Navbar
        currentView={currentView}
        onHome={handleBackToHome}
        onDashboard={handleViewDashboard}
        onNewAssessment={handleNewAssessment}
      />

      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {currentView === 'landing' && (
            <Landing key="landing" onStartTriage={handleStartTriage} />
          )}
          {currentView === 'vitals' && (
            <VitalsForm key="vitals" onTriageComplete={handleTriageComplete} />
          )}
          {currentView === 'results' && triageResult && (
            <TriageResult
              key="results"
              result={triageResult}
              vitals={patientVitals!}
              onViewHospitals={handleViewHospitals}
              onViewDashboard={handleViewDashboard}
              onNewAssessment={handleNewAssessment}
            />
          )}
          {currentView === 'hospitals' && (
            <HospitalFinder
              key="hospitals"
              triageLevel={triageResult?.triage_level || 'LOW'}
              onBack={() => setCurrentView('results')}
            />
          )}
          {currentView === 'dashboard' && (
            <Dashboard key="dashboard" />
          )}
        </AnimatePresence>
      </main>

      {triageResult && (triageResult.triage_level === 'HIGH' || triageResult.triage_level === 'CRITICAL') && (
        <EmergencySOS
          triageLevel={triageResult.triage_level}
          onFindHospitals={handleViewHospitals}
        />
      )}

      {/* AI Healthcare Assistant — always mounted, context-aware */}
      <ChatAssistant
        vitals={patientVitals}
        triageResult={triageResult}
        autoOpen={true}
      />
    </div>
  );
}

export default App;
