import { useState, useEffect, useRef } from 'react';
import LoadingSpinner from '../components/LoadingSpinner';
import Toast from '../components/Toast';
import SpotlightCard from '../components/SpotlightCard';
import AnimatedCounter from '../components/AnimatedCounter';
import ShinyText from '../components/ShinyText';
import { FlaskConical, Thermometer, CloudRain, Sprout, Printer, Share2, Upload, CheckCircle2, Info } from 'lucide-react';

import { useAuth } from '../context/AuthContext';

import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';






const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const numericRules = {

  nitrogen: { min: 0, max: 200 },

  phosphorus: { min: 0, max: 200 },

  potassium: { min: 0, max: 250 },

  ph: { min: 0, max: 14 },

  rainfall: { min: 0, max: 5000 },

  temperature: { min: -5, max: 55 },

};



function getError(name, value) {

  if (value === '' || value === null) return null;

  const num = parseFloat(value);

  if (isNaN(num)) return 'Enter a valid number';

  const rule = numericRules[name];

  if (!rule) return null;

  if (num < rule.min || num > rule.max) return `Must be between ${rule.min} and ${rule.max}`;

  return null;

}



function FertilizerTreatment() {

  const { t, lang } = useLanguage();



  const [options, setOptions] = useState({ soil_types: [], crop_types: [] });

  const [form, setForm] = useState({

    nitrogen: '', phosphorus: '', potassium: '', ph: '', rainfall: '', temperature: '',

    soil_color: '', crop: '',

  });



  const [shops, setShops] = useState([]);

  const [shopsStatus, setShopsStatus] = useState(null);

  const [shopsLoading, setShopsLoading] = useState(false);

  const [shopsError, setShopsError] = useState('');



  const [result, setResult] = useState(null);
  const [soilSourceMode, setSoilSourceMode] = useState('manual'); // 'upload' | 'manual' | 'reference'
  const [ocrFile, setOcrFile] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrExtracted, setOcrExtracted] = useState(false);

  const handleOcrExtract = async () => {
    if (!ocrFile || ocrLoading) return;
    setOcrLoading(true);
    setOcrError('');
    try {
      const formData = new FormData();
      formData.append('file', ocrFile);
      const res = await fetch(`${API_BASE}/ocr/soil-card`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) throw new Error(t.fertilizerPage.ocrFailed);
      const data = await res.json();
      setForm((prev) => ({
        ...prev,
        nitrogen: data.N !== null && data.N !== undefined ? String(data.N) : prev.nitrogen,
        phosphorus: data.P !== null && data.P !== undefined ? String(data.P) : prev.phosphorus,
        potassium: data.K !== null && data.K !== undefined ? String(data.K) : prev.potassium,
        ph: data.pH !== null && data.pH !== undefined ? String(data.pH) : prev.ph,
      }));
      setOcrExtracted(true);
    } catch (err) {
      setOcrError(err.message || t.fertilizerPage.ocrFailed);
    } finally {
      setOcrLoading(false);
    }
  };

  const handleUseRegionalReference = () => {
    setSoilSourceMode('reference');
    setOcrExtracted(false);
    setOcrError('');
    const zone = savedLocation?.zone;
    if (zone) {
      setForm((prev) => ({
        ...prev,
        nitrogen: zone.N !== undefined && zone.N !== null ? String(zone.N) : prev.nitrogen,
        phosphorus: zone.P !== undefined && zone.P !== null ? String(zone.P) : prev.phosphorus,
        potassium: zone.K !== undefined && zone.K !== null ? String(zone.K) : prev.potassium,
        ph: zone.ph !== undefined && zone.ph !== null ? String(zone.ph) : prev.ph,
      }));
    }
  };



  // Resolve location and store coordinates

// resolveLocation is now handled via useFarmLocation context



// Use location from shared context

  const { savedLocation } = useFarmLocation();
  const shopsReqRef = useRef(0);
  const autoFilledRef = useRef({});



  // Autofill only values returned for the currently selected location.
  const num = (value) =>
    value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
      ? Number(value)
      : null;

  useEffect(() => {
    const weather = savedLocation?.weather;
    const zone = savedLocation?.zone;
    const values = {
      temperature: num(weather?.temperature),
      rainfall: num(weather?.rainfall),
      nitrogen: num(zone?.N),
      phosphorus: num(zone?.P),
      potassium: num(zone?.K),
      ph: num(zone?.ph),
    };
    setForm((previous) => {
      const next = { ...previous };
      Object.entries(values).forEach(([key, value]) => {
        if (value === null) return;
        const current = previous[key];
        const wasAutoFilled = Object.prototype.hasOwnProperty.call(autoFilledRef.current, key)
          && String(current) === String(autoFilledRef.current[key]);
        if (current === '' || current === null || current === undefined || wasAutoFilled) {
          next[key] = value;
          autoFilledRef.current[key] = value;
        }
      });
      return next;
    });
  }, [savedLocation?.weather, savedLocation?.zone]);

  const locationKey = `${savedLocation?.lat}_${savedLocation?.lon}`;
  const [prevLocationKey, setPrevLocationKey] = useState(locationKey);
  if (prevLocationKey !== locationKey) {
    setPrevLocationKey(locationKey);
    setShops([]);
    setShopsStatus(null);
    setShopsError('');
    setShopsLoading(false);
  }

  const fetchNearbyShops = async () => {
    const lat = Number(savedLocation?.lat);
    const lon = Number(savedLocation?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setShopsError(t.fertilizerPage.selectLocationFirst);
      return;
    }
    const requestId = ++shopsReqRef.current;
    setShopsLoading(true);
    setShopsError('');
    setShopsStatus(null);
    try {
      const response = await fetch(`${API_BASE}/nearby-shops?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || data.message || 'Failed to get nearby shops.');
      if (requestId !== shopsReqRef.current) return;
      setShops(Array.isArray(data.shops) ? data.shops : []);
      setShopsStatus(data.status || 'success');
    } catch (err) {
      if (requestId !== shopsReqRef.current) return;
      setShopsError(err?.message || 'Could not load nearby shops.');
      setShops([]);
    } finally {
      if (requestId === shopsReqRef.current) setShopsLoading(false);
    }
  };

  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null); // {msg, type}



  const showToast = (msg, type = 'success') => {

    setToast({ msg, type });

  };



  const handleToastClose = () => setToast(null);



  useEffect(() => {

    fetch(`${API_BASE}/fertilizer-options`)

      .then((r) => r.json())

      .then(setOptions)

      .catch(() => {});

  }, []);



  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });



  const climateFields = [

    { name: 'temperature', label: 'Temperature', unit: '°C', icon: Thermometer },

    { name: 'rainfall', label: 'Rainfall', unit: 'mm/yr', icon: CloudRain },

  ];

  const npkFields = [

    { name: 'nitrogen', label: 'Nitrogen' },

    { name: 'phosphorus', label: 'Phosphorus' },

    { name: 'potassium', label: 'Potassium' },

    { name: 'ph', label: 'Soil pH' },

  ];



  const allFilled =

    climateFields.every((f) => form[f.name] !== '') &&

    npkFields.every((f) => form[f.name] !== '') &&

    form.soil_color !== '' && form.crop !== '';

  const hasErrors = Object.keys(numericRules).some((key) => getError(key, form[key]));



  const handleSubmit = async () => {

    setLoading(true);

    setError('');

    setResult(null);

    try {

      const payload = {

        nitrogen: parseFloat(form.nitrogen),

        phosphorus: parseFloat(form.phosphorus),

        potassium: parseFloat(form.potassium),

        ph: parseFloat(form.ph),

        rainfall: parseFloat(form.rainfall),

        temperature: parseFloat(form.temperature),

        soil_color: form.soil_color,

        crop: form.crop,

      };

      const res = await fetch(`${API_BASE}/predict/fertilizer`, {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        credentials: 'include',

        body: JSON.stringify(payload),

      });

      const data = await res.json();

      if (!res.ok) {

        const msg = Array.isArray(data.detail)

          ? data.detail.map((d) => d.msg).join(', ')

          : data.detail || t.fertilizerPage.predictionFailed;

        throw new Error(msg);

      }

      setResult(data.suggestions);

      setNote(data.note || '');

    } catch (err) {

      setError(err.message || t.fertilizerPage.genericError);

    } finally {

      setLoading(false);

    }

  };



  const rankLabels = t.fertilizerPage.rankLabels;



  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
            <FlaskConical size={13} />
            <ShinyText text={t.fertilizerPage.badge} speed={4} className="text-[11px] font-semibold" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            {t.pages.fertTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
            {t.pages.fertSub}
          </p>
        </div>
      </div>

      <div className="agri-glass-card p-6 sm:p-8 space-y-7">
        {/* --- FORM INPUTS (Hidden during print) --- */}
        <div className="space-y-7 no-print">
          {/* --- CROP & SOIL COLOR --- */}
          <div>
            <h3 className="text-xs font-semibold text-[#15803D] uppercase tracking-wider mb-3">
              {t.fertilizerPage.cropSoilSection}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#647868] block mb-1.5">{t.fertilizerPage.cropLabel}</label>
                <select
                  name="crop"
                  value={form.crop}
                  onChange={handleChange}
                  className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-4 py-3 text-sm text-[#14331B] focus:outline-none focus:ring-2 focus:ring-[#84CC16]"
                >
                  <option value="" className="bg-[#F7FAF5]">{t.fertilizerPage.selectCrop}</option>
                  {options.crop_types.map((c) => (
                    <option key={c} value={c} className="bg-[#F7FAF5]">{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#647868] block mb-1.5">{t.fertilizerPage.soilColorLabel}</label>
                <select
                  name="soil_color"
                  value={form.soil_color}
                  onChange={handleChange}
                  className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-4 py-3 text-sm text-[#14331B] focus:outline-none focus:ring-2 focus:ring-[#84CC16]"
                >
                  <option value="" className="bg-[#F7FAF5]">{t.fertilizerPage.selectSoilColor}</option>
                  {options.soil_types.map((s) => (
                    <option key={s} value={s} className="bg-[#F7FAF5]">{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="h-px bg-[#EBF2E8]" />

          {/* --- CLIMATE --- */}
          <div>
            <h3 className="text-xs font-semibold text-[#15803D] uppercase tracking-wider mb-3">
              {t.fertilizerPage.climateSection}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {climateFields.map((f) => {
                const fieldError = getError(f.name, form[f.name]);
                return (
                  <div
                    key={f.name}
                    className={`rounded-2xl p-4 border transition ${
                      fieldError ? 'bg-red-50 border-red-500/50' : 'bg-[#F7FAF5] border-[#E2EAE0] hover:border-[#CBD8C7]'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#F3F7F1] flex items-center justify-center mb-2 border border-[#E2EAE0] text-[#F59E0B]">
                      <f.icon size={14} strokeWidth={1.8} />
                    </div>
                    <label className="text-[10px] text-[#647868] block leading-tight mb-1">{f.label}</label>
                    <div className="flex items-baseline gap-1">
                      <input
                        type="number"
                        step="any"
                        name={f.name}
                        value={form[f.name]}
                        onChange={handleChange}
                        className="w-full bg-transparent text-base font-serif font-bold text-[#14331B] focus:outline-none min-w-0"
                      />
                      <span className="text-[10px] text-[#6D8071] shrink-0 font-medium">{f.unit}</span>
                    </div>
                    {fieldError && <p className="text-[10px] text-red-700 mt-1">{fieldError}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-[#EBF2E8]" />

          {/* --- SOIL NUTRIENTS --- */}
          <div>
            <h3 className="text-xs font-semibold text-[#15803D] uppercase tracking-wider mb-1">
              {t.fertilizerPage.soilNutrientsSection}
            </h3>
            <p className="text-xs text-[#647868] mb-3.5">
              {t.fertilizerPage.soilNutrientsHint}
            </p>

            {/* Farmer-friendly Soil Health Card / Manual / Reference selector */}
            <div className="mb-4 p-4 rounded-2xl bg-[#F7FAF5] border border-[#E2EAE0] space-y-3">
              <div>
                <div className="text-xs font-semibold text-[#14331B]">{t.fertilizerPage.soilCardQuestion}</div>
                <div className="text-[11px] text-[#647868] mt-0.5">{t.fertilizerPage.soilCardSub}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setSoilSourceMode('upload'); setOcrError(''); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    soilSourceMode === 'upload'
                      ? 'bg-[#1B4332] text-white font-bold'
                      : 'bg-[#F3F7F1] text-[#2D4734] hover:bg-[#EBF2E8] border border-[#E2EAE0]'
                  }`}
                >
                  {t.fertilizerPage.optYesUpload}
                </button>
                <button
                  type="button"
                  onClick={() => { setSoilSourceMode('manual'); setOcrExtracted(false); setOcrError(''); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    soilSourceMode === 'manual'
                      ? 'bg-[#1B4332] text-white font-bold'
                      : 'bg-[#F3F7F1] text-[#2D4734] hover:bg-[#EBF2E8] border border-[#E2EAE0]'
                  }`}
                >
                  {t.fertilizerPage.optNoManual}
                </button>
                <button
                  type="button"
                  onClick={handleUseRegionalReference}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    soilSourceMode === 'reference'
                      ? 'bg-amber-400 text-[#070B06] font-bold'
                      : 'bg-[#F3F7F1] text-[#2D4734] hover:bg-[#EBF2E8] border border-[#E2EAE0]'
                  }`}
                >
                  {t.fertilizerPage.optUseRef}
                </button>
              </div>

              {soilSourceMode === 'upload' && (
                <div className="pt-2 space-y-2.5 border-t border-[#E2EAE0]">
                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                    <label className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F7FAF5] border border-dashed border-[#84CC16]/40 text-xs text-[#5A6F5E] cursor-pointer hover:border-[#84CC16]">
                      <Upload size={14} className="text-[#15803D] shrink-0" />
                      <span className="truncate">{ocrFile ? ocrFile.name : t.fertilizerPage.uploadCardPrompt}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => { setOcrFile(e.target.files[0] || null); setOcrExtracted(false); setOcrError(''); }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleOcrExtract}
                      disabled={!ocrFile || ocrLoading}
                      className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {ocrLoading ? t.fertilizerPage.extractingCard : t.fertilizerPage.extractCardBtn}
                    </button>
                  </div>
                  {ocrError && <p className="text-xs text-red-700">{ocrError}</p>}
                  {ocrExtracted && (
                    <div className="flex items-center gap-2 text-xs text-[#1B4332] bg-[#84CC16]/10 border border-[#84CC16]/30 rounded-xl px-3 py-2">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>{t.fertilizerPage.extractedBadge}</span>
                    </div>
                  )}
                </div>
              )}

              {soilSourceMode === 'reference' && (
                <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                  <Info size={14} className="shrink-0 mt-0.5" />
                  <span>{savedLocation?.zone ? t.fertilizerPage.estimatedBadge : t.fertilizerPage.noLocationForRef}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {npkFields.map((f) => {
                const fieldError = getError(f.name, form[f.name]);
                return (
                  <div
                    key={f.name}
                    className={`rounded-2xl p-4 border transition ${
                      fieldError ? 'bg-red-50 border-red-500/50' : 'bg-[#F7FAF5] border-[#E2EAE0] hover:border-[#CBD8C7]'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#F3F7F1] flex items-center justify-center mb-2 border border-[#E2EAE0] text-[#15803D]">
                      <Sprout size={14} strokeWidth={1.8} />
                    </div>
                    <label className="text-[10px] text-[#647868] block leading-tight mb-1">{f.label}</label>
                    <input
                      type="number"
                      step="any"
                      name={f.name}
                      value={form[f.name]}
                      onChange={handleChange}
                      className="w-full bg-transparent text-base font-serif font-bold text-[#14331B] focus:outline-none"
                    />
                    {fieldError && <p className="text-[10px] text-red-700 mt-1">{fieldError}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!allFilled || loading || hasErrors}
            className="w-full agri-btn-primary py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            {loading ? t.fertilizerPage.analyzingBtn : t.fertilizerPage.recommendBtn}
          </button>

          {error && <p className="text-red-700 text-sm">{error}</p>}
        </div>



        {result && (
          <div className="pt-2 space-y-4 agri-animate-fade-in">
            <h3 className="text-xs font-semibold text-[#15803D] uppercase tracking-wider mb-2">
              {t.fertilizerPage.resultsHeading}
            </h3>

            <div className="space-y-3">
              {result.map((r, i) => (
                <SpotlightCard
                  key={r.fertilizer}
                  spotlightColor={i === 0 ? "rgba(132, 204, 22, 0.22)" : "rgba(132, 204, 22, 0.12)"}
                  borderColor={i === 0 ? "rgba(132, 204, 22, 0.5)" : "rgba(255, 255, 255, 0.15)"}
                  className={`rounded-2xl p-5 border transition ${
                    i === 0
                      ? 'bg-gradient-to-r from-[#142311] to-[#1C3218] border-[#84CC16]/40 text-[#14331B] shadow-lg'
                      : 'bg-[#F7FAF5] border-[#E2EAE0] text-[#14331B]'
                  }`}
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className={`text-[10px] font-bold uppercase tracking-wider ${i === 0 ? 'text-[#15803D]' : 'text-[#647868]'}`}>
                        {rankLabels[i]}
                      </div>
                      <div className="text-lg font-serif font-bold mt-0.5 text-[#14331B]">{r.fertilizer}</div>
                      <div className="text-xs mt-1 text-[#5A6F5E] leading-relaxed">
                        {r.description}
                      </div>
                      {r.price_estimate && (
                        <div className={`text-[11px] mt-2 font-medium flex items-center gap-1 ${i === 0 ? 'text-[#1B4332]' : 'text-[#15803D]'}`}>
                          <span>{r.price_estimate}</span>
                          <span className="text-[#647868] font-normal">{t.fertilizerPage.approxPrice}</span>
                        </div>
                      )}
                    </div>
                    <div className={`text-2xl font-serif font-bold shrink-0 ${i === 0 ? 'text-[#15803D]' : 'text-[#1B4332]'}`}>
                      <AnimatedCounter value={Math.round(r.confidence * 100)} suffix="%" duration={1000} />
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>

            {note && <p className="text-[11px] text-[#647868] mt-3 leading-relaxed">{note}</p>}



            {/* Action buttons */}
            <div className="mt-4 flex flex-wrap gap-3 no-print">
              <button
                type="button"
                onClick={() => {
                  showToast(t.fertilizerPage.printToast);
                  window.print();
                }}
                className="inline-flex items-center justify-center gap-2 bg-[#EBF2E8] text-[#14331B] rounded-xl px-5 py-3 hover:bg-white/20 transition-colors text-xs font-semibold border border-[#DDE6DA] cursor-pointer w-full sm:w-auto"
              >
                <Printer size={15} />
                <span>{t.fertilizerPage.printBtn}</span>
              </button>

              <button
                onClick={fetchNearbyShops}
                disabled={shopsLoading || !savedLocation?.lat}
                className="agri-btn-primary rounded-xl px-5 py-3 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {shopsLoading ? t.fertilizerPage.searchingShops : t.fertilizerPage.findShopsBtn}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `AgriSense AI recommends ${result[0].fertilizer} (${Math.round(result[0].confidence * 100)}%) for my farm${savedLocation?.name ? ' in ' + savedLocation.name : ''}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white rounded-xl px-5 py-3 hover:bg-[#20bd5a] transition-colors text-xs font-semibold cursor-pointer w-full sm:w-auto"
              >
                <Share2 size={15} />
                <span>{t.fertilizerPage.shareWhatsapp}</span>
              </a>
            </div>

            {/* Shops results */}
            {shopsLoading && (
              <div className="agri-glass-card p-4 mt-3 text-xs text-[#5A6F5E] flex items-center justify-center gap-3">
                <LoadingSpinner size={20} />
                <span>{t.fertilizerPage.searchingShopsMsg}</span>
              </div>
            )}

            {shopsError && (
              <div className="bg-red-50 border border-red-500/40 rounded-xl p-3.5 mt-3 text-xs text-red-700">
                {shopsError}
              </div>
            )}

            {!shopsLoading && shopsStatus === 'service_error' && (
              <div className="bg-[#FFFBEB] border border-[#F59E0B]/30 rounded-xl p-3.5 mt-3 text-xs text-amber-800">
                {t.fertilizerPage.serviceBusy}
              </div>
            )}

            {!shopsLoading && shopsStatus === 'no_results' && (
              <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3.5 mt-3 text-xs text-amber-900">
                {lang === 'mr'
                  ? 'तुमच्या भागातील दुकाने OpenStreetMap मध्ये नोंदवलेली नाहीत. जवळची खत दुकाने पाहण्यासाठी खालील Google Maps बटणावर क्लिक करा.'
                  : 'No fertilizer shops are listed in OpenStreetMap for this area. Click the Google Maps buttons below to see nearby shops.'}
              </div>
            )}

            {!shopsLoading && shops.length > 0 && (
              <div className="space-y-3 mt-3">
                <p className="text-[11px] text-[#5A6F5E] font-medium">
                  {lang === 'mr' ? 'स्रोत: OpenStreetMap (अंदाजे अंतर)' : 'Source: OpenStreetMap (approximate road distance)'}
                </p>
                {shops.map((shop, i) => (
                  <div key={i} className="bg-[#F7FAF5] rounded-2xl p-4 border border-[#E2EAE0] hover:border-[#CBD8C7] transition">
                    <h4 className="font-bold text-[#14331B] text-sm">{shop.name}</h4>
                    <p className="text-xs text-[#647868] mt-0.5">
                      {shop.distance_km.toFixed(1)} km{shop.address ? ` — ${shop.address}` : ''}
                      {shop.phone ? ` · 📞 ${shop.phone}` : ''}
                    </p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${shop.lat},${shop.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-2 text-[#15803D] hover:underline text-xs font-semibold"
                    >
                      {t.fertilizerPage.directions}
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* Always-available Google Maps search links when location is set */}
            {savedLocation?.lat && (
              <div className="mt-4 pt-3 border-t border-[#EBF2E8] space-y-2 no-print">
                <p className="text-xs text-[#4A6150]">
                  {lang === 'mr'
                    ? 'Google Maps वर तुमच्या निवडलेल्या गावाजवळील उपलब्ध खत दुकाने व कृषी केंद्रे पहा:'
                    : 'Open Google Maps to view available fertilizer shops and Krishi Kendras near your selected location:'}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`fertilizer shop near ${savedLocation.name || ''} ${savedLocation.district || 'Maharashtra'}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#EBF4E7] text-[#1B4332] border border-[#C6DFBF] rounded-xl px-4 py-2.5 hover:bg-[#1B4332] hover:text-white text-xs font-semibold transition"
                  >
                    {t.fertilizerPage.googleMapsDealers}
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`krushi kendra near ${savedLocation.name || ''} ${savedLocation.district || 'Maharashtra'}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-[#F7FAF5] text-[#14331B] border border-[#E2EAE0] rounded-xl px-4 py-2.5 hover:bg-[#EBF4E7] hover:border-[#86C59E] text-xs font-semibold transition"
                  >
                    {t.fertilizerPage.krushiKendra}
                  </a>
                </div>
              </div>
            )}

          </div>

        )}

      </div>

      {toast && (
        <Toast
          message={toast.msg}
          type={toast.type}
          onClose={handleToastClose}
        />
      )}

    </div>

  );

}



export default FertilizerTreatment;
