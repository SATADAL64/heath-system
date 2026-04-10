import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Heart, Activity, Thermometer, TrendingUp, AlertCircle, BarChart3 } from 'lucide-react';
import { getHistory } from '../../services/api';

const customTooltipStyle = {
  backgroundColor: 'rgba(15, 23, 42, 0.9)',
  border: '1px solid rgba(6, 182, 212, 0.2)',
  borderRadius: '8px',
  padding: '8px 12px',
  color: '#e2e8f0',
  fontSize: '12px',
};

function avg(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function formatTime(ts: string, index: number): string {
  try {
    const d = new Date(ts);
    return d.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  } catch {
    return `#${index + 1}`;
  }
}

export default function Dashboard() {
  const [historyData, setHistoryData] = useState<any[]>([]);

  useEffect(() => {
    getHistory()
      .then(data => setHistoryData(data))
      .catch(() => setHistoryData([]));
  }, []);

  const hasData = historyData.length > 0;

  // Compute all chart data and stats from real history
  const { statsCards, heartRateChartData, bpChartData, riskScoreChartData, painChartData, riskDistData } = useMemo(() => {
    if (!hasData) {
      // Fallback: show "No data" state
      return {
        statsCards: [
          { icon: Heart, label: 'Avg Heart Rate', value: '— bpm', trend: '—', color: 'text-red-400' },
          { icon: Activity, label: 'Avg BP', value: '— mmHg', trend: '—', color: 'text-primary-400' },
          { icon: AlertCircle, label: 'Avg Pain Level', value: '—/10', trend: '—', color: 'text-amber-400' },
          { icon: TrendingUp, label: 'Avg Risk Score', value: '—%', trend: '—', color: 'text-emerald-400' },
        ],
        heartRateChartData: [],
        bpChartData: [],
        riskScoreChartData: [],
        painChartData: [],
        riskDistData: [
          { name: 'Low', value: 0, color: '#10b981' },
          { name: 'Medium', value: 0, color: '#f59e0b' },
          { name: 'High', value: 0, color: '#f97316' },
          { name: 'Critical', value: 0, color: '#ef4444' },
        ],
      };
    }

    // Sort oldest first for chronological charts
    const sorted = [...historyData].reverse();

    // Extract vitals arrays
    const heartRates = sorted.map(r => r.vitals?.heart_rate).filter((v): v is number => v != null);
    const bps = sorted.map(r => r.vitals?.systolic_blood_pressure).filter((v): v is number => v != null);
    const pains = sorted.map(r => r.vitals?.pain_level).filter((v): v is number => v != null);
    const risks = sorted.map(r => r.risk_score).filter((v): v is number => v != null);

    // Compute averages
    const avgHR = Math.round(avg(heartRates));
    const avgBP = Math.round(avg(bps));
    const avgPain = avg(pains).toFixed(1);
    const avgRisk = Math.round(avg(risks));

    // Compute trend (compare last entry vs average — positive means above avg)
    const lastHR = heartRates.length > 0 ? heartRates[heartRates.length - 1] : 0;
    const lastBP = bps.length > 0 ? bps[bps.length - 1] : 0;
    const lastPain = pains.length > 0 ? pains[pains.length - 1] : 0;
    const lastRisk = risks.length > 0 ? risks[risks.length - 1] : 0;

    const hrTrend = avgHR > 0 ? (((lastHR - avgHR) / avgHR) * 100).toFixed(0) : '0';
    const bpTrend = avgBP > 0 ? (((lastBP - avgBP) / avgBP) * 100).toFixed(0) : '0';
    const painTrend = (lastPain - parseFloat(avgPain)).toFixed(1);
    const riskTrend = avgRisk > 0 ? (((lastRisk - avgRisk) / avgRisk) * 100).toFixed(0) : '0';

    const formatTrend = (val: string) => {
      const n = parseFloat(val);
      return n >= 0 ? `+${val}%` : `${val}%`;
    };

    const cards = [
      { icon: Heart, label: 'Avg Heart Rate', value: `${avgHR} bpm`, trend: formatTrend(hrTrend), color: 'text-red-400' },
      { icon: Activity, label: 'Avg BP', value: `${avgBP} mmHg`, trend: formatTrend(bpTrend), color: 'text-primary-400' },
      { icon: AlertCircle, label: 'Avg Pain Level', value: `${avgPain}/10`, trend: `${parseFloat(painTrend) >= 0 ? '+' : ''}${painTrend}`, color: 'text-amber-400' },
      { icon: TrendingUp, label: 'Avg Risk Score', value: `${avgRisk}%`, trend: formatTrend(riskTrend), color: 'text-emerald-400' },
    ];

    // Build chart data from history
    const hrChart = sorted.map((r, i) => ({
      time: formatTime(r.timestamp, i),
      value: r.vitals?.heart_rate ?? 0,
    }));

    const bpChart = sorted.map((r, i) => ({
      time: formatTime(r.timestamp, i),
      systolic: r.vitals?.systolic_blood_pressure ?? 0,
      diastolic: Math.round((r.vitals?.systolic_blood_pressure ?? 120) * 0.65), // Estimate diastolic
    }));

    const riskChart = sorted.map((r, i) => ({
      time: formatTime(r.timestamp, i),
      score: r.risk_score ?? 0,
    }));

    const painChart = sorted.map((r, i) => ({
      time: formatTime(r.timestamp, i),
      level: r.vitals?.pain_level ?? 0,
    }));

    // Risk distribution from actual data
    const total = historyData.length;
    const lowCount = historyData.filter(r => r.triage_level === 'LOW').length;
    const medCount = historyData.filter(r => r.triage_level === 'MEDIUM').length;
    const highCount = historyData.filter(r => r.triage_level === 'HIGH').length;
    const critCount = historyData.filter(r => r.triage_level === 'CRITICAL').length;

    const distData = [
      { name: 'Low', value: Math.round((lowCount / total) * 100), color: '#10b981' },
      { name: 'Medium', value: Math.round((medCount / total) * 100), color: '#f59e0b' },
      { name: 'High', value: Math.round((highCount / total) * 100), color: '#f97316' },
      { name: 'Critical', value: Math.round((critCount / total) * 100), color: '#ef4444' },
    ];

    return {
      statsCards: cards,
      heartRateChartData: hrChart,
      bpChartData: bpChart,
      riskScoreChartData: riskChart,
      painChartData: painChart,
      riskDistData: distData,
    };
  }, [historyData, hasData]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen px-4 pt-24 pb-16"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white mb-2">
            Health <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-dark-400">Patient health analytics and monitoring overview</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statsCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-card p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
                <span className={`text-xs font-mono ${stat.trend.startsWith('-') ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {stat.trend}
                </span>
              </div>
              <div className="text-2xl font-display font-bold text-white">{stat.value}</div>
              <div className="text-xs text-dark-400 mt-1">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Heart Rate Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <Heart className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider">Heart Rate History</h3>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={heartRateChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.3)" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  dot={{ fill: '#ef4444', r: 4, strokeWidth: 2, stroke: '#0f172a' }}
                  activeDot={{ r: 6, fill: '#ef4444', stroke: '#0f172a', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Blood Pressure Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <Activity className="w-4 h-4 text-primary-400" />
              <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider">Blood Pressure Trend</h3>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={bpChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.3)" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="systolic"
                  stroke="#06b6d4"
                  fill="url(#systolicGradient)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="diastolic"
                  stroke="#14b8a6"
                  fill="url(#diastolicGradient)"
                  strokeWidth={2}
                />
                <defs>
                  <linearGradient id="systolicGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="diastolicGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Risk Score History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider">Risk Score History</h3>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={riskScoreChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.3)" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} domain={[0, 100]} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                  {riskScoreChartData.map((entry: any) => (
                    <Cell
                      key={entry.time}
                      fill={
                        entry.score >= 80 ? '#ef4444' :
                        entry.score >= 60 ? '#f97316' :
                        entry.score >= 40 ? '#f59e0b' : '#10b981'
                      }
                      opacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Risk Distribution Donut + Pain Trend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <AlertCircle className="w-4 h-4 text-orange-400" />
              <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider">Risk Distribution</h3>
            </div>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie
                    data={riskDistData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {riskDistData.map((entry: any) => (
                      <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={customTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {riskDistData.map((item: any) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-sm text-dark-300">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-white">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Pain Trend - Full Width */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="glass-card p-6 mt-6"
        >
          <div className="flex items-center gap-2 mb-6">
            <Thermometer className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider">Pain Level Trend</h3>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={painChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.3)" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} domain={[0, 10]} />
              <Tooltip contentStyle={customTooltipStyle} />
              <Area
                type="monotone"
                dataKey="level"
                stroke="#a855f7"
                fill="url(#painGradient)"
                strokeWidth={2.5}
                dot={{ fill: '#a855f7', r: 4, strokeWidth: 2, stroke: '#0f172a' }}
              />
              <defs>
                <linearGradient id="painGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Recent Assessments from API */}
        {historyData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="glass-card p-6 mt-6"
          >
            <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider mb-4">Recent Assessments</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dark-700/50">
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">Date</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">HR</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">BP</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">Temp</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">Pain</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">Risk</th>
                    <th className="text-left py-2 px-3 text-dark-400 font-medium">Level</th>
                  </tr>
                </thead>
                <tbody>
                  {historyData.slice(0, 10).map((record: any, i: number) => (
                    <tr key={i} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                      <td className="py-2 px-3 text-dark-300 font-mono text-xs">
                        {new Date(record.timestamp).toLocaleDateString()}
                      </td>
                      <td className="py-2 px-3 text-white">{record.vitals?.heart_rate || '-'}</td>
                      <td className="py-2 px-3 text-white">{record.vitals?.systolic_blood_pressure || '-'}</td>
                      <td className="py-2 px-3 text-white">{record.vitals?.body_temperature || '-'}°C</td>
                      <td className="py-2 px-3 text-white">{record.vitals?.pain_level || '-'}/10</td>
                      <td className="py-2 px-3 text-white font-semibold">{record.risk_score}%</td>
                      <td className="py-2 px-3">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          record.triage_level === 'CRITICAL' ? 'bg-red-500/20 text-red-400' :
                          record.triage_level === 'HIGH' ? 'bg-orange-500/20 text-orange-400' :
                          record.triage_level === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-emerald-500/20 text-emerald-400'
                        }`}>{record.triage_level}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
