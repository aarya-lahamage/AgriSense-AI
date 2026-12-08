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
import { useLanguage } from '../context/LanguageContext';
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
  const { t } = useLanguage();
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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <ShieldAlert size={13} />
              <ShinyText text={t.pestRadarPage.badge} speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.pages.pestTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1 max-w-xl">
              {t.pages.pestSub}
            </p>
          </div>

          {/* Quick Weather Snapshot */}
          <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-[#E2EAE0] text-xs text-[#5A6F5E] self-start md:self-auto">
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
              <span className="font-semibold text-white">{t.pestRadarPage.months[currentMonth - 1]}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls: Crop Selector & Month Slider */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.15)"
        borderColor="rgba(132, 204, 22, 0.3)"
        className="p-5 border border-[#E2EAE0] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#647868]">
            {t.pestRadarPage.targetCrop}
          </span>
          <div className="flex flex-wrap gap-2">
            {CROPS.map((c) => (
              <button
                key={c.key}
                onClick={() => setSelectedCrop(c.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  selectedCrop === c.key
                    ? 'bg-[#84CC16] text-[#070B06] shadow-[0_0_12px_rgba(132,204,22,0.4)]'
                    : 'bg-[#F3F7F1] text-[#3D5242] hover:bg-[#EBF2E8] hover:text-white border border-[#E2EAE0]'
                }`}
              >
                <span>{c.icon}</span>
                <span>{t.pestRadarPage.crops[c.key] || c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Month Selector Pills */}
        <div className="pt-2 border-t border-[#EEF2EC]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#647868]">
              {t.pestRadarPage.observationMonth}
            </span>
            <button
              onClick={() => setCurrentMonth(new Date().getMonth() + 1)}
              className="text-[11px] text-[#84CC16] hover:underline"
            >
              {t.pestRadarPage.resetCurrent.replace('{month}', t.pestRadarPage.months[new Date().getMonth()])}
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
                      : 'bg-[#F3F7F1] text-[#5A6F5E] hover:bg-[#EBF2E8] hover:text-white border border-[#EEF2EC]'
                  }`}
                >
                  {t.pestRadarPage.months[idx]}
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
            className="p-5 border border-[#E2EAE0]"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#647868] uppercase tracking-wider font-semibold">
                  {t.pestRadarPage.fieldThreatLevel}
                </span>
                <div className="text-2xl font-serif font-bold capitalize mt-1 flex items-center gap-2">
                  <span className={getRiskColor(radarData.overall_level).text}>
                    {t.pestRadarPage.riskLevels[radarData.overall_level] || radarData.overall_level}
                  </span>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${getRiskColor(radarData.overall_level).badge}`}>
                    {radarData.overall_risk}{t.pestRadarPage.maxSuffix}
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
            className="p-5 border border-[#E2EAE0]"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#647868] uppercase tracking-wider font-semibold">
                  {t.pestRadarPage.activeOutbreak}
                </span>
                <div className="text-2xl font-serif font-bold text-[#14331B] mt-1 flex items-baseline gap-1.5">
                  <AnimatedCounter value={radarData.active_threats} duration={800} />
                  <span className="text-xs text-[#647868] font-normal">
                    {t.pestRadarPage.ofPathogens.replace('{count}', radarData.pests.length)}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <AlertTriangle size={20} />
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-[#E2EAE0]"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#647868] uppercase tracking-wider font-semibold">
                  {t.pestRadarPage.weatherAmp}
                </span>
                <div className="text-sm font-semibold text-[#BEF264] mt-1 flex items-center gap-1.5">
                  <Zap size={14} className="text-[#84CC16]" />
                  <span>{radarData.pests.some(p => p.weather_boost > 0) ? t.pestRadarPage.weatherElevating : t.pestRadarPage.benignClimate}</span>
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
        <h3 className="font-serif text-lg font-bold text-[#14331B] flex items-center gap-2">
          <Bug size={18} className="text-[#84CC16]" />
          <span>{t.pestRadarPage.scoutedHeading}</span>
        </h3>

        {loading ? (
          <div className="agri-glass-card p-12 text-center text-xs text-[#647868]">
            <div className="w-8 h-8 border-2 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto mb-3" />
            {t.pestRadarPage.loading}
          </div>
        ) : (
          radarData?.pests?.map((pest) => {
            const riskStyle = getRiskColor(pest.risk_level);
            return (
              <SpotlightCard
                key={pest.name}
                spotlightColor="rgba(132, 204, 22, 0.14)"
                borderColor={pest.adjusted_risk >= 50 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(132, 204, 22, 0.3)'}
                className="p-6 border border-[#E2EAE0] space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2EAE0]">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl p-2 bg-[#F3F7F1] rounded-2xl border border-[#E2EAE0]">{pest.icon}</span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-base font-serif font-bold text-[#14331B]">{pest.name}</h4>
                        <span className="text-xs text-[#647868]">({pest.hindi})</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF2E8] text-[#2D4734] border border-[#E2EAE0]">
                          {pest.type}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A6F5E] mt-0.5">
                        <span className="text-[#84CC16] font-semibold">{t.pestRadarPage.criticalWindow}</span> {pest.critical_stage}
                      </p>
                    </div>
                  </div>

                  {/* Current Risk Badge */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1">
                    <span className="text-[10px] uppercase font-bold text-[#647868]">{t.pestRadarPage.riskLevel}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-base font-serif font-bold ${riskStyle.text}`}>
                        {pest.adjusted_risk}%
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${riskStyle.badge}`}>
                        {t.pestRadarPage.riskLevels[pest.risk_level] || pest.risk_level}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Weather boost notification if present */}
                {pest.weather_boost > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300 flex items-start gap-2">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <span className="font-semibold">
                        {t.pestRadarPage.microclimateAlert.replace('{boost}', pest.weather_boost)}
                      </span>
                      {pest.weather_factors.join('; ')}
                    </div>
                  </div>
                )}

                {/* 12-Month Outbreak Heatmap */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#647868] uppercase tracking-wider block">
                    {t.pestRadarPage.heatmapProfile}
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
                                ? 'bg-gradient-to-t from-[#2A4020] to-[#3B5B2D] text-[#3D5242]'
                                : 'bg-[#F3F7F1] text-white/30'
                            }`}
                            title={`${m.month_name}: ${m.risk}% baseline risk`}
                          >
                            {m.risk > 0 ? `${m.risk}` : '—'}
                          </div>
                          <span className={`text-[9px] font-semibold ${m.is_current ? 'text-[#84CC16]' : 'text-[#7A8B7E]'}`}>
                            {m.month_name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Agronomic Action Banner */}
                <div className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-[#84CC16] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-bold text-[#84CC16] uppercase tracking-wider text-[10px] block mb-0.5">
                      {t.pestRadarPage.controlProtocol}
                    </span>
                    <span className="text-[#3D5242] leading-relaxed">{pest.action}</span>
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
