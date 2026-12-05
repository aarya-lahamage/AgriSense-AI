import { useState, useEffect } from 'react';
import { Layers, Sparkles, Scale, Info } from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';

function round(val, dec) {
  return Number(Math.round(val + 'e' + dec) + 'e-' + dec);
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const POPULAR_CROPS = [
  { key: 'soybean', label: 'Soybean (सोयाबीन)' },
  { key: 'cotton', label: 'Cotton (कापूस)' },
  { key: 'sugarcane', label: 'Sugarcane (ऊस)' },
  { key: 'rice', label: 'Rice / Paddy (भात)' },
  { key: 'onion', label: 'Onion (कांदा)' },
];

export default function CropRotation() {
  const [selectedCrop, setSelectedCrop] = useState('soybean');
  const [successionData, setSuccessionData] = useState(null);
  const [intercrops, setIntercrops] = useState([]);
  const [loading, setLoading] = useState(false);

  // Custom LER interactive calculator state
  const [calcForm, setCalcForm] = useState({
    yieldMainInter: '18',
    yieldMainSole: '20',
    yieldCompInter: '8',
    yieldCompSole: '12',
  });
  const [computedLER, setComputedLER] = useState(null);

  // Fetch succession & intercrops
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API_BASE}/rotation/succession/${selectedCrop}`).then((r) => r.json()),
      fetch(`${API_BASE}/rotation/intercrops?crop=${selectedCrop}`).then((r) => r.json()),
    ])
      .then(([succ, inter]) => {
        setSuccessionData(succ);
        setIntercrops(inter);
      })
      .catch((err) => console.error('Error fetching rotation data:', err))
      .finally(() => setLoading(false));
  }, [selectedCrop]);

  // Compute LER whenever inputs change
  useEffect(() => {
    const ymi = parseFloat(calcForm.yieldMainInter);
    const yms = parseFloat(calcForm.yieldMainSole);
    const yci = parseFloat(calcForm.yieldCompInter);
    const ycs = parseFloat(calcForm.yieldCompSole);

    if (yms > 0 && ycs > 0 && ymi >= 0 && yci >= 0) {
      const ler = (ymi / yms) + (yci / ycs);
      setComputedLER(round(ler, 2));
    } else {
      setComputedLER(null);
    }
  }, [calcForm]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-white/10 pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#84CC16]">
          <Layers size={15} />
          <span>Biological Synergy & Soil Regenerative Agriculture</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
          Crop Rotation & Companion Intercropping Studio
        </h1>
        <p className="text-xs sm:text-sm text-white/60 mt-1 max-w-3xl">
          Scientific multi-season crop succession modeling to replenish soil nutrients, disrupt pest cycles, and maximize Land Equivalent Ratios (LER).
        </p>
      </div>

      {/* Anchor Crop Selector Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/50 font-medium mr-2">Select Main Crop:</span>
        {POPULAR_CROPS.map((c) => (
          <button
            key={c.key}
            onClick={() => setSelectedCrop(c.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedCrop === c.key
                ? 'bg-gradient-to-r from-[#84CC16] to-[#65A30D] text-black shadow-[0_0_15px_rgba(132,204,22,0.3)]'
                : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/5'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 3-Season Succession Timeline */}
      {successionData && (
        <SpotlightCard className="p-6 bg-[#0E170D]/90 border border-[#84CC16]/20 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#BEF264] flex items-center gap-1.5">
                <Sparkles size={13} />
                Recommended 3-Season Succession Architecture
              </span>
              <h2 className="text-lg font-serif font-bold text-white mt-1">
                Kharif → Rabi → Zaid Annual Succession Plan
              </h2>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-white/40 uppercase">Soil Health Score</div>
              <div className="text-2xl font-mono font-bold text-[#BEF264]">
                {successionData.soil_health_score} <span className="text-xs text-white/60">/ 100</span>
              </div>
            </div>
          </div>

          {/* Flow Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
            {/* Kharif */}
            <div className="p-4 rounded-xl bg-[#131F11] border border-white/10">
              <div className="flex items-center justify-between text-xs font-semibold text-[#BEF264] mb-2">
                <span>Phase 1: Monsoon / Kharif</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#84CC16]/20 text-[#BEF264]">Primary</span>
              </div>
              <div className="text-base font-bold text-white">{successionData.kharif}</div>
              <p className="text-[11px] text-white/60 mt-1.5 leading-relaxed">
                Primary revenue crop utilizing seasonal monsoon precipitation.
              </p>
            </div>

            {/* Rabi */}
            <div className="p-4 rounded-xl bg-[#131F11] border border-white/10">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-400 mb-2">
                <span>Phase 2: Winter / Rabi</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-sky-400/20 text-sky-300">Break Crop</span>
              </div>
              <div className="text-base font-bold text-white">{successionData.rabi}</div>
              <p className="text-[11px] text-white/60 mt-1.5 leading-relaxed">
                Replenishes soil porosity and utilizes residual soil moisture profiles.
              </p>
            </div>

            {/* Zaid */}
            <div className="p-4 rounded-xl bg-[#131F11] border border-white/10">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-400 mb-2">
                <span>Phase 3: Summer / Zaid</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-400/20 text-amber-300">Enrichment</span>
              </div>
              <div className="text-base font-bold text-white">{successionData.zaid}</div>
              <p className="text-[11px] text-white/60 mt-1.5 leading-relaxed">
                Short-duration pulse or green manure before next Kharif sowing.
              </p>
            </div>
          </div>

          {/* Biological & Nutrient Impact Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-white/10">
            <div className="p-3 rounded-xl bg-white/5 border border-white/5">
              <div className="text-[10px] text-white/40 uppercase">Nitrogen Fixation Balance</div>
              <div className="text-xs font-mono font-semibold text-[#BEF264] mt-1">
                {successionData.soil_n_balance_kg_ha}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/5">
              <div className="text-[10px] text-white/40 uppercase">Pest Break Impact</div>
              <div className="text-xs text-white/80 mt-1 leading-snug">
                {successionData.break_cycle}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/5">
              <div className="text-[10px] text-white/40 uppercase">Water Footprint</div>
              <div className="text-xs text-white/80 mt-1 leading-snug">
                {successionData.water_footprint}
              </div>
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Companion Intercropping & LER Matrix */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-serif font-bold text-white flex items-center gap-2">
            <Scale size={18} className="text-[#84CC16]" />
            <span>Companion Intercropping Associations & Land Equivalent Ratio (LER)</span>
          </h2>
          <p className="text-xs text-white/60 mt-0.5">
            Intercropping two crops simultaneously on the same plot increases total land productivity when LER &gt; 1.0.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {intercrops.map((pair, idx) => (
            <SpotlightCard
              key={idx}
              className="p-5 bg-[#0D160C] border border-white/10 rounded-2xl space-y-3.5 hover:border-[#84CC16]/30 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold text-white flex items-center gap-2">
                    <span>{pair.main_crop}</span>
                    <span className="text-[#84CC16] text-xs">+</span>
                    <span className="text-[#BEF264]">{pair.companion_crop}</span>
                  </div>
                  <div className="text-xs text-white/50 mt-0.5">Row Geometry: {pair.row_ratio}</div>
                </div>

                <div className="text-right shrink-0">
                  <div className="px-2.5 py-1 rounded-lg bg-[#84CC16]/20 border border-[#84CC16]/40 text-[#BEF264] text-xs font-mono font-bold">
                    LER {pair.ler}
                  </div>
                  <div className="text-[10px] text-[#84CC16] font-semibold mt-0.5">
                    +{pair.yield_advantage_pct}% Bonus Yield
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-white/70 pt-2 border-t border-white/5">
                <div className="flex items-start gap-2">
                  <span className="text-[#84CC16] font-bold">🌱 Nutrient:</span>
                  <span>{pair.nutrient_benefit}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">🛡️ Pest / Weed:</span>
                  <span>{pair.pest_benefit}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-sky-400 font-bold">💰 Economy:</span>
                  <span>{pair.economic_note}</span>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>

      {/* Interactive LER Mathematical Simulator Card */}
      <SpotlightCard className="p-6 bg-gradient-to-br from-[#121E11] to-[#0A1209] border border-white/10 rounded-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#84CC16] mb-1">
          <Info size={14} />
          <span>Interactive Agronomic Lab</span>
        </div>
        <h3 className="text-base font-bold text-white">
          Land Equivalent Ratio (LER) Empirical Calculator
        </h3>
        <p className="text-xs text-white/60 mt-1 max-w-2xl">
          Formula: <span className="font-mono text-white">LER = (Y_inter_crop1 / Y_sole_crop1) + (Y_inter_crop2 / Y_sole_crop2)</span>. An LER of 1.35 indicates 35% more land would be required under sole cropping to produce the same combined yield.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div>
            <label className="block text-[11px] text-white/60 mb-1">Main Intercrop Yield (q/ha)</label>
            <input
              type="number"
              value={calcForm.yieldMainInter}
              onChange={(e) => setCalcForm({ ...calcForm, yieldMainInter: e.target.value })}
              className="w-full bg-[#162514] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-white/60 mb-1">Main Sole Crop Yield (q/ha)</label>
            <input
              type="number"
              value={calcForm.yieldMainSole}
              onChange={(e) => setCalcForm({ ...calcForm, yieldMainSole: e.target.value })}
              className="w-full bg-[#162514] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-white/60 mb-1">Companion Inter Yield (q/ha)</label>
            <input
              type="number"
              value={calcForm.yieldCompInter}
              onChange={(e) => setCalcForm({ ...calcForm, yieldCompInter: e.target.value })}
              className="w-full bg-[#162514] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-white/60 mb-1">Companion Sole Yield (q/ha)</label>
            <input
              type="number"
              value={calcForm.yieldCompSole}
              onChange={(e) => setCalcForm({ ...calcForm, yieldCompSole: e.target.value })}
              className="w-full bg-[#162514] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
        </div>

        {computedLER !== null && (
          <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-white/60">Calculated Land Equivalent Ratio</div>
              <div className="text-2xl font-mono font-bold text-[#BEF264] flex items-baseline gap-2 mt-0.5">
                <span>{computedLER}</span>
                <span className="text-xs font-sans text-white/80">
                  {computedLER > 1.0 ? '✅ Biological Advantage (Synergistic)' : '⚠️ Land Disadvantage (Competitive)'}
                </span>
              </div>
            </div>
            <div className="text-xs text-white/70 max-w-sm">
              {computedLER > 1.0
                ? `Produces ${Math.round((computedLER - 1) * 100)}% more yield per unit land area than single mono-cropping.`
                : 'Crops compete heavily for identical soil depth and nutrients. Increase inter-row spacing.'}
            </div>
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
