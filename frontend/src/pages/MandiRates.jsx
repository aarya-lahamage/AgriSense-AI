import { useState, useEffect, useCallback } from 'react';
import {
  Store,
  Volume2,
  VolumeX,
  RefreshCw,
  Search,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Truck,
  ArrowRight,
  Sparkles,
  Trophy,
  Navigation
} from 'lucide-react';
import { speakText, stopSpeech, isSpeaking } from '../utils/speech';
import { useFarmLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from '../components/SpotlightCard';
import AnimatedCounter from '../components/AnimatedCounter';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const CROP_TABS = [
  { id: '', label: 'All Commodities' },
  { id: 'soybean', label: 'Soybean (सोयाबीन)' },
  { id: 'cotton', label: 'Cotton (कापूस)' },
  { id: 'onion', label: 'Onion (कांदा)' },
  { id: 'tur', label: 'Tur / Arhar (तूर)' },
  { id: 'gram', label: 'Gram / Chana (चना)' },
  { id: 'wheat', label: 'Wheat (गहू)' },
  { id: 'tomato', label: 'Tomato (टोमॅटो)' },
  { id: 'sugarcane', label: 'Sugarcane (ऊस)' },
  { id: 'maize', label: 'Maize (मका)' },
  { id: 'grapes', label: 'Grapes (द्राक्षे)' },
];

export default function MandiRates() {
  const { savedLocation } = useFarmLocation();
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const [data, setData] = useState([]);
  const [updatedAt, setUpdatedAt] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [searchDistrict, setSearchDistrict] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [speakingId, setSpeakingId] = useState(null);

  // Smart Mandi Arbitrage State
  const [arbitrageCrop, setArbitrageCrop] = useState('soybean');
  const [arbitrageQty, setArbitrageQty] = useState('50');
  const [arbitrageData, setArbitrageData] = useState(null);
  const [arbitrageLoading, setArbitrageLoading] = useState(false);

  const fetchArbitrage = useCallback(() => {
    const lat = Number(savedLocation?.lat);
    const lon = Number(savedLocation?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setArbitrageData(null);
      return;
    }
    setArbitrageLoading(true);
    const qty = parseFloat(arbitrageQty) || 50;

    fetch(`${API_BASE}/mandi-arbitrage?crop=${encodeURIComponent(arbitrageCrop)}&lat=${lat}&lon=${lon}&quantity=${qty}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setArbitrageData(data))
      .catch((err) => console.error('Arbitrage fetch failed', err))
      .finally(() => setArbitrageLoading(false));
  }, [arbitrageCrop, arbitrageQty, savedLocation]);

  useEffect(() => {
    fetchArbitrage();
  }, [fetchArbitrage]);

  const handleSpeakArbitrage = () => {
    if (!arbitrageData?.recommendation) return;
    if (speakingId === 'arbitrage' && isSpeaking()) {
      stopSpeech();
      setSpeakingId(null);
      return;
    }
    setSpeakingId('arbitrage');
    speakText(arbitrageData.recommendation, () => setSpeakingId(null));
  };

  const fetchRates = useCallback((crop = selectedCrop, district = searchDistrict) => {
    setLoading(true);
    setError('');
    let url = `${API_BASE}/mandi-prices`;
    const params = [];
    if (crop) params.push(`crop=${encodeURIComponent(crop)}`);
    if (district && district.trim()) params.push(`district=${encodeURIComponent(district.trim())}`);
    if (params.length) url += `?${params.join('&')}`;

    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load mandi rates from server.');
        return res.json();
      })
      .then((res) => {
        setData(res.data || []);
        setUpdatedAt(res.updated_at || '');
      })
      .catch(() => {
        setData([]);
        setError('Could not connect to the AgriSense server to load mandi rates. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [selectedCrop, searchDistrict]);

  useEffect(() => {
    fetchRates(selectedCrop, searchDistrict);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCrop]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRates(selectedCrop, searchDistrict);
  };

  const handleResetFilters = () => {
    setSelectedCrop('');
    setSearchDistrict('');
    fetchRates('', '');
  };

  const handleAudioAdvice = (item) => {
    if (speakingId === item.crop && isSpeaking()) {
      stopSpeech();
      setSpeakingId(null);
      return;
    }
    const mspText = item.msp ? `MSP benchmark is ₹${item.msp} per quintal.` : 'This crop trades on open market demand without MSP.';
    const text = `APMC market rate for ${item.crop_name}. Modal price is ₹${item.modal_price} per quintal. ${mspText} Recommendation: ${item.recommendation}`;
    setSpeakingId(item.crop);
    speakText(text, () => setSpeakingId(null));
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Store size={13} />
              <ShinyText text={isMr ? 'APMC बाजारभाव व सरकारी हमीभाव (MSP)' : 'APMC Market Rates & Government MSP'} speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.pages.mandiTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              {t.pages.mandiSub}
              {updatedAt && <span className="block mt-1 text-[11px] text-[#D8F3DC]/90">{isMr ? `अद्ययावत वेळ: ${updatedAt}` : `Reference Snapshot: ${updatedAt}`}</span>}
            </p>
          </div>

          <button
            onClick={() => fetchRates(selectedCrop, searchDistrict)}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 bg-[#EBF2E8] hover:bg-white/20 active:scale-95 text-xs text-[#14331B] font-semibold px-4 py-2.5 rounded-xl border border-[#CBD8C7] transition shadow-sm cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>{isMr ? 'दर अद्ययावत करा' : 'Update Rates'}</span>
          </button>
        </div>
      </div>

      {/* ── SMART MANDI ARBITRAGE & FREIGHT LOGISTICS CALCULATOR ── */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.18)"
        borderColor="rgba(132, 204, 22, 0.4)"
        className="p-6 border border-[#E2EAE0] space-y-4 shadow-xl"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2EAE0]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#84CC16]/20 border border-[#84CC16]/40 flex items-center justify-center text-[#1B4332] shadow-[0_0_15px_rgba(132,204,22,0.3)]">
              <Truck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#14331B]">
                  {isMr ? 'बाजार वाहतूक नफा अंदाज' : 'Regional Mandi Arbitrage & Freight Optimizer'}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#84CC16]/20 text-[#1B4332] border border-[#84CC16]/30">
                  {isMr ? 'नफा तुलना' : 'Profit Engine'}
                </span>
              </div>
              <p className="text-xs text-[#647868]">
                {isMr
                  ? 'महाराष्ट्रातील बाजार समित्यांमधील दर आणि वाहतूक खर्च वजा करून निव्वळ नफा पहा.'
                  : 'Compare transport freight costs vs price differences across major Maharashtra APMC hubs.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] bg-[#EBF4E7] px-3 py-1.5 rounded-xl border border-[#C6DFBF] self-start sm:self-auto">
            <Navigation size={13} className="text-[#15803D]" />
            <span>{isMr ? 'ठिकाण:' : 'Origin:'} {savedLocation?.name || (isMr ? 'ठिकाण निवडा' : 'Select Location')}</span>
          </div>
        </div>

        {/* Inputs row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#647868] uppercase tracking-wider block">
              {isMr ? 'विकायचे पीक' : 'Commodity to Sell'}
            </label>
            <select
              value={arbitrageCrop}
              onChange={(e) => setArbitrageCrop(e.target.value)}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#14331B] outline-none focus:ring-2 focus:ring-[#84CC16]"
            >
              {CROP_TABS.filter((t) => t.id).map((t) => (
                <option key={t.id} value={t.id} className="bg-[#F7FAF5]">
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-[#647868] uppercase tracking-wider block">
              Harvest Quantity (Quintals)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={arbitrageQty}
              onChange={(e) => setArbitrageQty(e.target.value)}
              placeholder="e.g. 50"
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#14331B] outline-none focus:ring-2 focus:ring-[#84CC16]"
            />
          </div>

          <button
            type="button"
            onClick={fetchArbitrage}
            disabled={arbitrageLoading}
            className="agri-btn-primary py-2.5 rounded-xl text-xs font-semibold cursor-pointer shadow-sm transition"
          >
            {arbitrageLoading ? 'Calculating Freight...' : 'Calculate Arbitrage'}
          </button>
        </div>

        {/* Arbitrage Result Banner */}
        {arbitrageData && (
          <div className="space-y-3 pt-2">
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              arbitrageData.is_worth_traveling
                ? 'bg-gradient-to-r from-[#142611] to-[#1C3518] border-[#84CC16]/50 shadow-[0_0_20px_rgba(132,204,22,0.18)]'
                : 'bg-[#F7FAF5] border-[#E2EAE0]'
            }`}>
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    arbitrageData.is_worth_traveling ? 'bg-[#1B4332] text-white' : 'bg-[#EBF2E8] text-[#2D4734]'
                  }`}>
                    {arbitrageData.is_worth_traveling ? 'Arbitrage Opportunity Found' : 'Sell Locally'}
                  </span>
                  {arbitrageData.is_worth_traveling && (
                    <span className="text-xs font-bold text-[#15803D]">
                      +₹{arbitrageData.net_profit_gain.toLocaleString('en-IN')} Extra Net Gain
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#14331B]/90 leading-relaxed font-normal">
                  {arbitrageData.recommendation}
                </p>
              </div>

              <button
                type="button"
                onClick={handleSpeakArbitrage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2E8] hover:bg-white/20 text-xs text-[#14331B]/90 border border-[#DDE6DA] transition cursor-pointer shrink-0 self-end sm:self-auto"
                title="Listen in speech"
              >
                {speakingId === 'arbitrage' ? <VolumeX size={14} className="text-rose-700" /> : <Volume2 size={14} className="text-[#15803D]" />}
                <span>{speakingId === 'arbitrage' ? 'Stop' : 'Listen'}</span>
              </button>
            </div>

            {/* Markets Breakdown Table */}
            {arbitrageData.market_options?.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#647868] block">
                  Market Payouts Ranked by Net Profit (After Road Freight)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                  {arbitrageData.market_options.map((m, idx) => {
                    const isTop = idx === 0;
                    return (
                      <div
                        key={m.market}
                        className={`p-3 rounded-xl border text-xs space-y-1.5 transition ${
                          isTop
                            ? 'bg-[#EBF4E7] border-[#1B4332] shadow-sm'
                            : 'bg-[#F7FAF5] border-[#E2EAE0]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#14331B] truncate max-w-[130px]">{m.market}</span>
                          {isTop && (
                            <span className="text-[9px] font-bold bg-[#1B4332] text-white px-1.5 py-0.2 rounded-full">
                              Best
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline justify-between text-[11px] text-[#647868]">
                          <span>{m.estimated_distance_km} km away</span>
                          <span className="text-[#14331B] font-semibold">₹{m.price_per_quintal}/q</span>
                        </div>
                        <div className="pt-1 border-t border-[#EEF2EC] flex items-center justify-between text-[11px]">
                          <span className="text-[#647868]">Freight: ₹{m.transport_freight_cost.toLocaleString('en-IN')}</span>
                          <span className={`font-serif font-bold ${isTop ? 'text-[#15803D]' : 'text-[#2D4734]'}`}>
                            Net: ₹{m.net_revenue.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </SpotlightCard>

      {/* Filters & District Search */}
      <div className="agri-glass-card p-5 sm:p-6 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#647868]" />
            <input
              type="text"
              placeholder={isMr ? 'जिल्हा किंवा बाजार समिती शोधा (उदा. लातूर, अकोला, नाशिक)...' : 'Filter by Maharashtra District or APMC (e.g. Latur, Akola, Nashik)...'}
              value={searchDistrict}
              onChange={(e) => setSearchDistrict(e.target.value)}
              className="w-full bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#14331B] placeholder-[#7A8B7E] focus:outline-none focus:ring-2 focus:ring-[#84CC16]"
            />
          </div>
          <button
            type="submit"
            className="agri-btn-primary px-5 py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer"
          >
            {isMr ? 'बाजारभाव शोधा' : 'Filter Mandis'}
          </button>
          {(selectedCrop || searchDistrict.trim()) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F3F7F1] text-[#14331B] border border-[#CBD5C8] hover:bg-[#EBF4E7] transition cursor-pointer"
            >
              {isMr ? 'फिल्टर काढा' : 'Reset Filters'}
            </button>
          )}
        </form>

        {/* Commodity Category Tabs */}
        <div>
          <div className="text-[11px] font-bold text-[#647868] uppercase tracking-wider mb-2">
            {isMr ? 'पीक निवडा' : 'Filter by Commodity'}
          </div>
          <div className="flex flex-wrap gap-2">
            {CROP_TABS.map((tab) => {
              const isSelected = selectedCrop === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCrop(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#1B4332] text-white font-bold shadow-[0_0_12px_rgba(132,204,22,0.35)]'
                      : 'bg-[#F4F7F2] text-[#5A6F5E] hover:text-[#14331B] border border-[#E2EAE0] hover:border-white/25'
                  }`}
                >
                  {tab.id === '' ? (isMr ? 'सर्व पिके' : 'All Commodities') : tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Commodity Cards Feed */}
      {loading ? (
        <div className="agri-glass-card p-10 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#5A6F5E]">Loading Maharashtra APMC market prices...</p>
        </div>
      ) : error ? (
        <div className="agri-glass-card p-6 bg-red-50 border border-red-200 text-center space-y-3">
          <p className="text-xs font-semibold text-red-800">{error}</p>
          <button
            type="button"
            onClick={() => fetchRates(selectedCrop, searchDistrict)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Try Again</span>
          </button>
        </div>
      ) : data.length === 0 ? (
        <div className="agri-glass-card p-8 text-center space-y-3">
          <p className="text-xs font-medium text-[#4A6150]">
            No APMC mandi records matched
            {selectedCrop ? ` crop "${selectedCrop}"` : ''}
            {searchDistrict.trim() ? ` in "${searchDistrict.trim()}"` : ''}.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((item) => {
            const hasMsp = item.msp && item.msp > 0;
            const diffFromMsp = hasMsp ? item.modal_price - item.msp : null;
            const isAboveMsp = diffFromMsp && diffFromMsp >= 0;

            return (
              <SpotlightCard
                key={item.crop}
                spotlightColor="rgba(132, 204, 22, 0.16)"
                borderColor="rgba(132, 204, 22, 0.4)"
                className="p-6 space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2EAE0]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-serif font-bold text-[#14331B]">
                        {item.crop_name}
                      </h3>
                      <span className="text-[10px] font-semibold bg-[#EBF2E8] text-[#1B4332] px-2 py-0.5 rounded-md border border-[#E2EAE0]">
                        {item.variety}
                      </span>
                    </div>
                    <div className="text-xs text-[#4A6150] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{isMr ? 'एकक:' : 'Unit:'} <strong className="text-[#14331B]">{item.unit}</strong></span>
                      <span>•</span>
                      <span>{isMr ? 'तारीख:' : 'Updated on:'} <strong className="text-[#14331B]">{item.market_date || (isMr ? 'संदर्भ' : 'Reference')}</strong></span>
                      <span>•</span>
                      <span>{isMr ? 'स्रोत:' : 'Source:'} <strong className="text-[#14331B]">{item.data_source || (isMr ? 'APMC संदर्भ दर' : 'Curated APMC Reference')}</strong></span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                        item.verified
                          ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                          : 'bg-[#FFFBEB] text-amber-800 border-[#FDE68A]'
                      }`}>
                        {item.verified
                          ? (isMr ? 'सत्यापित' : 'Verified')
                          : (isMr ? 'संदर्भ दर (थेट API नाही)' : 'Reference Benchmark (Not Live API)')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <button
                      onClick={() => handleAudioAdvice(item)}
                      className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                        speakingId === item.crop
                          ? 'bg-amber-500/20 text-amber-700 border-amber-400/50 animate-pulse'
                          : 'bg-[#F7FAF5] text-[#14331B] border-[#DDE6DA] hover:border-white/30'
                      }`}
                    >
                      {speakingId === item.crop ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      <span>{isMr ? 'ऑडिओ सल्ला' : 'Audio Advisory'}</span>
                    </button>

                    <div className="text-right">
                      <div className="text-2xl font-serif font-bold text-[#15803D]">
                        <AnimatedCounter value={item.modal_price} prefix="₹" duration={1000} />
                      </div>
                      <div className="flex items-center justify-end gap-1 text-[11px] font-semibold">
                        {item.change_7d >= 0 ? (
                          <span className="text-[#4ADE80] flex items-center">
                            <TrendingUp size={12} className="mr-0.5" /> +{item.change_7d}%
                          </span>
                        ) : (
                          <span className="text-[#F87171] flex items-center">
                            <TrendingDown size={12} className="mr-0.5" /> {item.change_7d}%
                          </span>
                        )}
                        <span className="text-[#647868] font-normal">7-day</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-[#F7FAF5] p-3 rounded-2xl border border-[#E2EAE0]">
                    <div className="text-[10px] font-semibold text-[#647868] uppercase">Modal Auction Price</div>
                    <div className="text-base font-serif font-bold text-[#14331B] mt-0.5">₹{item.modal_price}</div>
                  </div>
                  <div className="bg-[#F7FAF5] p-3 rounded-2xl border border-[#E2EAE0]">
                    <div className="text-[10px] font-semibold text-[#647868] uppercase">Price Range</div>
                    <div className="text-xs font-bold text-[#14331B] mt-1">₹{item.min_price} – ₹{item.max_price}</div>
                  </div>
                  <div className="bg-[#F7FAF5] p-3 rounded-2xl border border-[#E2EAE0]">
                    <div className="text-[10px] font-semibold text-[#647868] uppercase">MSP Floor Benchmark</div>
                    <div className="text-base font-serif font-bold text-[#15803D] mt-0.5">
                      {hasMsp ? `₹${item.msp}` : 'Market Driven'}
                    </div>
                  </div>
                  <div className="bg-[#F7FAF5] p-3 rounded-2xl border border-[#E2EAE0]">
                    <div className="text-[10px] font-semibold text-[#647868] uppercase">Market Position</div>
                    <div className="text-xs font-bold mt-1">
                      {hasMsp ? (
                        isAboveMsp ? (
                          <span className="text-[#4ADE80]">+{diffFromMsp} above MSP</span>
                        ) : (
                          <span className="text-[#F87171]">{diffFromMsp} below MSP</span>
                        )
                      ) : (
                        <span className="text-[#647868]">Open Auction</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Selling Recommendation Banner */}
                {item.recommendation && (
                  <div className="bg-[#84CC16]/10 border border-[#84CC16]/30 p-3.5 rounded-2xl flex items-start gap-2.5 text-xs text-[#1B4332]">
                    <CheckCircle2 size={16} className="text-[#15803D] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#14331B]">Market Recommendation: </strong>
                      <span>{item.recommendation}</span>
                    </div>
                  </div>
                )}

                {/* Top Mandis Breakdown */}
                {item.top_mandis?.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold text-[#647868] uppercase tracking-wider mb-2">
                      Top Performing APMC Mandi Hubs (Maharashtra)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      {item.top_mandis.map((m) => (
                        <div
                          key={m.market}
                          className="bg-[#F7FAF5] p-3 rounded-xl border border-[#E2EAE0] text-xs flex justify-between items-center hover:border-[#CBD8C7] transition"
                        >
                          <div>
                            <div className="font-bold text-[#14331B]">{m.market}</div>
                            <div className="text-[10px] text-[#647868]">{m.district} • {m.arrival_tonnes}t arrival</div>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-serif font-bold text-[#15803D]">₹{m.price}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
