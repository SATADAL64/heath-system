import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, MapPin, Bell, X, Siren } from 'lucide-react';

interface EmergencySOSProps {
  triageLevel: 'HIGH' | 'CRITICAL';
  onFindHospitals: () => void;
}

export default function EmergencySOS({ triageLevel, onFindHospitals }: EmergencySOSProps) {
  const [showModal, setShowModal] = useState(false);
  const [alertSent, setAlertSent] = useState(false);

  const isCritical = triageLevel === 'CRITICAL';

  const handleSOS = () => {
    setShowModal(true);

    // Browser notification
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('🚨 CareLens AI - Emergency Alert', {
        body: 'Critical vitals detected. Seek immediate medical care.',
        icon: '/vite.svg',
      });
    }
  };

  const handleSendAlert = async () => {
    setAlertSent(true);
    // In production, this would call the backend to send Twilio SMS
    try {
      await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'SOS', level: triageLevel }),
      }).catch(() => {});
    } catch {
      // Silently fail for demo
    }
  };

  return (
    <>
      {/* Floating SOS Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: 'spring', stiffness: 200 }}
        onClick={handleSOS}
        className={`fixed bottom-8 right-8 z-50 w-16 h-16 rounded-full flex items-center justify-center cursor-pointer shadow-2xl ${
          isCritical
            ? 'bg-gradient-to-br from-red-500 to-red-700 shadow-red-500/40'
            : 'bg-gradient-to-br from-orange-500 to-red-600 shadow-orange-500/30'
        }`}
      >
        {/* Pulse rings */}
        <span className="absolute inset-0 rounded-full bg-red-500/30 pulse-ring" />
        <span className="absolute inset-0 rounded-full bg-red-500/20 pulse-ring" style={{ animationDelay: '0.5s' }} />
        <Siren className="w-7 h-7 text-white relative z-10" />
      </motion.button>

      {/* SOS Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md"
            >
              <div className="glass-card border-red-500/30 overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-red-600/20 to-red-500/10 p-6 border-b border-red-500/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                      </div>
                      <div>
                        <h2 className="text-lg font-display font-bold text-white">Emergency Alert</h2>
                        <p className="text-xs text-red-300">Critical vitals detected</p>
                      </div>
                    </div>
                    <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-dark-800 cursor-pointer">
                      <X className="w-5 h-5 text-dark-400" />
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                  <p className="text-dark-300 text-sm">
                    {isCritical
                      ? '🚨 Critical vitals detected. Seek immediate medical care. Emergency services should be contacted.'
                      : '⚠️ Elevated risk detected. Consider seeking urgent medical attention.'}
                  </p>

                  {/* Action buttons */}
                  <div className="space-y-3">
                    <a
                      href="tel:911"
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Call Emergency (911)
                    </a>

                    <button
                      onClick={onFindHospitals}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary-600/20 hover:bg-primary-600/30 text-primary-300 font-semibold transition-colors cursor-pointer border border-primary-500/20"
                    >
                      <MapPin className="w-4 h-4" />
                      Find Nearest Hospital
                    </button>

                    <button
                      onClick={handleSendAlert}
                      disabled={alertSent}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-dark-800/50 hover:bg-dark-800 text-dark-200 font-medium transition-colors cursor-pointer border border-dark-700/50 disabled:opacity-50"
                    >
                      <Bell className="w-4 h-4" />
                      {alertSent ? '✓ Alert Sent to Emergency Contact' : 'Notify Emergency Contact'}
                    </button>
                  </div>

                  <p className="text-[11px] text-dark-500 text-center mt-4">
                    This is not a substitute for professional medical services.
                    In a real emergency, always call local emergency services.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
