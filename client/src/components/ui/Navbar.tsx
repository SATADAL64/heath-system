import { motion } from 'framer-motion';
import { Activity, Home, BarChart3, PlusCircle } from 'lucide-react';
import type { AppView } from '../../types';

interface NavbarProps {
  currentView: AppView;
  onHome: () => void;
  onDashboard: () => void;
  onNewAssessment: () => void;
}

export default function Navbar({ currentView, onHome, onDashboard, onNewAssessment }: NavbarProps) {
  return (
    <motion.nav
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-50 px-4 py-3"
    >
      <div className="max-w-7xl mx-auto">
        <div className="glass-card px-6 py-3 flex items-center justify-between">
          {/* Logo */}
          <button onClick={onHome} className="flex items-center gap-2.5 group cursor-pointer">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/40 transition-shadow">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg text-white tracking-tight">Care<span className="text-primary-400">Lens</span></span>
              <span className="text-[10px] font-semibold text-primary-400 ml-1.5 bg-primary-400/10 px-1.5 py-0.5 rounded-full">AI</span>
            </div>
          </button>

          {/* Navigation */}
          <div className="flex items-center gap-1">
            <NavButton
              active={currentView === 'landing'}
              onClick={onHome}
              icon={<Home className="w-4 h-4" />}
              label="Home"
            />
            <NavButton
              active={currentView === 'dashboard'}
              onClick={onDashboard}
              icon={<BarChart3 className="w-4 h-4" />}
              label="Dashboard"
            />
            <button
              onClick={onNewAssessment}
              className="ml-2 flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary-500 to-accent-500 text-white text-sm font-semibold hover:shadow-lg hover:shadow-primary-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">New Assessment</span>
            </button>
          </div>
        </div>
      </div>
    </motion.nav>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
        active
          ? 'text-primary-400 bg-primary-400/10'
          : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
