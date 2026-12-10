import { useState, useEffect } from 'react';
import { Layers, Sparkles, Scale, Info } from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';
import { useLanguage } from '../context/LanguageContext';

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
  const { t } = useLanguage();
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
      <div className="border-b border-[#E2EAE0] pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#15803D]">
          <Layers size={15} />
          <span>{t.cropRotationPage.badge}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#14331B] mt-1">
          {t.pages.rotationTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#4F6354] mt-1 max-w-3xl">
          {t.pages.rotationSub}
        </p>
      </div>

      {/* Anchor Crop Selector Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#647868] font-medium mr-2">{t.cropRotationPage.selectMainCrop}</span>
        {POPULAR_CROPS.map((c) => (
          <button
            key={c.key}
            onClick={() => setSelectedCrop(c.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedCrop === c.key
                ? 'bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white shadow-[0_0_15px_rgba(132,204,22,0.3)]'
                : 'bg-[#F3F7F1] text-[#3D5242] hover:bg-[#EBF2E8] hover:text-[#14331B] border border-[#EEF2EC]'
            }`}
          >
            {t.cropRotationPage.crops[c.key] || c.label}
          </button>
        ))}
      </div>

      {/* 3-Season Succession Timeline */}
      {successionData && (
        <SpotlightCard className="p-6 bg-white border border-[#84CC16]/20 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332] flex items-center gap-1.5">
                <Sparkles size={13} />
                {t.cropRotationPage.recommendedSuccession}
              </span>
              <h2 className="text-lg font-serif font-bold text-[#14331B] mt-1">
                {t.cropRotationPage.annualPlan}
              </h2>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-[#7A8B7E] uppercase">{t.cropRotationPage.soilHealthScore}</div>
              <div className="text-2xl font-mono font-bold text-[#1B4332]">
                {successionData.soil_health_score} <span className="text-xs text-[#5A6F5E]">/ 100</span>
              </div>
            </div>
          </div>

          {/* Flow Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
            {/* Kharif */}
            <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#E2EAE0]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1B4332] mb-2">
                <span>{t.cropRotationPage.phase1}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#84CC16]/20 text-[#1B4332]">{t.cropRotationPage.primaryBadge}</span>
              </div>
              <div className="text-base font-bold text-[#14331B]">{successionData.kharif}</div>
              <p className="text-[11px] text-[#5A6F5E] mt-1.5 leading-relaxed">
                {t.cropRotationPage.phase1Desc}
              </p>
            </div>

            {/* Rabi */}
            <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#E2EAE0]">
              <div className="flex items-center justify-between text-xs font-semibold text-sky-700 mb-2">
                <span>{t.cropRotationPage.phase2}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-sky-400/20 text-sky-700">{t.cropRotationPage.breakCropBadge}</span>
              </div>
              <div className="text-base font-bold text-[#14331B]">{successionData.rabi}</div>
              <p className="text-[11px] text-[#5A6F5E] mt-1.5 leading-relaxed">
                {t.cropRotationPage.phase2Desc}
              </p>
            </div>

            {/* Zaid */}
            <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#E2EAE0]">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-700 mb-2">
                <span>{t.cropRotationPage.phase3}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-400/20 text-amber-700">{t.cropRotationPage.enrichmentBadge}</span>
              </div>
              <div className="text-base font-bold text-[#14331B]">{successionData.zaid}</div>
              <p className="text-[11px] text-[#5A6F5E] mt-1.5 leading-relaxed">
                {t.cropRotationPage.phase3Desc}
              </p>
            </div>
          </div>

          {/* Biological & Nutrient Impact Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-[#E2EAE0]">
            <div className="p-3 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
              <div className="text-[10px] text-[#7A8B7E] uppercase">{t.cropRotationPage.nBalance}</div>
              <div className="text-xs font-mono font-semibold text-[#1B4332] mt-1">
                {successionData.soil_n_balance_kg_ha}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
              <div className="text-[10px] text-[#7A8B7E] uppercase">{t.cropRotationPage.pestBreak}</div>
              <div className="text-xs text-[#2D4734] mt-1 leading-snug">
                {successionData.break_cycle}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
              <div className="text-[10px] text-[#7A8B7E] uppercase">{t.cropRotationPage.waterFootprint}</div>
              <div className="text-xs text-[#2D4734] mt-1 leading-snug">
                {successionData.water_footprint}
              </div>
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Companion Intercropping & LER Matrix */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-serif font-bold text-[#14331B] flex items-center gap-2">
            <Scale size={18} className="text-[#15803D]" />
            <span>{t.cropRotationPage.intercropTitle}</span>
          </h2>
          <p className="text-xs text-[#5A6F5E] mt-0.5">
            {t.cropRotationPage.intercropSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {intercrops.map((pair, idx) => (
            <SpotlightCard
              key={idx}
              className="p-5 bg-white border border-[#E2EAE0] rounded-2xl space-y-3.5 hover:border-[#84CC16]/30 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold text-[#14331B] flex items-center gap-2">
                    <span>{pair.main_crop}</span>
                    <span className="text-[#15803D] text-xs">+</span>
                    <span className="text-[#1B4332]">{pair.companion_crop}</span>
                  </div>
                  <div className="text-xs text-[#647868] mt-0.5">{t.cropRotationPage.rowGeometry} {pair.row_ratio}</div>
                </div>

                <div className="text-right shrink-0">
                  <div className="px-2.5 py-1 rounded-lg bg-[#84CC16]/20 border border-[#84CC16]/40 text-[#1B4332] text-xs font-mono font-bold">
                    LER {pair.ler}
                  </div>
                  <div className="text-[10px] text-[#15803D] font-semibold mt-0.5">
                    {t.cropRotationPage.bonusYield.replace('{pct}', pair.yield_advantage_pct)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-[#3D5242] pt-2 border-t border-[#EEF2EC]">
                <div className="flex items-start gap-2">
                  <span className="text-[#15803D] font-bold">{t.cropRotationPage.nutrientLabel}</span>
                  <span>{pair.nutrient_benefit}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-amber-700 font-bold">{t.cropRotationPage.pestLabel}</span>
                  <span>{pair.pest_benefit}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-sky-700 font-bold">{t.cropRotationPage.economyLabel}</span>
                  <span>{pair.economic_note}</span>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>

      {/* Interactive LER Mathematical Simulator Card */}
      <SpotlightCard className="p-6 bg-gradient-to-br from-[#121E11] to-[#0A1209] border border-[#E2EAE0] rounded-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-1">
          <Info size={14} />
          <span>{t.cropRotationPage.labBadge}</span>
        </div>
        <h3 className="text-base font-bold text-[#14331B]">
          {t.cropRotationPage.calcTitle}
        </h3>
        <p className="text-xs text-[#5A6F5E] mt-1 max-w-2xl">
          {t.cropRotationPage.calcFormulaPrefix} <span className="font-mono text-[#14331B]">LER = (Y_inter_crop1 / Y_sole_crop1) + (Y_inter_crop2 / Y_sole_crop2)</span>. {t.cropRotationPage.calcFormulaDesc}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div>
            <label className="block text-[11px] text-[#5A6F5E] mb-1">{t.cropRotationPage.mainInterYield}</label>
            <input
              type="number"
              value={calcForm.yieldMainInter}
              onChange={(e) => setCalcForm({ ...calcForm, yieldMainInter: e.target.value })}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-[#14331B] focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#5A6F5E] mb-1">{t.cropRotationPage.mainSoleYield}</label>
            <input
              type="number"
              value={calcForm.yieldMainSole}
              onChange={(e) => setCalcForm({ ...calcForm, yieldMainSole: e.target.value })}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-[#14331B] focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#5A6F5E] mb-1">{t.cropRotationPage.compInterYield}</label>
            <input
              type="number"
              value={calcForm.yieldCompInter}
              onChange={(e) => setCalcForm({ ...calcForm, yieldCompInter: e.target.value })}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-[#14331B] focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#5A6F5E] mb-1">{t.cropRotationPage.compSoleYield}</label>
            <input
              type="number"
              value={calcForm.yieldCompSole}
              onChange={(e) => setCalcForm({ ...calcForm, yieldCompSole: e.target.value })}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-[#14331B] focus:outline-none focus:border-[#84CC16]/60 font-mono"
            />
          </div>
        </div>

        {computedLER !== null && (
          <div className="mt-4 p-4 rounded-xl bg-[#F3F7F1] border border-[#E2EAE0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#5A6F5E]">{t.cropRotationPage.calculatedLer}</div>
              <div className="text-2xl font-mono font-bold text-[#1B4332] flex items-baseline gap-2 mt-0.5">
                <span>{computedLER}</span>
                <span className="text-xs font-sans text-[#2D4734]">
                  {computedLER > 1.0 ? t.cropRotationPage.lerAdvantage : t.cropRotationPage.lerDisadvantage}
                </span>
              </div>
            </div>
            <div className="text-xs text-[#3D5242] max-w-sm">
              {computedLER > 1.0
                ? t.cropRotationPage.lerAdvantageDesc.replace('{pct}', Math.round((computedLER - 1) * 100))
                : t.cropRotationPage.lerDisadvantageDesc}
            </div>
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
