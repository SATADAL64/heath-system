import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ArrowRight, Shield, Brain, Zap, Clock, Activity, Heart, Thermometer } from 'lucide-react';

interface LandingProps {
  onStartTriage: () => void;
}

export default function Landing({ onStartTriage }: LandingProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const heartbeatRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(titleRef.current, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1 })
        .fromTo(subtitleRef.current, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, '-=0.5')
        .fromTo(ctaRef.current, { y: 30, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.6 }, '-=0.4');

      // Heartbeat line animation
      if (heartbeatRef.current) {
        const path = heartbeatRef.current.querySelector('.heartbeat-path');
        if (path) {
          const length = (path as SVGPathElement).getTotalLength();
          gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
          gsap.to(path, { strokeDashoffset: 0, duration: 2, ease: 'none', repeat: -1 });
        }
      }

      // Floating particles
      gsap.utils.toArray<HTMLElement>('.floating-particle').forEach((particle, i) => {
        gsap.to(particle, {
          y: `random(-30, 30)`,
          x: `random(-20, 20)`,
          duration: `random(3, 6)`,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.3,
        });
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const features = [
    { icon: Brain, title: 'AI-Powered Analysis', desc: 'ML model trained on medical triage data for instant risk assessment' },
    { icon: Shield, title: 'Emergency Detection', desc: 'Real-time critical condition detection with automated SOS alerts' },
    { icon: Zap, title: 'Instant Triage', desc: 'Sub-second risk classification across 4 urgency levels' },
    { icon: Clock, title: 'Hospital Routing', desc: 'Auto-locate nearest hospitals with ETA and emergency availability' },
  ];

  const stats = [
    { value: '99.2%', label: 'Accuracy' },
    { value: '<1s', label: 'Response' },
    { value: '50K+', label: 'Assessments' },
    { value: '24/7', label: 'Available' },
  ];

  return (
    <motion.div
      ref={heroRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen"
    >
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-4 pt-24 pb-16 overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950" />
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-[150px] animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-accent-500/8 rounded-full blur-[130px] animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/5 rounded-full blur-[180px]" />
        </div>

        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="floating-particle absolute w-1 h-1 rounded-full bg-primary-400/30"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
            />
          ))}
        </div>

        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(6,182,212,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.3) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-primary-400 animate-pulse" />
            <span className="text-sm font-medium text-primary-300">AI-Powered Healthcare</span>
          </motion.div>

          {/* Title */}
          <h1 ref={titleRef} className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-display font-black tracking-tight mb-6 opacity-0">
            <span className="text-white">Care</span>
            <span className="gradient-text">Lens</span>
            <span className="text-white"> AI</span>
          </h1>

          {/* Subtitle */}
          <p ref={subtitleRef} className="text-lg sm:text-xl md:text-2xl text-dark-300 max-w-2xl mx-auto mb-10 font-light opacity-0 text-balance">
            AI-Powered Smart Health Triage System — Instant risk assessment,
            intelligent routing, and emergency response.
          </p>

          {/* Heartbeat SVG */}
          <div className="flex justify-center mb-10">
            <svg ref={heartbeatRef} width="300" height="60" viewBox="0 0 300 60" className="opacity-40">
              <path
                className="heartbeat-path"
                d="M0,30 L60,30 L75,30 L85,10 L95,50 L105,5 L115,55 L125,20 L135,30 L150,30 L300,30"
                fill="none"
                stroke="url(#heartGradient)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="heartGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
                  <stop offset="30%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#14b8a6" />
                  <stop offset="70%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* CTA Button */}
          <button
            ref={ctaRef}
            onClick={onStartTriage}
            className="btn-primary text-lg px-8 py-4 rounded-xl inline-flex items-center gap-3 opacity-0 cursor-pointer group"
          >
            Start Triage Assessment
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="glass-card-light text-center p-6"
              >
                <div className="text-3xl md:text-4xl font-display font-bold gradient-text mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-dark-400 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
              Intelligent Health <span className="gradient-text">Triage</span>
            </h2>
            <p className="text-dark-400 text-lg max-w-xl mx-auto">
              Powered by machine learning trained on real medical datasets
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="glass-card p-8 group hover:border-primary-400/30 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center mb-5 group-hover:from-primary-500/30 group-hover:to-accent-500/30 transition-all">
                  <feature.icon className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="text-xl font-display font-semibold text-white mb-3">{feature.title}</h3>
                <p className="text-dark-400 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard Preview Section */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="glass-card p-8 md:p-12"
          >
            <div className="grid grid-cols-3 gap-4 mb-8">
              <MockVitalCard icon={<Heart className="w-5 h-5 text-red-400" />} label="Heart Rate" value="72 bpm" status="normal" />
              <MockVitalCard icon={<Activity className="w-5 h-5 text-primary-400" />} label="Blood Pressure" value="120/80" status="normal" />
              <MockVitalCard icon={<Thermometer className="w-5 h-5 text-amber-400" />} label="Temperature" value="37.0°C" status="normal" />
            </div>

            {/* Mock ECG line */}
            <div className="h-24 relative overflow-hidden rounded-lg bg-dark-900/50 border border-primary-500/10">
              <svg width="100%" height="100%" viewBox="0 0 800 100" preserveAspectRatio="none" className="opacity-30">
                <path
                  d="M0,50 L100,50 L120,50 L140,20 L160,80 L180,10 L200,90 L220,40 L240,50 L340,50 L360,50 L380,20 L400,80 L420,10 L440,90 L460,40 L480,50 L580,50 L600,50 L620,20 L640,80 L660,10 L680,90 L700,40 L720,50 L800,50"
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2"
                />
              </svg>
              <div className="absolute bottom-3 left-4 text-xs text-primary-400/60 font-mono">ECG Monitor — Live Feed</div>
            </div>

            <div className="text-center mt-8">
              <button onClick={onStartTriage} className="btn-primary px-6 py-3 inline-flex items-center gap-2 cursor-pointer">
                Begin Patient Assessment <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-4 border-t border-dark-800/50">
        <div className="max-w-5xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-primary-400" />
            <span className="font-display font-bold text-white">Care<span className="text-primary-400">Lens</span> AI</span>
          </div>
          <p className="text-dark-500 text-sm">
            AI-Powered Health Triage System • Not a diagnostic tool • For demonstration purposes
          </p>
        </div>
      </footer>
    </motion.div>
  );
}

function MockVitalCard({ icon, label, value, status }: { icon: React.ReactNode; label: string; value: string; status: string }) {
  return (
    <div className="glass-card-light p-4 text-center">
      <div className="flex items-center justify-center mb-2">{icon}</div>
      <div className="text-xs text-dark-400 mb-1">{label}</div>
      <div className="text-lg font-display font-bold text-white">{value}</div>
      <div className="text-[10px] text-emerald-400 font-medium uppercase mt-1">{status}</div>
    </div>
  );
}
