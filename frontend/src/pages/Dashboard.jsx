import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CloudSun,
  Sprout,
  ScanLine,
  FlaskConical,
  TrendingUp,
  IndianRupee,
  FileSearch,
  Calculator,
  Store,
  ClipboardList,
  Landmark,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ArrowRight,
  MapPin,
  Sparkles,
  ShieldAlert,
  Scale,
  Clock,
  Cpu,
  Droplets,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from '../components/SpotlightCard';
import AnimatedCounter from '../components/AnimatedCounter';
import ShinyText from '../components/ShinyText';
import ProgressRing from '../components/ProgressRing';
import FloatingBotanicals from '../components/FloatingBotanicals';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function Dashboard() {
  const { user } = useAuth();
  const { savedLocation, openLocationModal } = useFarmLocation();
  const { t } = useLanguage();

  const [weatherData, setWeatherData] = useState(null);
  const [mandiHighlights, setMandiHighlights] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(null);
  const [dailyTip, setDailyTip] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t.dashboard.greetingMorning;
    if (hour < 17) return t.dashboard.greetingAfternoon;
    return t.dashboard.greetingEvening;
  };

  const getSeasonInfo = () => {
    const month = new Date().getMonth();
    if (month >= 5 && month <= 9) {
      return { name: 'Kharif Season', sub: 'Monsoon Sowings & Active Crop Protection' };
    } else if (month >= 10 || month <= 2) {
      return { name: 'Rabi Season', sub: 'Post-Monsoon Irrigation & Harvest Prep' };
    } else {
      return { name: 'Zaid / Summer Season', sub: 'Irrigated Cash Crops & Soil Nourishment' };
    }
  };

  useEffect(() => {
    const lat = Number(savedLocation?.lat);
    const lon = Number(savedLocation?.lon);

    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      fetch(`${API_BASE}/weather-advisory?lat=${lat}&lon=${lon}&crop=general`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => setWeatherData(data))
        .catch(() => setWeatherData(null))
        .finally(() => setLoadingWeather(false));
    } else {
      setWeatherData(null);
      setLoadingWeather(false);
    }

    fetch(`${API_BASE}/mandi-prices`)
      .then((res) => (res.ok ? res.json() : null))
      .then((res) => {
        if (res?.data && Array.isArray(res.data)) {
          setMandiHighlights(res.data.slice(0, 3));
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/farming-tips/daily`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tip) setDailyTip(data.tip);
      })
      .catch(() => {});

    if (user) {
      fetch(`${API_BASE}/expenses`, {
        credentials: 'include',
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.total !== undefined) {
            setTotalExpenses(data.total);
          }
        })
        .catch(() => {});
    }
  }, [savedLocation, user]);

  const season = getSeasonInfo();
  const zone = savedLocation?.zone;
  const maxMandiPrice = mandiHighlights.length
    ? Math.max(...mandiHighlights.map((m) => Number(m.modal_price) || 1), 1)
    : 1;

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-16 agri-animate-fade-in font-sans">
      {/* ── 1. GREETING & FARM LOCATION BAR ─────────────────────────── */}
      <div className="agri-glass-card p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EBF4E7] border border-[#C6DFBF] flex items-center justify-center text-[#1B4332] shrink-0">
            <Sprout size={26} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14331B] tracking-tight">
                {getGreeting()}, {user?.name ? user.name.split(' ')[0] : t.farmer}
              </h1>
              <span className="text-xl">🌱</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6F5E] mt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EBF4E7] text-[#1B4332] font-semibold border border-[#C6DFBF]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                {season.name}
              </span>
              <span>•</span>
              <span className="text-[#4F6354]">{season.sub}</span>
            </div>
          </div>
        </div>

        <button
          onClick={openLocationModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7FAF5] hover:bg-[#EBF4E7] border border-[#DDE6DA] hover:border-[#2F855A] text-xs text-[#14331B] font-semibold transition cursor-pointer self-start md:self-auto"
        >
          <MapPin size={15} className="text-[#1B4332] shrink-0" />
          <span className="truncate max-w-[200px]">
            {savedLocation?.name
              ? `${savedLocation.name}${savedLocation.district ? ` (${savedLocation.district})` : ''}`
              : t.setLocation}
          </span>
          <span className="text-[10px] text-[#2F855A] uppercase font-bold tracking-wider ml-1">
            {t.common.change}
          </span>
        </button>
      </div>

      {/* ── 2. DARK EMERALD DECISION HERO BANNER ────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl agri-hero-banner p-7 sm:p-9 text-white">
        <FloatingBotanicals />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 min-w-0 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-[#4ADE80]/30 text-[#BEF264] text-[11px] font-bold uppercase tracking-wider">
              <Sparkles size={13} className="text-[#4ADE80]" />
              <ShinyText text="AGRISENSE DECISION INTELLIGENCE" speed={3.5} className="text-[11px] font-bold tracking-wider" />
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
              {t.dashboard.heroTitle}
            </h2>

            <p className="text-sm text-[#D8F3DC] leading-relaxed max-w-2xl">
              {t.dashboard.heroDesc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/crop-recommendation"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#84CC16] hover:bg-[#9AE62E] text-[#0C1F14] text-xs sm:text-sm font-bold transition shadow-md"
              >
                <span>{t.dashboard.startCropAdvisor}</span>
                <ArrowRight size={16} />
              </Link>

              <Link
                to="/crop-compare"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition border border-white/20 backdrop-blur-sm"
              >
                <Scale size={16} className="text-[#BEF264]" />
                <span>{t.dashboard.compareCrops}</span>
              </Link>

              <Link
                to="/fertilizer-treatment"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition border border-white/20 backdrop-blur-sm"
              >
                <FileSearch size={16} className="text-[#7DD3FC]" />
                <span>{t.dashboard.scanSoilCard}</span>
              </Link>
            </div>
          </div>

          {/* Interactive Telemetry Rings Panel */}
          <div className="lg:col-span-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 flex items-center justify-around gap-3">
            {weatherData ? (
              <>
                <div className="text-center">
                  <ProgressRing
                    value={weatherData.best_spray_score ?? 0}
                    size={70}
                    strokeWidth={6}
                    color="#4ADE80"
                    trackColor="rgba(255,255,255,0.18)"
                    label={<span className="text-white text-xs font-bold">{weatherData.best_spray_score ?? 0}%</span>}
                  />
                  <div className="text-[11px] font-semibold text-[#D8F3DC] mt-1.5">Spray Window</div>
                </div>
                <div className="text-center">
                  <ProgressRing
                    value={weatherData.current?.humidity ?? 0}
                    size={70}
                    strokeWidth={6}
                    color="#38BDF8"
                    trackColor="rgba(255,255,255,0.18)"
                    label={<span className="text-white text-xs font-bold">{weatherData.current?.humidity ?? 0}%</span>}
                  />
                  <div className="text-[11px] font-semibold text-[#D8F3DC] mt-1.5">Humidity</div>
                </div>
              </>
            ) : (
              <div className="text-center py-3 px-2">
                <p className="text-xs text-[#D8F3DC] font-medium">
                  Select your farm location to activate live weather &amp; spray telemetry rings.
                </p>
                <button
                  type="button"
                  onClick={openLocationModal}
                  className="mt-2.5 text-xs font-bold text-[#1B4332] hover:underline cursor-pointer"
                >
                  {t.setLocation} →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── 2.5 SOIL ZONE SNAPSHOT & DAILY AGRONOMY WISDOM ──────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {dailyTip && (
          <SpotlightCard
            spotlightColor="rgba(47, 133, 90, 0.10)"
            borderColor="rgba(47, 133, 90, 0.35)"
            className={`${zone ? 'lg:col-span-8' : 'lg:col-span-12'} p-5 bg-white border border-[#E2EAE0]`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#EBF4E7] border border-[#C6DFBF] flex items-center justify-center shrink-0 text-xl">
                  {dailyTip.icon || '💡'}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#EBF4E7] text-[#1B4332] border border-[#C6DFBF]">
                      Daily Agronomy Wisdom • {dailyTip.category}
                    </span>
                    <span className="text-xs text-[#647868]">Source: {dailyTip.source}</span>
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#14331B] mt-1">
                    {dailyTip.title}
                  </h3>
                  <p className="text-xs text-[#4F6354] mt-1 leading-relaxed">
                    {dailyTip.tip}
                  </p>
                </div>
              </div>
              <Link
                to="/ai-assistant"
                className="inline-flex items-center gap-1 text-xs text-[#1B4332] hover:underline font-bold shrink-0 self-end sm:self-auto"
              >
                <span>Ask AI</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          </SpotlightCard>
        )}

        {zone && (
          <SpotlightCard
            spotlightColor="rgba(47, 133, 90, 0.10)"
            borderColor="rgba(47, 133, 90, 0.35)"
            className={`${dailyTip ? 'lg:col-span-4' : 'lg:col-span-12'} p-5 bg-white border border-[#E2EAE0]`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4332]">
                Regional Soil Reference
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                Estimated
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center mt-3">
              {[
                { label: 'N', val: zone.N ?? '—' },
                { label: 'P', val: zone.P ?? '—' },
                { label: 'K', val: zone.K ?? '—' },
                { label: 'pH', val: zone.ph ?? '—' },
              ].map((item) => (
                <div key={item.label} className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl py-2 px-1">
                  <div className="text-[10px] font-bold text-[#647868]">{item.label}</div>
                  <div className="text-sm font-serif font-bold text-[#14331B] mt-0.5">{item.val}</div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        )}
      </div>

      {/* ── 3. WEATHER TELEMETRY & APMC MANDI REFERENCE TICKER ──────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Weather Card */}
        <SpotlightCard
          spotlightColor="rgba(47, 133, 90, 0.08)"
          borderColor="rgba(47, 133, 90, 0.3)"
          className="p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC] mb-4">
              <div className="flex items-center gap-2">
                <CloudSun size={18} className="text-[#D97706]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14331B]">
                  Live Farm Conditions
                </h3>
              </div>
              <Link
                to="/weather-advisory"
                className="text-xs text-[#1B4332] hover:underline flex items-center gap-1 font-semibold"
              >
                <span>Full Advisory</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            {loadingWeather ? (
              <div className="py-8 text-center text-xs text-[#647868]">
                <span className="w-5 h-5 border-2 border-[#C6DFBF] border-t-[#1B4332] rounded-full animate-spin inline-block mb-2" />
                <p>Connecting to Open-Meteo farm radar...</p>
              </div>
            ) : weatherData ? (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-4xl font-serif font-bold text-[#14331B]">
                      {weatherData.current.temperature}°C
                    </span>
                    <div className="text-xs text-[#5A6F5E] mt-0.5">
                      Humidity {weatherData.current.humidity}% • Wind {Math.round(weatherData.current.wind_speed)} km/h
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#647868] block">Today's Rain</span>
                    <span className="text-lg font-serif font-bold text-[#0284C7]">
                      {weatherData.current.rainfall_today} mm
                    </span>
                  </div>
                </div>

                <div className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-2xl p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#647868] font-semibold">
                      Agro Spray Recommendation
                    </div>
                    {weatherData.advisories?.[0] ? (
                      <p className="text-xs text-[#14331B] font-medium mt-1">
                        {weatherData.advisories[0].title}: {weatherData.advisories[0].action}
                      </p>
                    ) : (
                      <p className="text-xs text-[#14331B] font-medium mt-1">
                        Conditions checked for spray safety
                      </p>
                    )}
                  </div>
                  {weatherData.best_spray_score >= 50 ? (
                    <span className="text-[10px] font-bold bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0] px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0">
                      <CheckCircle2 size={12} />
                      Safe Today
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0">
                      <AlertTriangle size={12} />
                      Caution
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#647868] py-4">Select your district to see live weather.</p>
            )}
          </div>

          <div className="text-[11px] text-[#647868] pt-4 border-t border-[#EEF2EC] mt-4 flex items-center justify-between">
            <span>Open-Meteo Satellite Model</span>
            <span className="text-[#15803D] font-semibold">Live Telemetry</span>
          </div>
        </SpotlightCard>

        {/* APMC Mandi Reference Ticker with Visual Bar */}
        <SpotlightCard
          spotlightColor="rgba(47, 133, 90, 0.08)"
          borderColor="rgba(47, 133, 90, 0.3)"
          className="p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC] mb-4">
              <div className="flex items-center gap-2">
                <Store size={18} className="text-[#1B4332]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#14331B]">
                  APMC Mandi Reference Ticker
                </h3>
              </div>
              <Link
                to="/mandi-rates"
                className="text-xs text-[#1B4332] hover:underline flex items-center gap-1 font-semibold"
              >
                <span>All Mandis</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            {mandiHighlights.length > 0 ? (
              <div className="space-y-3">
                {mandiHighlights.map((m) => {
                  const pct = Math.round(((Number(m.modal_price) || 0) / maxMandiPrice) * 100);
                  return (
                    <div
                      key={m.crop}
                      className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3.5 py-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-[#14331B] capitalize">{m.crop}</div>
                          <div className="text-[10px] text-[#647868]">
                            Top Hub: {m.top_mandis?.[0]?.market || 'Maharashtra APMC'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-serif font-bold text-[#14331B]">
                            ₹{m.modal_price} <span className="text-[10px] font-sans text-[#647868]">/ q</span>
                          </div>
                          <div className={`text-[10px] font-semibold ${m.change_7d >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                            {m.change_7d > 0 ? `+${m.change_7d}% weekly` : `${m.change_7d}%`}
                          </div>
                        </div>
                      </div>
                      <div className="w-full bg-[#E2EAE0] h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#1B4332] to-[#4ADE80] h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#647868] py-4">Fetching APMC reference rates...</p>
            )}
          </div>

          <div className="text-[11px] text-[#647868] pt-4 border-t border-[#EEF2EC] mt-4 flex items-center justify-between">
            <span>Govt. MSP / Reference Benchmark</span>
            <Link to="/mandi-rates" className="text-[#1B4332] hover:underline font-semibold">
              Explore Commodities →
            </Link>
          </div>
        </SpotlightCard>
      </div>

      {/* ── 4. TRACKED EXPENSES QUICK BANNER ────────────────────────── */}
      {totalExpenses !== null && (
        <div className="bg-[#EBF4E7] border border-[#C6DFBF] rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1B4332] flex items-center justify-center text-white">
              <IndianRupee size={20} />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1B4332] uppercase tracking-wide">
                Tracked Operational Input Costs
              </div>
              <div className="text-2xl font-serif font-bold text-[#14331B]">
                <AnimatedCounter value={totalExpenses} prefix="₹" duration={1000} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Link
              to="/expenses"
              className="text-xs bg-white hover:bg-[#F7FAF5] text-[#14331B] font-semibold px-4 py-2 rounded-xl border border-[#C6DFBF] transition"
            >
              Add Expense
            </Link>
            <Link
              to="/farm-budget"
              className="text-xs agri-btn-primary px-4 py-2 rounded-xl transition"
            >
              Budget Planner
            </Link>
          </div>
        </div>
      )}

      {/* ── 5. ALL 18 OPERATIONAL AGRI-ENGINES ──────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xs font-bold text-[#1B4332] uppercase tracking-wider">
              {t.dashboard.allToolsTitle}
            </h3>
            <p className="text-xs text-[#5A6F5E]">{t.dashboard.allToolsSub}</p>
          </div>
          <span className="text-xs font-semibold text-[#1B4332] bg-[#EBF4E7] border border-[#C6DFBF] px-3 py-1 rounded-full">
            {t.dashboard.enginesReady}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {[
            { icon: Sprout, title: 'Crop Advisor', desc: 'ML multi-variable crop recommendation', path: '/crop-recommendation', color: 'text-[#15803D]', badge: 'Popular' },
            { icon: Scale, title: 'Crop Compare', desc: 'Side-by-side multi-crop benchmarking', path: '/crop-compare', color: 'text-[#1B4332]', badge: 'Compare' },
            { icon: Clock, title: 'Growth Tracker', desc: 'Milestones & harvest countdown', path: '/growth-tracker', color: 'text-[#D97706]', badge: 'Lifecycle' },
            { icon: ShieldAlert, title: 'Pest Risk Radar', desc: '12-month phenology & climate alerts', path: '/pest-radar', color: 'text-[#DC2626]', badge: 'Bio-Radar' },
            { icon: ScanLine, title: 'Disease Scan', desc: 'Leaf quality & stress screening', path: '/disease-detection', color: 'text-[#0284C7]', badge: 'Vision' },
            { icon: CloudSun, title: 'Weather & Spray', desc: 'Live 4-day spray radar & advisories', path: '/weather-advisory', color: 'text-[#D97706]', badge: 'Live' },
            { icon: Droplets, title: 'Smart Irrigation', desc: 'FAO-56 ET0 water schedule & pump timer', path: '/irrigation-planner', color: 'text-[#0891B2]', badge: 'FAO-56' },
            { icon: Layers, title: 'Crop Rotation', desc: '3-season succession & companion LER', path: '/crop-rotation', color: 'text-[#059669]', badge: 'Soil Health' },
            { icon: Store, title: 'Mandi Rates', desc: 'APMC reference rates & MSP trends', path: '/mandi-rates', color: 'text-[#059669]', badge: 'Reference' },
            { icon: FlaskConical, title: 'Fertilizer Rx', desc: 'NPK formulations & Soil Card OCR', path: '/fertilizer-treatment', color: 'text-[#BE185D]' },
            { icon: TrendingUp, title: 'Yield & Profit', desc: 'Harvest volume & gross margin calculator', path: '/yield-profit', color: 'text-[#15803D]' },
            { icon: FileSearch, title: 'Soil Card OCR', desc: 'Auto-scan lab health cards (SHC)', path: '/soil-card-ocr', color: 'text-[#0284C7]', badge: 'OCR' },
            { icon: IndianRupee, title: 'Farm Expenses', desc: 'Log seeds, fertilizers & labor expenses', path: '/expenses', color: 'text-[#D97706]' },
            { icon: Calculator, title: 'Farm Budget', desc: 'Seasonal cashflow & margin planner', path: '/farm-budget', color: 'text-[#059669]' },
            { icon: ClipboardList, title: 'Farm Report', desc: 'Unified summary of past predictions', path: '/farm-report', color: 'text-[#15803D]' },
            { icon: Landmark, title: 'Gov. Schemes', desc: 'PM-Kisan, solar pumps & subsidies', path: '/government-schemes', color: 'text-[#0284C7]' },
            { icon: MessageCircle, title: 'AI Assistant', desc: 'Multilingual voice agronomist Q&A', path: '/ai-assistant', color: 'text-[#1B4332]', badge: 'Voice AI' },
          ].map((item) => (
            <Link key={item.title} to={item.path} className="group block">
              <SpotlightCard
                className="h-full p-4.5 flex flex-col justify-between"
                spotlightColor="rgba(47, 133, 90, 0.10)"
                borderColor="rgba(47, 133, 90, 0.35)"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-xl bg-[#F3F7F1] border border-[#E2EAE0] flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}>
                      <item.icon size={18} />
                    </div>
                    {item.badge && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#EBF4E7] text-[#1B4332] border border-[#C6DFBF]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#14331B] group-hover:text-[#2F855A] transition-colors">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#5A6F5E] mt-1 line-clamp-1">
                    {item.desc}
                  </div>
                </div>
                <div className="text-[10px] text-[#647868] font-bold uppercase tracking-wider mt-4 flex items-center gap-1 group-hover:text-[#1B4332] group-hover:translate-x-1 transition-all">
                  <span>{t.common.openTool}</span>
                  <span>→</span>
                </div>
              </SpotlightCard>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
