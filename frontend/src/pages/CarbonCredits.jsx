import { useState, useEffect } from 'react';
import { Leaf, Award, TreePine, Fuel, Sparkles, CheckCircle2, ArrowUpRight, RefreshCw } from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function CarbonCredits() {
  const [form, setForm] = useState({
    area_acres: '4.0',
    zero_tillage: true,
    drip_irrigation: true,
    no_stubble_burning: true,
    organic_compost: false,
    legume_rotation: true,
    boundary_trees: '25',
    current_soc_pct: '0.45',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const calculate = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/carbon/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area_acres: parseFloat(form.area_acres) || 1.0,
          zero_tillage: form.zero_tillage,
          drip_irrigation: form.drip_irrigation,
          no_stubble_burning: form.no_stubble_burning,
          organic_compost: form.organic_compost,
          legume_rotation: form.legume_rotation,
          boundary_trees: parseInt(form.boundary_trees, 10) || 0,
          current_soc_pct: parseFloat(form.current_soc_pct) || 0.45,
        }),
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } catch (err) {
      console.error('Carbon calculation error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculate();
  }, [form]);

  const toggleField = (key) => {
    setForm((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const practiceToggles = [
    { key: 'zero_tillage', label: 'Zero / Minimum Tillage', sub: 'Saves tractor diesel & preserves soil humus' },
    { key: 'drip_irrigation', label: 'Drip / Micro-Irrigation', sub: 'Cuts pump electricity & N2O emissions' },
    { key: 'no_stubble_burning', label: 'Residue Mulching (Zero Burning)', sub: 'Avoids CH4/N2O smoke & builds carbon' },
    { key: 'organic_compost', label: 'Organic Compost / Bio-Inputs', sub: 'Reduces synthetic urea footprint' },
    { key: 'legume_rotation', label: 'Legume Rotation / Intercrop', sub: 'Biological nitrogen fixation' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-white/10 pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#84CC16]">
          <Leaf size={15} />
          <span>Regenerative Agriculture & Climate Finance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
          Agri-Carbon Credit & Soil Sustainability Studio
        </h1>
        <p className="text-xs sm:text-sm text-white/60 mt-1 max-w-3xl">
          Quantify annual greenhouse gas sequestration (tCO₂e), project 5-year Soil Organic Carbon (SOC) recovery, and estimate extra farm income from India's voluntary carbon market.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4">
          <SpotlightCard className="p-5 sm:p-6 bg-[#0E170D]/90 border border-white/10 rounded-2xl space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <TreePine size={18} className="text-[#84CC16]" />
              <span>Farm Practices & Land Profile</span>
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Area (Acres)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={form.area_acres}
                  onChange={(e) => setForm({ ...form, area_acres: e.target.value })}
                  className="w-full bg-[#142312] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60"
                />
              </div>
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Bund Trees</label>
                <input
                  type="number"
                  min="0"
                  value={form.boundary_trees}
                  onChange={(e) => setForm({ ...form, boundary_trees: e.target.value })}
                  className="w-full bg-[#142312] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60"
                />
              </div>
              <div>
                <label className="block text-[11px] text-white/60 mb-1">Base SOC (%)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="1.5"
                  value={form.current_soc_pct}
                  onChange={(e) => setForm({ ...form, current_soc_pct: e.target.value })}
                  className="w-full bg-[#142312] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="text-xs font-medium text-white/70">Active Climate-Smart Practices</div>
              {practiceToggles.map((item) => {
                const active = form[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleField(item.key)}
                    className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                      active
                        ? 'bg-[#172814] border-[#84CC16]/40 text-white'
                        : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className="text-[11px] text-white/50">{item.sub}</div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                        active ? 'bg-[#84CC16] border-[#84CC16] text-black' : 'border-white/20'
                      }`}
                    >
                      {active && <CheckCircle2 size={14} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>
        </div>

        {/* Output Dashboard */}
        <div className="lg:col-span-7 space-y-5">
          {result && (
            <>
              {/* Hero Credit Banner */}
              <SpotlightCard className="p-6 bg-gradient-to-br from-[#122210] to-[#0A1409] border border-[#84CC16]/30 rounded-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#BEF264]">
                      <Sparkles size={13} />
                      <span>{result.tier} • Grade {result.grade}</span>
                    </div>
                    <div className="text-3xl sm:text-4xl font-serif font-bold text-white mt-2">
                      <ShinyText text={`${result.total_tco2e_yr} tCO₂e / year`} speed={3.2} />
                    </div>
                    <p className="text-xs text-white/70 mt-1">
                      Estimated Carbon Credit Revenue:{' '}
                      <span className="text-[#BEF264] font-mono font-bold">
                        ₹{result.estimated_value_min_inr.toLocaleString()} – ₹{result.estimated_value_max_inr.toLocaleString()} / yr
                      </span>
                    </p>
                  </div>

                  <div className="sm:border-l sm:border-white/10 sm:pl-6 shrink-0 text-left sm:text-right">
                    <div className="text-[11px] text-white/50 uppercase font-semibold">Sustainability Score</div>
                    <div className="text-3xl font-mono font-bold text-[#BEF264] mt-0.5">
                      {result.sustainability_score} <span className="text-xs text-white/50">/ 100</span>
                    </div>
                    <div className="text-[11px] text-white/50 mt-0.5 flex items-center sm:justify-end gap-1">
                      <Fuel size={11} className="text-amber-400" />
                      {result.diesel_saved_litres_yr} L diesel saved/yr
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 text-xs text-white/80 flex items-start gap-2">
                  <ArrowUpRight size={15} className="text-[#84CC16] shrink-0 mt-0.5" />
                  <span>{result.next_recommendation}</span>
                </div>
              </SpotlightCard>

              {/* 5-Year SOC Trajectory */}
              <SpotlightCard className="p-5 bg-[#0E170D]/90 border border-white/10 rounded-2xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-2">
                    <Award size={14} className="text-[#84CC16]" />
                    <span>5-Year Soil Organic Carbon (SOC %) Trajectory</span>
                  </h3>
                  <span className="text-[11px] text-white/40">Target Healthy Soil: &gt;0.75%</span>
                </div>

                <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2">
                  {result.soc_projection.map((pt, idx) => {
                    const heightPct = Math.min(100, Math.max(20, Math.round((pt.soc_pct / 1.2) * 100)));
                    return (
                      <div key={idx} className="flex flex-col items-center justify-end h-full gap-1.5">
                        <span className="text-[11px] font-mono font-bold text-[#BEF264]">{pt.soc_pct}%</span>
                        <div className="w-full max-w-[44px] bg-white/5 rounded-t-lg overflow-hidden h-16 flex items-end">
                          <div
                            className="w-full bg-gradient-to-t from-[#65A30D] to-[#BEF264] rounded-t-lg transition-all duration-300"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-white/50">{pt.year}</span>
                      </div>
                    );
                  })}
                </div>
              </SpotlightCard>

              {/* Practice Breakdown */}
              <SpotlightCard className="p-5 bg-[#0E170D]/90 border border-white/10 rounded-2xl">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
                  Carbon Sequestration Breakdown
                </h3>
                <div className="space-y-2.5">
                  {result.breakdown.map((item) => (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{item.practice}</div>
                        <div className="text-[11px] text-white/50">{item.detail}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-xs font-mono font-bold ${item.enabled ? 'text-[#BEF264]' : 'text-white/30'}`}>
                          {item.tco2e_yr} tCO₂e
                        </div>
                        {!item.enabled && (
                          <div className="text-[10px] text-amber-400/80">Potential: +{item.potential_tco2e_yr}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
