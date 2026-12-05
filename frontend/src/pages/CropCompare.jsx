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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0C150A] via-[#162512] to-[#1F331A] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-white/10">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Scale size={13} />
              <ShinyText text="Agronomic Decision Support" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#FDFAF2]">
              Multi-Crop Comparison Engine
            </h2>
            <p className="text-xs sm:text-sm text-[#A3B39C] mt-1 max-w-xl">
              Side-by-side benchmarking of 2 to 4 crops across water demand, input costs, profit margins, and microclimate suitability.
            </p>
          </div>

          <div className="bg-black/40 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-xs text-[#BEF264] flex items-center gap-2">
            <Trophy size={16} className="text-[#84CC16]" />
            <span>Select up to 4 crops to benchmark</span>
          </div>
        </div>
      </div>

      {/* Crop Selector Pills */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.15)"
        borderColor="rgba(132, 204, 22, 0.3)"
        className="p-5 border border-white/10"
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-[#8E9B85] block mb-3">
          Select Crops to Compare (2–4 Crops)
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
                    ? 'bg-[#84CC16] text-[#070B06] font-bold shadow-[0_0_15px_rgba(132,204,22,0.35)]'
                    : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                <span>{c.emoji}</span>
                <span>{c.label}</span>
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
        <div className="agri-glass-card p-12 text-center text-xs text-[#8E9B85]">
          <div className="w-8 h-8 border-2 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto mb-3" />
          Calculating agronomic scores &amp; comparative matrices...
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
                  className="p-4 border border-white/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-7 h-7 rounded-lg bg-[#84CC16]/20 text-[#BEF264] flex items-center justify-center mb-2">
                      <Icon size={14} />
                    </div>
                    <span className="text-[11px] font-bold text-[#FDFAF2] block">{meta.label}</span>
                    <span className="text-[9px] text-[#8E9B85] leading-tight block mt-0.5">{meta.desc}</span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-1.5 text-xs text-[#84CC16] font-semibold">
                    <Trophy size={12} />
                    <span className="truncate">{winnerCrop?.label || '—'}</span>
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
                    isBestOverall ? 'bg-gradient-to-b from-[#142311] to-[#0B1309] shadow-xl' : 'border-white/10'
                  }`}
                >
                  {isBestOverall && (
                    <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#84CC16] text-[#070B06] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm">
                      <Trophy size={11} />
                      <span>Best Overall</span>
                    </div>
                  )}

                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2.5 rounded-2xl bg-white/5 border border-white/10">{crop.emoji}</span>
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#FDFAF2]">{crop.label}</h3>
                      <span className="text-xs text-[#8E9B85]">{crop.season} ({crop.season_months})</span>
                    </div>
                  </div>

                  {/* Overall Score Meter */}
                  <div className="bg-[#0B1309]/80 p-3 rounded-2xl border border-white/10">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#8E9B85]">Agronomic Fit Index</span>
                      <span className="text-[#84CC16] font-bold">{crop.overall_score} / 100</span>
                    </div>
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#65A30D] to-[#84CC16] h-full rounded-full transition-all duration-500"
                        style={{ width: `${crop.overall_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Metrics Table */}
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Crop Duration</span>
                      <span className="font-semibold text-white">{crop.duration_days} Days</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Water Requirement</span>
                      <span className="font-semibold text-sky-400">{crop.water_need} mm ({crop.water_category})</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Average Yield</span>
                      <span className="font-semibold text-emerald-400">{crop.avg_yield_tonnes_ha} Tonnes/Ha</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">MSP / Market Rate</span>
                      <span className="font-semibold text-white">₹{crop.avg_msp_per_quintal} / Quintal</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Input Cost / Acre</span>
                      <span className="font-semibold text-amber-300">₹{crop.input_cost_per_acre.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Labor Intensity</span>
                      <span className="font-semibold text-white">{crop.labor_intensity}%</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Disease Risk Index</span>
                      <span className={`font-semibold ${crop.disease_risk >= 70 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {crop.disease_risk}%
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-white/5">
                      <span className="text-[#8E9B85]">Irrigation Method</span>
                      <span className="font-semibold text-white">{crop.irrigation_method}</span>
                    </div>
                  </div>

                  {/* Suitable Soils */}
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#8E9B85] tracking-wider block mb-1">
                      Compatible Soils
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {crop.soil_types.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] text-white/80">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Fun Fact / Agronomy Note */}
                  <div className="bg-[#0B1309] p-3 rounded-xl border border-white/10 text-[11px] text-[#A3B39C] flex items-start gap-2">
                    <Info size={14} className="text-[#84CC16] shrink-0 mt-0.5" />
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
