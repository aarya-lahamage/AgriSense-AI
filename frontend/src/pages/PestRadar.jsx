import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Bug,
  Calendar,
  AlertTriangle,
  Droplets,
  Thermometer,
  ChevronRight,
  Info,
  CheckCircle2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';
import AnimatedCounter from '../components/AnimatedCounter';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const CROPS = [
  { key: 'cotton', label: 'Cotton (कापूस)', icon: '☁️' },
  { key: 'soybean', label: 'Soybean (सोयाबीन)', icon: '🫘' },
  { key: 'rice', label: 'Rice / Paddy (भात)', icon: '🌾' },
  { key: 'wheat', label: 'Wheat (गहू)', icon: '🌾' },
  { key: 'sugarcane', label: 'Sugarcane (ऊस)', icon: '🎋' },
  { key: 'tomato', label: 'Tomato (टोमॅटो)', icon: '🍅' },
  { key: 'onion', label: 'Onion (कांदा)', icon: '🧅' },
  { key: 'grapes', label: 'Grapes (द्राक्षे)', icon: '🍇' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function PestRadar() {
  const { savedLocation } = useFarmLocation();
  const [selectedCrop, setSelectedCrop] = useState('cotton');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [radarData, setRadarData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Weather parameters from saved farm location or defaults
  const temp = savedLocation?.weather?.temperature ?? 28;
  const humidity = savedLocation?.weather?.humidity ?? 60;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      month: String(currentMonth),
      temperature: String(temp),
      humidity: String(humidity),
    });

    fetch(`${API_BASE}/pest-radar/${selectedCrop}?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setRadarData(data))
      .catch((err) => console.error('Failed to load pest radar:', err))
      .finally(() => setLoading(false));
  }, [selectedCrop, currentMonth, temp, humidity]);

  const getRiskColor = (level) => {
    switch (level) {
      case 'critical':
        return { text: 'text-rose-400', bg: 'bg-rose-500/20', border: 'border-rose-500/40', badge: 'bg-rose-500 text-white' };
      case 'high':
        return { text: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/40', badge: 'bg-amber-500 text-black' };
      case 'moderate':
        return { text: 'text-yellow-300', bg: 'bg-yellow-500/20', border: 'border-yellow-500/30', badge: 'bg-yellow-500 text-black' };
      default:
        return { text: 'text-[#84CC16]', bg: 'bg-[#84CC16]/20', border: 'border-[#84CC16]/30', badge: 'bg-[#84CC16] text-black' };
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0C150A] via-[#162512] to-[#1F331A] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-white/10">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <ShieldAlert size={13} />
              <ShinyText text="Bio-Climatic Intelligence" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#FDFAF2]">
              Pest &amp; Disease Risk Radar
            </h2>
            <p className="text-xs sm:text-sm text-[#A3B39C] mt-1 max-w-xl">
              12-month phenological disease outbreak calendar combined with hyper-local microclimate alerts for Maharashtra crops.
            </p>
          </div>

          {/* Quick Weather Snapshot */}
          <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-xs text-[#A3B39C] self-start md:self-auto">
            <div className="flex items-center gap-1">
              <Thermometer size={14} className="text-[#84CC16]" />
              <span className="font-semibold text-white">{temp}°C</span>
            </div>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-1">
              <Droplets size={14} className="text-sky-400" />
              <span className="font-semibold text-white">{humidity}% RH</span>
            </div>
            <span className="text-white/20">|</span>
            <div className="flex items-center gap-1">
              <Calendar size={14} className="text-amber-400" />
              <span className="font-semibold text-white">{MONTHS[currentMonth - 1]}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls: Crop Selector & Month Slider */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.15)"
        borderColor="rgba(132, 204, 22, 0.3)"
        className="p-5 border border-white/10 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8E9B85]">
            Target Crop
          </span>
          <div className="flex flex-wrap gap-2">
            {CROPS.map((c) => (
              <button
                key={c.key}
                onClick={() => setSelectedCrop(c.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  selectedCrop === c.key
                    ? 'bg-[#84CC16] text-[#070B06] shadow-[0_0_12px_rgba(132,204,22,0.4)]'
                    : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                <span>{c.icon}</span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Month Selector Pills */}
        <div className="pt-2 border-t border-white/5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8E9B85]">
              Observation Month
            </span>
            <button
              onClick={() => setCurrentMonth(new Date().getMonth() + 1)}
              className="text-[11px] text-[#84CC16] hover:underline"
            >
              Reset to Current ({MONTHS[new Date().getMonth()]})
            </button>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {MONTHS.map((m, idx) => {
              const mNum = idx + 1;
              const isSelected = currentMonth === mNum;
              const isRealCurrent = new Date().getMonth() + 1 === mNum;
              return (
                <button
                  key={m}
                  onClick={() => setCurrentMonth(mNum)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition text-center relative ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#84CC16] to-[#65A30D] text-[#070B06] font-bold shadow-md'
                      : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white border border-white/5'
                  }`}
                >
                  {m}
                  {isRealCurrent && !isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#84CC16]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </SpotlightCard>

      {/* Radar Overview Stats */}
      {radarData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Field Threat Level
                </span>
                <div className="text-2xl font-serif font-bold capitalize mt-1 flex items-center gap-2">
                  <span className={getRiskColor(radarData.overall_level).text}>
                    {radarData.overall_level}
                  </span>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${getRiskColor(radarData.overall_level).badge}`}>
                    {radarData.overall_risk}% Max
                  </span>
                </div>
              </div>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${getRiskColor(radarData.overall_level).bg} ${getRiskColor(radarData.overall_level).text}`}>
                <ShieldAlert size={20} />
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Active Outbreak Threats
                </span>
                <div className="text-2xl font-serif font-bold text-[#FDFAF2] mt-1 flex items-baseline gap-1.5">
                  <AnimatedCounter value={radarData.active_threats} duration={800} />
                  <span className="text-xs text-[#8E9B85] font-normal">of {radarData.pests.length} pathogens</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <AlertTriangle size={20} />
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Weather Amplification
                </span>
                <div className="text-sm font-semibold text-[#BEF264] mt-1 flex items-center gap-1.5">
                  <Zap size={14} className="text-[#84CC16]" />
                  <span>{radarData.pests.some(p => p.weather_boost > 0) ? 'Weather Actively Elevating Risk' : 'Benign Microclimate'}</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#84CC16]/20 text-[#BEF264] flex items-center justify-center">
                <Sparkles size={20} />
              </div>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* Pest Cards List */}
      <div className="space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#FDFAF2] flex items-center gap-2">
          <Bug size={18} className="text-[#84CC16]" />
          <span>Scouted Pathogens &amp; Outbreak Heatmaps</span>
        </h3>

        {loading ? (
          <div className="agri-glass-card p-12 text-center text-xs text-[#8E9B85]">
            <div className="w-8 h-8 border-2 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto mb-3" />
            Analyzing agricultural pathogen bio-calendar...
          </div>
        ) : (
          radarData?.pests?.map((pest) => {
            const riskStyle = getRiskColor(pest.risk_level);
            return (
              <SpotlightCard
                key={pest.name}
                spotlightColor="rgba(132, 204, 22, 0.14)"
                borderColor={pest.adjusted_risk >= 50 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(132, 204, 22, 0.3)'}
                className="p-6 border border-white/10 space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl p-2 bg-white/5 rounded-2xl border border-white/10">{pest.icon}</span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-base font-serif font-bold text-[#FDFAF2]">{pest.name}</h4>
                        <span className="text-xs text-[#8E9B85]">({pest.hindi})</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white/80 border border-white/10">
                          {pest.type}
                        </span>
                      </div>
                      <p className="text-xs text-[#A3B39C] mt-0.5">
                        <span className="text-[#84CC16] font-semibold">Critical Window:</span> {pest.critical_stage}
                      </p>
                    </div>
                  </div>

                  {/* Current Risk Badge */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1">
                    <span className="text-[10px] uppercase font-bold text-[#8E9B85]">Risk Level</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-serif font-bold ${riskStyle.text}`}>
                        {pest.adjusted_risk}%
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${riskStyle.badge}`}>
                        {pest.risk_level}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Weather boost notification if present */}
                {pest.weather_boost > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300 flex items-start gap-2">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <span className="font-semibold">Microclimate Alert (+{pest.weather_boost}% Risk Boost): </span>
                      {pest.weather_factors.join('; ')}
                    </div>
                  </div>
                )}

                {/* 12-Month Outbreak Heatmap */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#8E9B85] uppercase tracking-wider block">
                    12-Month Outbreak Phenology Profile
                  </span>
                  <div className="grid grid-cols-12 gap-1 pt-1">
                    {pest.monthly_data.map((m) => {
                      const isHigh = m.risk >= 60;
                      const isMed = m.risk >= 30;
                      return (
                        <div key={m.month} className="flex flex-col items-center gap-1">
                          <div
                            className={`w-full h-8 rounded-md flex items-center justify-center text-[10px] font-bold transition-transform ${
                              m.is_current ? 'ring-2 ring-white scale-105 shadow-md' : ''
                            } ${
                              isHigh
                                ? 'bg-gradient-to-t from-rose-600 to-rose-500 text-white'
                                : isMed
                                ? 'bg-gradient-to-t from-amber-600 to-amber-500 text-white'
                                : m.risk > 0
                                ? 'bg-gradient-to-t from-[#2A4020] to-[#3B5B2D] text-white/70'
                                : 'bg-white/5 text-white/30'
                            }`}
                            title={`${m.month_name}: ${m.risk}% baseline risk`}
                          >
                            {m.risk > 0 ? `${m.risk}` : '—'}
                          </div>
                          <span className={`text-[9px] font-semibold ${m.is_current ? 'text-[#84CC16]' : 'text-white/40'}`}>
                            {m.month_name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Agronomic Action Banner */}
                <div className="bg-[#0B1309]/90 border border-white/10 rounded-xl p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-[#84CC16] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-bold text-[#84CC16] uppercase tracking-wider text-[10px] block mb-0.5">
                      Recommended Control Protocol
                    </span>
                    <span className="text-[#D1DAC9] leading-relaxed">{pest.action}</span>
                  </div>
                </div>
              </SpotlightCard>
            );
          })
        )}
      </div>
    </div>
  );
}
