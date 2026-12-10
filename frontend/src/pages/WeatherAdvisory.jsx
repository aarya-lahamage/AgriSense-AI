import { useState, useEffect } from 'react';
import { Thermometer, Droplets, Wind, CloudRain, CloudSun, AlertTriangle, CheckCircle2, Info, Flame, RefreshCw, Volume2, VolumeX, Compass } from 'lucide-react';
import RadarWidget from '../components/RadarWidget';
import SpotlightCard from '../components/SpotlightCard';
import { speakText, stopSpeech, isSpeaking } from '../utils/speech';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const levelStyles = {
  ok: { bg: 'bg-[#ECFDF5]', icon: CheckCircle2, iconColor: 'text-emerald-700', label: 'text-emerald-800', border: 'border-[#A7F3D0]' },
  info: { bg: 'bg-[#EFF6FF]', icon: Info, iconColor: 'text-sky-700', label: 'text-sky-800', border: 'border-[#BFDBFE]' },
  warning: { bg: 'bg-[#FFFBEB]', icon: AlertTriangle, iconColor: 'text-amber-700', label: 'text-amber-800', border: 'border-[#FDE68A]' },
  danger: { bg: 'bg-[#FEF2F2]', icon: Flame, iconColor: 'text-red-700', label: 'text-red-800', border: 'border-[#FECACA]' },
};

function WeatherAdvisory() {
  const { savedLocation, locationVersion } = useFarmLocation();
  const { t, lang } = useLanguage();
  const [data, setData] = useState(null);
  const [crops, setCrops] = useState({});
  const [selectedCrop, setSelectedCrop] = useState('general');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE}/crops`)
      .then((r) => (r.ok ? r.json() : {}))
      .then(setCrops)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const lat = Number(savedLocation?.lat);
    const lon = Number(savedLocation?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return;
    }

    const controller = new AbortController();
    fetch(`${API_BASE}/weather-advisory?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&crop=${encodeURIComponent(selectedCrop)}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.detail || t.weatherAdvisoryPage.fetchError);
        return body;
      })
      .then((weather) => {
        setData(weather);
        setError('');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || t.weatherAdvisoryPage.fetchError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [savedLocation?.lat, savedLocation?.lon, selectedCrop, refreshKey, locationVersion]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((value) => value + 1);
  };
  const changeCrop = (cropKey) => {
    setLoading(true);
    setSelectedCrop(cropKey);
  };

  const stats = data
    ? [
        {
          label: lang === 'mr' ? 'किती उष्णता आहे (तापमान)' : 'How hot it is (Temp)',
          value: `${data.current.temperature}°C`,
          icon: Thermometer,
          color: 'text-[#D4A359]',
        },
        {
          label: lang === 'mr' ? 'हवेतील ओलावा (आर्द्रता)' : 'Moisture in the air',
          value: `${data.current.humidity}%`,
          icon: Droplets,
          color: 'text-[#38BDF8]',
        },
        {
          label: lang === 'mr' ? 'वाऱ्याचा वेग' : 'How fast wind blows',
          value: `${Math.round(data.current.wind_speed)} km/h`,
          sub: data.current.wind_gusts ? t.weatherAdvisoryPage.gusts.replace('{speed}', Math.round(data.current.wind_gusts)) : null,
          icon: Wind,
          color: 'text-[#15803D]',
        },
        {
          label: lang === 'mr' ? 'आजचा अपेक्षित पाऊस' : 'Expected rain today',
          value: `${data.current.rainfall_today} mm`,
          icon: CloudRain,
          color: 'text-[#2B698C]',
        },
      ]
    : [];

  const formatDay = (dateStr, i) =>
    i === 0 ? t.weatherAdvisoryPage.today : new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short' });

  const scoreColor = (score) =>
    score >= 70 ? 'text-[#3F7535]' : score >= 40 ? 'text-[#9E6B18]' : 'text-[#B43826]';
  const scoreBar = (score) =>
    score >= 70 ? 'bg-[#3F7535]' : score >= 40 ? 'bg-[#9E6B18]' : 'bg-[#B43826]';

  const handleSpeakAdvisories = () => {
    if (speaking && isSpeaking()) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    if (!data?.advisories?.length) return;
    const topThree = data.advisories
      .slice(0, 3)
      .map((a) => `${a.title}. ${a.message}`)
      .join(' ');
    setSpeaking(true);
    speakText(`Weather advisory for ${data.crop}. ${topThree}`, () => setSpeaking(false));
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Cinematic Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#38BDF8]/20 text-[#BAE6FD] border border-[#38BDF8]/30 mb-2">
              <Compass size={13} />
              <span>{t.weatherAdvisoryPage.badge}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.pages.weatherTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              {t.pages.weatherSub}
            </p>
          </div>

          <button
            onClick={refresh}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 bg-[#EBF2E8] hover:bg-white/20 active:scale-95 text-xs text-[#14331B] font-semibold px-4 py-2.5 rounded-xl border border-[#CBD8C7] transition shadow-sm cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>{t.weatherAdvisoryPage.refreshRadar}</span>
          </button>
        </div>
      </div>

      {/* Crop Selector Tabs */}
      <div className="agri-glass-card p-5 space-y-2.5">
        <div className="text-xs font-semibold text-[#15803D] uppercase tracking-wider">
          {t.weatherAdvisoryPage.selectCrop}
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(crops).map(([key, label]) => {
            const isSelected = selectedCrop === key;
            return (
              <button
                key={key}
                onClick={() => changeCrop(key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#1B4332] text-white font-bold shadow-[0_0_15px_rgba(132,204,22,0.4)]'
                    : 'bg-[#F4F7F2] text-[#5A6F5E] hover:text-[#14331B] border border-[#E2EAE0] hover:border-white/25'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-500/40 rounded-2xl text-red-700 text-xs flex items-center gap-2">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="agri-glass-card p-10 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#5A6F5E]">{t.weatherAdvisoryPage.connecting}</p>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="agri-glass-card p-8 text-center space-y-3">
          <CloudSun className="w-10 h-10 text-[#15803D] mx-auto opacity-80" />
          <h3 className="text-base font-serif font-semibold text-[#14331B]">{t.weatherAdvisoryPage.locationRequiredTitle}</h3>
          <p className="text-xs text-[#647868] max-w-md mx-auto">
            {t.weatherAdvisoryPage.locationRequiredDesc}
          </p>
        </div>
      )}

      {data && !loading && (
        <div className="space-y-6">
          {/* Microclimate Sensors & Atmospheric Radar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            <div className="md:col-span-2 grid grid-cols-2 gap-3.5">
              {stats.map((s) => (
                <div key={s.label} className="bg-[#F7FAF5] p-4.5 rounded-2xl border border-[#E2EAE0] shadow-xs hover:border-[#84CC16]/30 transition flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-[#647868] uppercase tracking-wider">{s.label}</span>
                    <s.icon size={16} className={s.color} />
                  </div>
                  <div className="text-2xl font-serif font-bold text-[#14331B]">{s.value}</div>
                  {s.sub && <div className="text-[10px] text-[#5A6F5E] mt-0.5">{s.sub}</div>}
                </div>
              ))}
            </div>
            <div className="md:col-span-1">
              <RadarWidget
                title={lang === 'mr' ? 'वाऱ्याची दिशा' : 'Wind Direction'}
                subtitle={data.current.observed_at ? `${lang === 'mr' ? 'वेळ:' : 'Updated:'} ${data.current.observed_at.slice(11, 16)}` : 'Open-Meteo'}
                windDirectionDeg={data.current.wind_direction_deg}
                windDirectionCardinal={data.current.wind_direction_cardinal}
                windSpeed={data.current.wind_speed}
                compact={true}
                className="h-full justify-between"
              />
            </div>
          </div>

          {/* Actionable Advisories List */}
          <div className="agri-glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#14331B] uppercase tracking-wider">
                  {t.weatherAdvisoryPage.advisoriesHeading.replace('{crop}', data.crop)}
                </h3>
                <p className="text-xs text-[#5A6F5E]">{t.weatherAdvisoryPage.advisoriesSub}</p>
              </div>

              <button
                onClick={handleSpeakAdvisories}
                className={`flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-xl border transition cursor-pointer ${
                  speaking
                    ? 'bg-amber-500/20 text-amber-700 border-amber-400/50 animate-pulse'
                    : 'bg-[#F7FAF5] text-[#14331B] border-[#DDE6DA] hover:border-white/30'
                }`}
              >
                {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{speaking ? t.weatherAdvisoryPage.stopAudio : t.weatherAdvisoryPage.audioBrief}</span>
              </button>
            </div>

            <div className="space-y-3">
              {data.advisories.map((a, i) => {
                const style = levelStyles[a.level] || levelStyles.info;
                const IconComponent = style.icon;
                return (
                  <div
                    key={i}
                    className={`rounded-2xl p-4.5 border ${style.border} ${style.bg} transition-all`}
                  >
                    <div className="flex items-start gap-3">
                      <IconComponent size={18} className={`${style.iconColor} shrink-0 mt-0.5`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#14331B]">{a.title}</h4>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-white border border-[#DDE6DA] ${style.label}`}>
                            {a.action}
                          </span>
                        </div>
                        <p className="text-xs text-[#3D5242] mt-1.5 leading-relaxed">{a.message}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Day Spray & Disease Radar */}
          <div className="agri-glass-card p-6 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-[#14331B] uppercase tracking-wider">
                {t.weatherAdvisoryPage.sprayRadarHeading}
              </h3>
              <p className="text-xs text-[#5A6F5E]">{t.weatherAdvisoryPage.sprayRadarSub}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {data.forecast.map((d, i) => {
                const isRainy = d.rainfall >= 2;
                return (
                  <SpotlightCard
                    key={d.date}
                    spotlightColor={isRainy ? 'rgba(56, 189, 248, 0.18)' : 'rgba(132, 204, 22, 0.15)'}
                    borderColor={isRainy ? 'rgba(56, 189, 248, 0.4)' : 'rgba(132, 204, 22, 0.35)'}
                    className={`rounded-2xl p-4 border text-center transition-all ${
                      isRainy ? 'bg-[#EFF6FF] border-[#38BDF8]/30' : 'bg-[#F7FAF5] border-[#E2EAE0]'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-[#647868] mb-1">{formatDay(d.date, i)}</div>
                    <div className="text-xl font-serif font-bold text-[#14331B]">{Math.round(d.max_temp)}°</div>
                    <div className="text-[11px] text-[#5A6F5E]">{Math.round(d.min_temp)}° {t.weatherAdvisoryPage.minTempLabel}</div>

                    <div className={`text-[10px] font-semibold mt-2 ${isRainy ? 'text-[#0369A1]' : 'text-[#647868]'}`}>
                      {d.rainfall} mm {t.weatherAdvisoryPage.rainLabel} • {Math.round(d.max_wind)} km/h
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#E2EAE0]">
                      <div className={`text-base font-serif font-bold ${scoreColor(d.spray_score)}`}>
                        {d.spray_score}
                        <span className="text-[10px] font-sans font-normal text-[#647868]">/100</span>
                      </div>
                      <div className="text-[10px] text-[#647868] uppercase tracking-wider">{t.weatherAdvisoryPage.sprayScore}</div>
                      <div className="h-1.5 bg-[#E2EAE0] rounded-full mt-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${scoreBar(d.spray_score)}`}
                          style={{ width: `${d.spray_score}%` }}
                        />
                      </div>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WeatherAdvisory;
