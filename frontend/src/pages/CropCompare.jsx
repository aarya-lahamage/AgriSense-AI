import { useState, useEffect } from 'react';
import {
  Scale,
  Plus,
  X,
  Trophy,
  Droplets,
  TrendingUp,
  ShieldCheck,
  Clock,
  Sparkles,
  Info,
  CheckCircle2,
  DollarSign,
  Users,
} from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const AVAILABLE_CROPS = [
  { key: 'soybean', label: 'Soybean', emoji: '🫘' },
  { key: 'cotton', label: 'Cotton', emoji: '☁️' },
  { key: 'wheat', label: 'Wheat', emoji: '🌾' },
  { key: 'rice', label: 'Rice', emoji: '🌾' },
  { key: 'onion', label: 'Onion', emoji: '🧅' },
  { key: 'sugarcane', label: 'Sugarcane', emoji: '🎋' },
  { key: 'tomato', label: 'Tomato', emoji: '🍅' },
  { key: 'grapes', label: 'Grapes', emoji: '🍇' },
];

const DIMENSION_LABELS = {
  water_efficiency: { label: 'Water Efficiency', icon: Droplets, desc: 'Yield output per litre of water' },
  yield_potential: { label: 'Yield Potential', icon: TrendingUp, desc: 'Biomass & harvest output' },
  profitability: { label: 'Profitability Margin', icon: DollarSign, desc: 'Revenue-to-cost ratio' },
  disease_resistance: { label: 'Disease Resistance', icon: ShieldCheck, desc: 'Resilience against common blights' },
  labor_ease: { label: 'Labor Ease', icon: Users, desc: 'Lower manual labor dependency' },
  climate_fit: { label: 'Microclimate Fit', icon: Sparkles, desc: 'Affinity with current farm telemetry' },
};

export default function CropCompare() {
  const { savedLocation } = useFarmLocation();
  const { t } = useLanguage();
  const [selectedKeys, setSelectedKeys] = useState(['soybean', 'cotton']);
  const [compareData, setCompareData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchComparison = (keys) => {
    if (keys.length < 2) return;
    setLoading(true);
    fetch(`${API_BASE}/crop-compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop_keys: keys,
        weather: savedLocation?.weather || { temperature: 28, rainfall: 750 },
      }),
    })
      .then((res) => res.json())
      .then((data) => setCompareData(data))
      .catch((err) => console.error('Failed to compare crops:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComparison(selectedKeys);
  }, [selectedKeys, savedLocation]);

  const toggleCrop = (key) => {
    if (selectedKeys.includes(key)) {
      if (selectedKeys.length <= 2) return; // Keep at least 2
      setSelectedKeys(selectedKeys.filter((k) => k !== key));
    } else {
      if (selectedKeys.length >= 4) return; // Max 4
      setSelectedKeys([...selectedKeys, key]);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Scale size={13} />
              <ShinyText text={t.cropComparePage.badge} speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.pages.cropCompareTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1 max-w-xl">
              {t.pages.cropCompareSub}
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/25 text-xs text-white flex items-center gap-2">
            <Trophy size={16} className="text-[#BEF264]" />
            <span>{t.cropComparePage.benchmarkHint}</span>
          </div>
        </div>
      </div>

      {/* Crop Selector Pills */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.15)"
        borderColor="rgba(132, 204, 22, 0.3)"
        className="p-5 border border-[#E2EAE0]"
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-[#647868] block mb-3">
          {t.cropComparePage.selectPrompt}
        </span>
        <div className="flex flex-wrap gap-2.5">
          {AVAILABLE_CROPS.map((c) => {
            const isSelected = selectedKeys.includes(c.key);
            return (
              <button
                key={c.key}
                onClick={() => toggleCrop(c.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#1B4332] text-white font-bold shadow-[0_0_15px_rgba(132,204,22,0.35)]'
                    : 'bg-[#F3F7F1] text-[#3D5242] hover:bg-[#EBF2E8] hover:text-[#14331B] border border-[#E2EAE0]'
                }`}
              >
                <span>{c.emoji}</span>
                <span>{t.cropComparePage.crops[c.key] || c.label}</span>
                {isSelected ? (
                  <span className="w-4 h-4 rounded-full bg-black/20 flex items-center justify-center text-[10px]">✓</span>
                ) : (
                  <Plus size={12} className="opacity-50" />
                )}
              </button>
            );
          })}
        </div>
      </SpotlightCard>

      {/* Comparison Grid */}
      {loading ? (
        <div className="agri-glass-card p-12 text-center text-xs text-[#647868]">
          <div className="w-8 h-8 border-2 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto mb-3" />
          {t.cropComparePage.loading}
        </div>
      ) : compareData?.crops ? (
        <div className="space-y-6">
          {/* Dimension Radar Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(DIMENSION_LABELS).map(([dimKey, meta]) => {
              const Icon = meta.icon;
              const winnerKey = compareData.winners?.[dimKey];
              const winnerCrop = compareData.crops.find((c) => c.key === winnerKey);
              return (
                <SpotlightCard
                  key={dimKey}
                  spotlightColor="rgba(132, 204, 22, 0.15)"
                  className="p-4 border border-[#E2EAE0] flex flex-col justify-between"
                >
                  <div>
                    <div className="w-7 h-7 rounded-lg bg-[#84CC16]/20 text-[#1B4332] flex items-center justify-center mb-2">
                      <Icon size={14} />
                    </div>
                    <span className="text-[11px] font-bold text-[#14331B] block">{t.cropComparePage.dimensions[dimKey]?.label || meta.label}</span>
                    <span className="text-[9px] text-[#647868] leading-tight block mt-0.5">{t.cropComparePage.dimensions[dimKey]?.desc || meta.desc}</span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#EEF2EC] flex items-center gap-1.5 text-xs text-[#15803D] font-semibold">
                    <Trophy size={12} />
                    <span className="truncate">{winnerCrop ? (t.cropComparePage.crops[winnerCrop.key] || winnerCrop.label) : '—'}</span>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>

          {/* Side-by-Side Detailed Columns */}
          <div className={`grid grid-cols-1 ${
            compareData.crops.length === 4 ? 'md:grid-cols-4' :
            compareData.crops.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
          } gap-4`}>
            {compareData.crops.map((crop) => {
              const isBestOverall = crop.key === compareData.best_overall;
              return (
                <SpotlightCard
                  key={crop.key}
                  spotlightColor="rgba(132, 204, 22, 0.18)"
                  borderColor={isBestOverall ? 'rgba(132, 204, 22, 0.6)' : 'rgba(255, 255, 255, 0.1)'}
                  className={`p-6 border space-y-4 relative ${
                    isBestOverall ? 'bg-gradient-to-b from-[#142311] to-[#0B1309] shadow-xl' : 'border-[#E2EAE0]'
                  }`}
                >
                  {isBestOverall && (
                    <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#1B4332] text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm">
                      <Trophy size={11} />
                      <span>{t.cropComparePage.bestOverall}</span>
                    </div>
                  )}

                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2.5 rounded-2xl bg-[#F3F7F1] border border-[#E2EAE0]">{crop.emoji}</span>
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#14331B]">{t.cropComparePage.crops[crop.key] || crop.label}</h3>
                      <span className="text-xs text-[#647868]">{crop.season} ({crop.season_months})</span>
                    </div>
                  </div>

                  {/* Overall Score Meter */}
                  <div className="bg-[#F7FAF5] p-3 rounded-2xl border border-[#E2EAE0]">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#647868]">{t.cropComparePage.fitIndex}</span>
                      <span className="text-[#15803D] font-bold">{crop.overall_score} / 100</span>
                    </div>
                    <div className="w-full bg-[#EBF2E8] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#65A30D] to-[#84CC16] h-full rounded-full transition-all duration-500"
                        style={{ width: `${crop.overall_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Metrics Table */}
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.duration}</span>
                      <span className="font-semibold text-[#14331B]">{crop.duration_days} {t.cropComparePage.days}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.waterReq}</span>
                      <span className="font-semibold text-sky-700">{crop.water_need} mm ({crop.water_category})</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.avgYield}</span>
                      <span className="font-semibold text-emerald-700">{crop.avg_yield_tonnes_ha} {t.cropComparePage.tonnesHa}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.mspRate}</span>
                      <span className="font-semibold text-[#14331B]">₹{crop.avg_msp_per_quintal} {t.cropComparePage.perQuintal}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.inputCost}</span>
                      <span className="font-semibold text-amber-700">₹{crop.input_cost_per_acre.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.laborIntensity}</span>
                      <span className="font-semibold text-[#14331B]">{crop.labor_intensity}%</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.diseaseRisk}</span>
                      <span className={`font-semibold ${crop.disease_risk >= 70 ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {crop.disease_risk}%
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#EEF2EC]">
                      <span className="text-[#647868]">{t.cropComparePage.irrigationMethod}</span>
                      <span className="font-semibold text-[#14331B]">{crop.irrigation_method}</span>
                    </div>
                  </div>

                  {/* Suitable Soils */}
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#647868] tracking-wider block mb-1">
                      {t.cropComparePage.compatibleSoils}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {crop.soil_types.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-[#F3F7F1] border border-[#E2EAE0] text-[10px] text-[#2D4734]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Fun Fact / Agronomy Note */}
                  <div className="bg-[#F7FAF5] p-3 rounded-xl border border-[#E2EAE0] text-[11px] text-[#5A6F5E] flex items-start gap-2">
                    <Info size={14} className="text-[#15803D] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{crop.fun_fact}</p>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
