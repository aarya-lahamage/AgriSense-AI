import { MapPin, Navigation } from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from './SpotlightCard';

export default function LocationBar() {
  const { t } = useLanguage();
  const {
    savedLocation,
    fetchGps,
    loadingLocation,
    resolving,
    error,
    openLocationModal,
  } = useFarmLocation();

  if (!savedLocation) {
    return (
      <SpotlightCard
        spotlightColor="rgba(47, 133, 90, 0.10)"
        borderColor="rgba(47, 133, 90, 0.35)"
        className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#C6DFBF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between shadow-sm"
        aria-label="Set farm location"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF4E7] border border-[#C6DFBF] flex items-center justify-center shrink-0 text-[#1B4332]">
            <MapPin size={20} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#14331B] flex items-center gap-2 flex-wrap">
              <span>{t.location.setBannerTitle}</span>
              <span className="text-[10px] font-semibold bg-[#E6F4EA] text-[#1E422B] border border-[#B7DFC3] px-2 py-0.5 rounded-full">
                {t.location.setBannerBadge}
              </span>
            </div>
            <p className="text-xs text-[#4F6354] mt-0.5">
              {t.location.setBannerDesc}
            </p>
            {error && <p role="alert" className="mt-1 text-xs text-amber-700 font-medium">{error}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fetchGps()}
            disabled={loadingLocation || resolving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl agri-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Navigation size={14} className={loadingLocation ? 'animate-spin' : ''} />
            <span>{loadingLocation ? t.common.detectingGps : t.common.useGps}</span>
          </button>
          <button
            type="button"
            onClick={openLocationModal}
            disabled={loadingLocation || resolving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD8C7] bg-[#F7FAF5] px-4 py-2 text-xs font-semibold text-[#14331B] transition hover:bg-[#EBF4E7] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <MapPin size={14} className="text-[#1B4332]" />
            <span>{t.common.searchCity}</span>
          </button>
        </div>
      </SpotlightCard>
    );
  }

  return (
    <SpotlightCard
      spotlightColor="rgba(47, 133, 90, 0.08)"
      borderColor="rgba(47, 133, 90, 0.3)"
      className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#E2EAE0] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between shadow-2xs"
      aria-label="Shared farm location"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-[#EBF4E7] border border-[#C6DFBF] flex items-center justify-center shrink-0 text-[#1B4332] mt-0.5">
          <MapPin size={16} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#5A6F5E] flex-wrap">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]"></span>
            </span>
            <span>{t.location.currentTitle}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#E6F4EA] text-[9px] text-[#1E422B] font-bold">
              {savedLocation.source === 'gps' ? t.location.gpsLabel : t.location.manualLabel}
              {savedLocation.source === 'gps' && savedLocation.accuracy
                ? ` ±${savedLocation.accuracy >= 1000 ? `${Math.round(savedLocation.accuracy / 1000)}km` : `${Math.round(savedLocation.accuracy)}m`}`
                : ''}
            </span>
            {savedLocation.lat && savedLocation.lon && (
              <span className="font-mono text-[#4F6354] hidden md:inline">
                ({Number(savedLocation.lat).toFixed(4)}°N, {Number(savedLocation.lon).toFixed(4)}°E)
              </span>
            )}
          </div>
          <div className="mt-0.5 break-words text-sm font-bold text-[#14331B]">
            {savedLocation.name || 'Selected location'}
            {savedLocation.district && savedLocation.district !== savedLocation.name && (
              <span className="text-xs font-normal text-[#5A6F5E] ml-1.5">({savedLocation.district})</span>
            )}
          </div>
          {error && <p role="alert" className="mt-1 text-xs text-amber-700 font-medium">{error}</p>}
          {resolving && <p className="mt-1 text-xs text-[#1B4332] font-medium">Updating telemetry for this location…</p>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fetchGps()}
          disabled={loadingLocation || resolving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl agri-btn-primary px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
        >
          <Navigation size={13} className={loadingLocation ? 'animate-spin' : ''} />
          <span>{loadingLocation ? t.common.detectingGps : t.common.useGps}</span>
        </button>
        <button
          type="button"
          onClick={openLocationModal}
          disabled={loadingLocation || resolving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD8C7] bg-[#F7FAF5] px-3.5 py-2 text-xs font-semibold text-[#14331B] transition hover:bg-[#EBF4E7] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
        >
          <MapPin size={13} className="text-[#1B4332]" />
          <span>{t.common.change}</span>
        </button>
      </div>
    </SpotlightCard>
  );
}
