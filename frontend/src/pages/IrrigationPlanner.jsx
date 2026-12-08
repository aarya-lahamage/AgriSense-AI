import { useState, useEffect } from 'react';
import { Droplets, Gauge, Zap, Calendar, ArrowRight, RefreshCw, AlertCircle, CheckCircle2, Waves, Sparkles, Sprout } from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';
import AnimatedCounter from '../components/AnimatedCounter';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function IrrigationPlanner() {
  const { savedLocation } = useFarmLocation();
  const { t } = useLanguage();

  const [meta, setMeta] = useState({ crops: [], soils: [], methods: [] });
  const [form, setForm] = useState({
    crop: 'cotton',
    stage: 'mid',
    area_acres: '2.0',
    soil_type: 'clay_loam',
    method: 'drip',
    temp_max: '34.0',
    temp_min: '22.0',
    pump_hp: '5.0',
    rainfall_forecast_mm: '0.0',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Fetch metadata on mount
  useEffect(() => {
    fetch(`${API_BASE}/irrigation/meta`)
      .then((r) => r.json())
      .then((d) => {
        setMeta(d);
        if (d.crops?.length > 0 && !form.crop) {
          setForm((prev) => ({ ...prev, crop: d.crops[0].key }));
        }
      })
      .catch((err) => console.error('Error loading irrigation meta:', err));
  }, []);

  // Autofill temperature from saved location weather if available
  const handleAutoFillWeather = () => {
    if (savedLocation?.weather) {
      const w = savedLocation.weather;
      setForm((prev) => ({
        ...prev,
        temp_max: w.max_temp ? String(w.max_temp) : (w.temperature ? String(w.temperature + 4) : prev.temp_max),
        temp_min: w.min_temp ? String(w.min_temp) : (w.temperature ? String(w.temperature - 6) : prev.temp_min),
      }));
    }
  };

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/irrigation/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: form.crop,
          stage: form.stage,
          area_acres: parseFloat(form.area_acres) || 1.0,
          soil_type: form.soil_type,
          method: form.method,
          temp_max: parseFloat(form.temp_max) || 32.0,
          temp_min: parseFloat(form.temp_min) || 22.0,
          pump_hp: parseFloat(form.pump_hp) || 5.0,
          rainfall_forecast_mm: parseFloat(form.rainfall_forecast_mm) || 0.0,
        }),
      });

      if (!res.ok) throw new Error(t.irrigationPlannerPage.calcError);
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || t.irrigationPlannerPage.genericError);
    } finally {
      setLoading(false);
    }
  };

  // Run calculation once metadata is ready
  useEffect(() => {
    if (meta.crops.length > 0 && !result) {
      handleCalculate();
    }
  }, [meta]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2EAE0] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#84CC16]">
            <Droplets size={15} />
            <span>{t.irrigationPlannerPage.badge}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1 flex items-center gap-2">
            {t.pages.irrigationTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
            {t.pages.irrigationSub}
          </p>
        </div>

        {savedLocation && (
          <button
            onClick={handleAutoFillWeather}
            type="button"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F3F7F1] border border-[#E2EAE0] hover:border-[#84CC16]/40 text-xs text-[#2D4734] hover:text-white transition cursor-pointer self-start md:self-auto"
          >
            <RefreshCw size={13} className="text-[#84CC16]" />
            <span>{t.irrigationPlannerPage.syncWeather.replace('{location}', savedLocation.name)}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters Card */}
        <div className="lg:col-span-5 space-y-5">
          <SpotlightCard className="p-5 sm:p-6 bg-white border border-[#E2EAE0] rounded-2xl">
            <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <Gauge size={18} className="text-[#84CC16]" />
              <span>{t.irrigationPlannerPage.farmParams}</span>
            </h2>

            <form onSubmit={handleCalculate} className="space-y-4">
              {/* Crop Selector */}
              <div>
                <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.targetCrop}</label>
                <select
                  value={form.crop}
                  onChange={(e) => setForm({ ...form, crop: e.target.value })}
                  className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                >
                  {meta.crops.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Growth Stage & Area */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.growthStage}</label>
                  <select
                    value={form.stage}
                    onChange={(e) => setForm({ ...form, stage: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition capitalize"
                  >
                    <option value="initial">{t.irrigationPlannerPage.stageInitial}</option>
                    <option value="development">{t.irrigationPlannerPage.stageDev}</option>
                    <option value="mid">{t.irrigationPlannerPage.stageMid}</option>
                    <option value="late">{t.irrigationPlannerPage.stageLate}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.landArea}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={form.area_acres}
                    onChange={(e) => setForm({ ...form, area_acres: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                  />
                </div>
              </div>

              {/* Soil Type */}
              <div>
                <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.soilClass}</label>
                <select
                  value={form.soil_type}
                  onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                  className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                >
                  {meta.soils.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Irrigation Method & Pump HP */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.irrigationMethod}</label>
                  <select
                    value={form.method}
                    onChange={(e) => setForm({ ...form, method: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                  >
                    <option value="drip">{t.irrigationPlannerPage.methodDrip}</option>
                    <option value="sprinkler">{t.irrigationPlannerPage.methodSprinkler}</option>
                    <option value="furrow">{t.irrigationPlannerPage.methodFurrow}</option>
                    <option value="flood">{t.irrigationPlannerPage.methodFlood}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.motorPower}</label>
                  <select
                    value={form.pump_hp}
                    onChange={(e) => setForm({ ...form, pump_hp: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                  >
                    <option value="3.0">3.0 HP (~30k L/hr)</option>
                    <option value="5.0">5.0 HP (~50k L/hr)</option>
                    <option value="7.5">7.5 HP (~75k L/hr)</option>
                    <option value="10.0">10.0 HP (~100k L/hr)</option>
                  </select>
                </div>
              </div>

              {/* Temperature & Rain Forecast */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.maxTemp}</label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.temp_max}
                    onChange={(e) => setForm({ ...form, temp_max: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D5242] mb-1.5">{t.irrigationPlannerPage.minTemp}</label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.temp_min}
                    onChange={(e) => setForm({ ...form, temp_min: e.target.value })}
                    className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#84CC16]/60 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#84CC16] to-[#65A30D] text-black font-semibold text-xs tracking-wide shadow-[0_0_20px_rgba(132,204,22,0.3)] hover:opacity-95 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <Droplets size={14} />}
                <span>{t.irrigationPlannerPage.calculateBtn}</span>
              </button>
            </form>
          </SpotlightCard>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-7 space-y-5">
          {error && (
            <div className="p-4 rounded-xl bg-red-900/30 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle size={15} className="text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <>
              {/* Primary Run Time Spotlight Banner */}
              <SpotlightCard className="p-6 bg-gradient-to-br from-[#122210] to-[#0A1409] border border-[#84CC16]/30 rounded-2xl relative overflow-hidden shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
                <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-40 h-40 bg-[#84CC16]/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-[#BEF264] flex items-center gap-1.5">
                      <Sparkles size={12} />
                      {t.irrigationPlannerPage.todayRec}
                    </span>
                    <div className="text-3xl sm:text-4xl font-serif font-bold text-white mt-2 flex items-baseline gap-2">
                      <ShinyText text={result.pump_run_display} speed={3.0} />
                    </div>
                    <p className="text-xs text-[#3D5242] mt-1">
                      {t.irrigationPlannerPage.operatingDesc
                        .replace('{hp}', result.pump_hp)
                        .replace('{method}', result.irrigation_method)
                        .replace('{eff}', result.efficiency_pct)}
                    </p>
                  </div>

                  <div className="text-right sm:border-l sm:border-[#E2EAE0] sm:pl-6 shrink-0">
                    <div className="text-xs text-[#647868] uppercase tracking-wider font-semibold">{t.irrigationPlannerPage.totalWater}</div>
                    <div className="text-2xl font-mono font-bold text-[#BEF264] mt-0.5">
                      {result.total_litres_day.toLocaleString()} <span className="text-xs font-sans text-[#5A6F5E]">{t.irrigationPlannerPage.litres}</span>
                    </div>
                    <div className="text-[11px] text-[#647868] mt-0.5">
                      {t.irrigationPlannerPage.perAcre.replace('{val}', result.litres_per_acre.toLocaleString())}
                    </div>
                  </div>
                </div>

                {/* Key Agronomic Factors */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-[#E2EAE0]">
                  <div className="p-2.5 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
                    <div className="text-[10px] text-[#7A8B7E] uppercase">{t.irrigationPlannerPage.refEt0}</div>
                    <div className="text-sm font-mono font-semibold text-white mt-0.5">{result.et0_mm} mm/day</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
                    <div className="text-[10px] text-[#7A8B7E] uppercase">{t.irrigationPlannerPage.cropKc}</div>
                    <div className="text-sm font-mono font-semibold text-[#BEF264] mt-0.5">{result.kc}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
                    <div className="text-[10px] text-[#7A8B7E] uppercase">{t.irrigationPlannerPage.cropEtc}</div>
                    <div className="text-sm font-mono font-semibold text-white mt-0.5">{result.etc_mm} mm/day</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F3F7F1] border border-[#EEF2EC]">
                    <div className="text-[10px] text-[#7A8B7E] uppercase">{t.irrigationPlannerPage.interval}</div>
                    <div className="text-sm font-mono font-semibold text-white mt-0.5">
                      {t.irrigationPlannerPage.everyDays.replace('{days}', result.recommended_interval_days)}
                    </div>
                  </div>
                </div>
              </SpotlightCard>

              {/* Resource Savings Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#84CC16]/20 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#84CC16]/20 text-[#84CC16] flex items-center justify-center shrink-0">
                    <Waves size={20} />
                  </div>
                  <div>
                    <div className="text-xs text-[#5A6F5E] font-medium">{t.irrigationPlannerPage.waterConservation}</div>
                    <div className="text-lg font-mono font-bold text-white mt-0.5">
                      {result.savings.water_saved_litres_day.toLocaleString()} L <span className="text-xs text-[#BEF264]">{t.irrigationPlannerPage.savedPct.replace('{pct}', result.savings.water_saved_pct)}</span>
                    </div>
                    <div className="text-[11px] text-[#7A8B7E]">{t.irrigationPlannerPage.vsFlood}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#84CC16]/20 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Zap size={20} />
                  </div>
                  <div>
                    <div className="text-xs text-[#5A6F5E] font-medium">{t.irrigationPlannerPage.energySavings}</div>
                    <div className="text-lg font-mono font-bold text-white mt-0.5">
                      ~{result.savings.electricity_kwh_saved_day} kWh / day
                    </div>
                    <div className="text-[11px] text-[#7A8B7E]">{t.irrigationPlannerPage.energyDesc}</div>
                  </div>
                </div>
              </div>

              {/* Critical Stages & Agronomic Advisory */}
              <div className="p-4 rounded-xl bg-[#F2F7F0] border border-[#E2EAE0] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#BEF264]">
                  <Sprout size={14} />
                  <span>{t.irrigationPlannerPage.criticalStages}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.critical_stages.map((stg, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-md bg-[#E6F2E1] text-[#2D4734] text-[11px] font-medium border border-[#EEF2EC]">
                      {stg}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#3D5242] pt-1 leading-relaxed border-t border-[#EEF2EC]">
                  {result.advisory}
                </p>
              </div>

              {/* 7-Day Forecast Schedule */}
              <SpotlightCard className="p-5 bg-white border border-[#E2EAE0] rounded-2xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-2">
                    <Calendar size={14} className="text-[#84CC16]" />
                    <span>{t.irrigationPlannerPage.forecastTitle}</span>
                  </h3>
                  <span className="text-[11px] text-[#7A8B7E]">{t.irrigationPlannerPage.forecastUnit}</span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {result.weekly_schedule.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-2 sm:p-2.5 rounded-xl border text-center transition ${
                        idx === 0
                          ? 'bg-[#E6F2E1] border-[#84CC16]/40 text-white'
                          : 'bg-[#F3F7F1] border-[#EEF2EC] text-[#3D5242]'
                      }`}
                    >
                      <div className="text-[10px] font-medium text-[#647868]">{item.day}</div>
                      <div className="text-xs font-mono font-bold text-[#BEF264] mt-1">
                        {Math.round(item.volume_litres / 1000)}k <span className="text-[9px]">L</span>
                      </div>
                      <div className="text-[10px] font-mono text-[#5A6F5E] mt-0.5">
                        {item.pump_minutes} {t.irrigationPlannerPage.minUnit}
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
