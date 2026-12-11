import { useState, useEffect } from 'react';
import { Warehouse, ShieldAlert, Thermometer, Droplets, CheckCircle2, AlertTriangle, RefreshCw, Package } from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function StorageAdvisor() {
  const { savedLocation } = useFarmLocation();

  const [crops, setCrops] = useState([]);
  const [form, setForm] = useState({
    crop: 'onion',
    quantity_quintals: '40',
    moisture_pct: '12.5',
    ambient_temp_c: '30',
    ambient_rh_pct: '68',
    current_price_per_qtl: '2200',
    storage_type: 'ambient',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/storage/meta`)
      .then((r) => r.json())
      .then((d) => setCrops(d.crops || []))
      .catch(() => {});
  }, []);

  const handleCropChange = (cropKey) => {
    const matched = crops.find((c) => c.key === cropKey);
    setForm((prev) => ({
      ...prev,
      crop: cropKey,
      moisture_pct: matched ? String(matched.safe_moisture_pct) : prev.moisture_pct,
      current_price_per_qtl: matched ? String(matched.default_price_per_qtl) : prev.current_price_per_qtl,
    }));
  };

  const handleSyncWeather = () => {
    if (savedLocation?.weather) {
      setForm((prev) => ({
        ...prev,
        ambient_temp_c: savedLocation.weather.temperature ? String(Math.round(savedLocation.weather.temperature)) : prev.ambient_temp_c,
        ambient_rh_pct: savedLocation.weather.humidity ? String(Math.round(savedLocation.weather.humidity)) : prev.ambient_rh_pct,
      }));
    }
  };

  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/storage/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: form.crop,
          quantity_quintals: parseFloat(form.quantity_quintals) || 25,
          moisture_pct: parseFloat(form.moisture_pct) || 12,
          ambient_temp_c: parseFloat(form.ambient_temp_c) || 30,
          ambient_rh_pct: parseFloat(form.ambient_rh_pct) || 65,
          current_price_per_qtl: parseFloat(form.current_price_per_qtl) || null,
          storage_type: form.storage_type,
        }),
      });
      if (!res.ok) throw new Error('Storage analysis failed');
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Unable to analyze storage');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (crops.length > 0 && !result) {
      handleAnalyze();
    }
  }, [crops]);

  const riskBadgeStyle =
    result?.spoilage_risk_level === 'High'
      ? 'bg-red-500/20 text-red-200 border-red-400/40'
      : result?.spoilage_risk_level === 'Moderate'
      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
      : 'bg-[#84CC16]/20 text-[#BEF264] border-[#84CC16]/40';

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-md border border-[#E2EAE0]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Warehouse size={13} />
              <ShinyText text="Post-Harvest Loss Prevention & Market Arbitrage" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Smart Grain Storage & Sell-vs-Hold Advisor
            </h1>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1 max-w-2xl">
              Evaluate fungal/sprouting spoilage risk, safe storage duration, and whether selling today or holding in e-NWR/cold storage maximizes net profit.
            </p>
          </div>

          {savedLocation && (
            <button
              type="button"
              onClick={handleSyncWeather}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-xs text-white font-medium transition cursor-pointer self-start md:self-auto shrink-0"
            >
              <RefreshCw size={13} className="text-[#BEF264]" />
              <span>Sync Local Temp/RH ({savedLocation.name})</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Card */}
        <div className="lg:col-span-5">
          <div className="p-5 sm:p-6 bg-white border border-[#E2E8DF] rounded-2xl shadow-xs">
            <h2 className="text-base font-semibold text-[#14331B] mb-4 flex items-center gap-2">
              <Package size={18} className="text-[#2F855A]" />
              <span>Harvest Lot & Godown Conditions</span>
            </h2>

            <form onSubmit={handleAnalyze} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5">Harvested Commodity</label>
                <select
                  value={form.crop}
                  onChange={(e) => handleCropChange(e.target.value)}
                  className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3.5 py-2.5 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                >
                  {crops.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.name} ({c.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5">Lot Quantity (Quintals)</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.quantity_quintals}
                    onChange={(e) => setForm({ ...form, quantity_quintals: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5">Today's Mandi Rate (₹/qtl)</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.current_price_per_qtl}
                    onChange={(e) => setForm({ ...form, current_price_per_qtl: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5">Grain Moisture (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="5"
                    max="95"
                    value={form.moisture_pct}
                    onChange={(e) => setForm({ ...form, moisture_pct: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5">Storage Facility</label>
                  <select
                    value={form.storage_type}
                    onChange={(e) => setForm({ ...form, storage_type: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2.5 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  >
                    <option value="ambient">Ambient Farm Shed / Chawl</option>
                    <option value="improved">Improved / PICS / Cold Storage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5 flex items-center gap-1">
                    <Thermometer size={12} className="text-amber-600" /> Ambient Temp (°C)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={form.ambient_temp_c}
                    onChange={(e) => setForm({ ...form, ambient_temp_c: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B4E40] mb-1.5 flex items-center gap-1">
                    <Droplets size={12} className="text-sky-600" /> Relative Humidity (%)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="10"
                    max="100"
                    value={form.ambient_rh_pct}
                    onChange={(e) => setForm({ ...form, ambient_rh_pct: e.target.value })}
                    className="w-full bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-2 text-xs text-[#14331B] font-medium focus:outline-none focus:border-[#2F855A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1B4332] hover:bg-[#14331B] text-white font-semibold text-xs tracking-wide shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <Warehouse size={14} />}
                <span>Analyze Spoilage & Profit</span>
              </button>
            </form>
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {result && (
            <>
              {/* Decision Banner */}
              <div className="p-6 bg-gradient-to-br from-[#14331B] to-[#1E4D2B] text-white border border-[#24553F] rounded-2xl shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${riskBadgeStyle}`}>
                      <ShieldAlert size={12} />
                      Spoilage Risk: {result.spoilage_risk_score}/100 ({result.spoilage_risk_level})
                    </span>
                    <h2 className="text-2xl font-serif font-bold text-white mt-2.5">
                      {result.decision_title}
                    </h2>
                    <p className="text-xs text-[#D8F3DC] mt-1 leading-relaxed">
                      {result.decision_reason}
                    </p>
                  </div>

                  <div className="sm:border-l sm:border-white/15 sm:pl-5 shrink-0 text-left sm:text-right">
                    <div className="text-[11px] text-[#D8F3DC]/80 uppercase font-semibold">Safe Storage Window</div>
                    <div className="text-3xl font-mono font-bold text-[#BEF264] mt-0.5">
                      {result.safe_storage_days} <span className="text-xs font-sans text-white/80">days</span>
                    </div>
                    <div className="text-[11px] text-[#D8F3DC] mt-0.5">{result.moisture_status}</div>
                  </div>
                </div>
              </div>

              {/* Sell Now vs Hold Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-white border border-[#E2E8DF] shadow-xs">
                  <div className="text-[11px] text-[#5A6F5E] uppercase font-semibold">Option 1: Sell Today</div>
                  <div className="text-xl font-mono font-bold text-[#14331B] mt-1">
                    ₹{result.sell_now_revenue_inr.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#5A6F5E] mt-1">Zero storage rent or weight shrinkage</div>
                </div>

                {result.scenarios.map((sc) => {
                  const positive = sc.net_gain_vs_sell_now_inr >= 0;
                  return (
                    <div
                      key={sc.days}
                      className={`p-4 rounded-xl border shadow-xs ${
                        sc.feasible
                          ? 'bg-[#F3F8F1] border-[#B7DFC3]'
                          : 'bg-red-50 border-red-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[#4A5D50] uppercase">Hold {sc.days} Days</span>
                        <span className={sc.feasible ? 'text-[#2F855A]' : 'text-red-600'}>
                          {sc.feasible ? 'Safe' : 'Risky'}
                        </span>
                      </div>
                      <div className="text-xl font-mono font-bold text-[#14331B] mt-1">
                        ₹{sc.net_revenue_inr.toLocaleString()}
                      </div>
                      <div className={`text-[11px] font-mono font-semibold mt-1 ${positive ? 'text-[#1B4332]' : 'text-red-600'}`}>
                        {positive ? '+' : ''}₹{sc.net_gain_vs_sell_now_inr.toLocaleString()} net vs today
                      </div>
                      <div className="text-[10px] text-[#5A6F5E] mt-1">
                        Rent: ₹{sc.storage_cost_inr.toLocaleString()} • {sc.effective_quintals} qtl left
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Threats & Preservation Protocol */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 bg-white border border-[#E2E8DF] rounded-2xl shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1.5 mb-3">
                    <AlertTriangle size={14} />
                    <span>Primary Spoilage Threats</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-[#2D3E32]">
                    {result.threats.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-600 mt-0.5 font-bold">•</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 bg-white border border-[#E2E8DF] rounded-2xl shadow-xs">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332] flex items-center gap-1.5 mb-3">
                    <CheckCircle2 size={14} className="text-[#2F855A]" />
                    <span>ICAR Preservation Protocol</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-[#2D3E32]">
                    {result.protocol.map((p, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#2F855A] mt-0.5 font-bold">✓</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
