import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, X, Check, Search, AlertCircle } from 'lucide-react';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from './SpotlightCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function LocationModal() {
  const {
    savedLocation, selectLocation, fetchGps, loadingLocation, resolving, error,
    isModalOpen, closeLocationModal,
  } = useFarmLocation();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [localError, setLocalError] = useState('');
  const debounceRef = useRef(null);
  const requestRef = useRef(0);

  const displayedSuggestions = isModalOpen && query.trim().length >= 2 ? suggestions : [];

  useEffect(() => {
    const value = query.trim();
    if (!isModalOpen || value.length < 2) {
      return;
    }
    const requestId = ++requestRef.current;
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      setLocalError('');
      try {
        const response = await fetch(`${API_BASE}/city-search?query=${encodeURIComponent(value)}`);
        const data = await response.json().catch(() => ({}));
        if (requestId === requestRef.current) {
          setSuggestions(response.ok && Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        if (requestId === requestRef.current) {
          setSuggestions([]);
          setLocalError('Could not fetch location suggestions. Check that the backend is running.');
        }
      } finally {
        if (requestId === requestRef.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query, isModalOpen]);

  if (!isModalOpen) return null;

  const handleClose = () => {
    setQuery('');
    setSuggestions([]);
    setLocalError('');
    clearTimeout(debounceRef.current);
    closeLocationModal();
  };

  const handleSelect = async (place) => {
    setLocalError('');
    const ok = await selectLocation({ ...place, lon: place.lon ?? place.lng, source: 'search' });
    if (ok) handleClose();
  };

  const handleUseGPS = async () => {
    setLocalError('');
    const ok = await fetchGps();
    if (ok) handleClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4" role="dialog" aria-modal="true" aria-labelledby="farm-location-title">
      <SpotlightCard
        spotlightColor="rgba(47, 133, 90, 0.10)"
        borderColor="rgba(47, 133, 90, 0.35)"
        className="p-6 w-full max-w-md shadow-2xl border border-[#DCE6D8] bg-white space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EEF2EC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF4E7] border border-[#C6DFBF] flex items-center justify-center text-[#1B4332]"><MapPin size={16} /></div>
            <div>
              <h3 id="farm-location-title" className="font-serif text-lg font-bold text-[#14331B]">{t.location.setBannerTitle}</h3>
              <p className="text-xs text-[#5A6F5E]">{t.location.setBannerBadge}</p>
            </div>
          </div>
          <button type="button" onClick={handleClose} aria-label="Close location dialog" className="p-1.5 rounded-lg text-[#5A6F5E] hover:text-[#14331B] hover:bg-[#F3F7F1] transition cursor-pointer"><X size={18} /></button>
        </div>

        {savedLocation && (
          <div className="bg-[#EBF4E7] border border-[#C6DFBF] rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-[#15803D] uppercase font-bold tracking-wider block">{t.location.currentTitle}</span>
              <span className="text-sm font-bold text-[#14331B]">{savedLocation.name}{savedLocation.district ? ` (${savedLocation.district})` : ''}</span>
            </div>
            <span className="w-6 h-6 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-bold"><Check size={13} /></span>
          </div>
        )}

        <div className="space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#647868]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.common.searchCity}
              autoFocus
              className="w-full bg-[#F7FAF5] border border-[#D2E2CC] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#14331B] placeholder-[#6D8071] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            />
          </div>

          <button
            type="button"
            onClick={handleUseGPS}
            disabled={loadingLocation || resolving}
            className="w-full flex items-center justify-center gap-2 agri-btn-primary rounded-xl py-2.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Navigation size={14} />
            {loadingLocation ? t.common.detectingGps : resolving ? t.common.loading : t.common.useGps}
          </button>

          {(localError || error) && (
            <div role="alert" className="flex items-start gap-1.5 text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{localError || error}</span>
            </div>
          )}
          {searching && <p className="text-xs text-[#5A6F5E]">Searching locations…</p>}
          {displayedSuggestions.length > 0 && (
            <div className="max-h-48 overflow-y-auto divide-y divide-[#EEF2EC] border border-[#DDE6DA] rounded-xl bg-white shadow-lg">
              {displayedSuggestions.map((place, i) => (
                <button
                  key={`${place.name}-${place.lat}-${i}`}
                  type="button"
                  disabled={resolving}
                  onClick={() => handleSelect(place)}
                  className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#F3F7F1] transition flex items-center justify-between group disabled:opacity-50 cursor-pointer"
                >
                  <span className="font-medium text-[#14331B]">{place.name} <span className="text-[#5A6F5E] font-normal">({place.district})</span></span>
                  <span className="text-xs font-semibold text-[#1B4332]">Select →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </SpotlightCard>
    </div>
  );
}
