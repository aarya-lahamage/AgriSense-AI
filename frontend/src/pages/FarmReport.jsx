import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFarmLocation } from '../context/LocationContext';
import {
  Sprout,
  FlaskConical,
  TrendingUp,
  ClipboardList,
  ArrowRight,
  Calendar,
  Sparkles,
  Printer,
  MapPin,
  CloudSun,
  ShieldCheck,
  CheckCircle2,
  FileCheck2
} from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const MODULE_META = {
  crop: {
    label: 'Crop Recommendation',
    sub: 'ML Agronomic Decision',
    icon: Sprout,
    link: '/crop-recommendation',
    color: 'text-[#84CC16]',
    bg: 'bg-[#84CC16]/20',
    border: 'border-[#84CC16]/30',
  },
  fertilizer: {
    label: 'Fertilizer Prescription',
    sub: 'Targeted NPK Formulation',
    icon: FlaskConical,
    link: '/fertilizer-treatment',
    color: 'text-[#F59E0B]',
    bg: 'bg-[#F59E0B]/20',
    border: 'border-[#F59E0B]/30',
  },
  yield: {
    label: 'Yield & Profit Projection',
    sub: 'Multi-Season Revenue Model',
    icon: TrendingUp,
    link: '/yield-profit',
    color: 'text-[#38BDF8]',
    bg: 'bg-[#38BDF8]/20',
    border: 'border-[#38BDF8]/30',
  },
};

function formatDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function FarmReport() {
  const { token, user } = useAuth();
  const { savedLocation } = useFarmLocation();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/farm-report`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load farm report');
        return r.json();
      })
      .then(setReport)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <ClipboardList size={13} />
              <ShinyText text="Consolidated Farm Diagnostic Dossier" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Official Farm Health Report
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              Comprehensive agronomic snapshot, soil profiles, and prescriptive records for {user?.name || 'Farmer'} ({savedLocation?.name || 'Maharashtra'}).
            </p>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="self-start sm:self-auto inline-flex items-center gap-2 bg-[#84CC16] hover:bg-[#65A30D] text-[#070B06] font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md cursor-pointer"
          >
            <Printer size={15} />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Farm Profile & Environmental Telemetry Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#84CC16]/20 text-[#BEF264] flex items-center justify-center">
            <MapPin size={18} />
          </div>
          <div>
            <div className="text-[10px] text-[#647868] uppercase font-bold tracking-wider">Farm Location</div>
            <div className="text-sm font-bold text-white mt-0.5 truncate max-w-[180px]">
              {savedLocation?.name || 'Location not set'}
            </div>
            <div className="text-[10px] text-[#84CC16]">{savedLocation?.district ? `${savedLocation.district} District` : 'Agro-Climatic Zone'}</div>
          </div>
        </div>

        <div className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
            <CloudSun size={18} />
          </div>
          <div>
            <div className="text-[10px] text-[#647868] uppercase font-bold tracking-wider">Live Microclimate</div>
            <div className="text-sm font-bold text-white mt-0.5">
              {savedLocation?.weather ? `${savedLocation.weather.temperature}°C • ${savedLocation.weather.humidity}% RH` : '28.0°C • 60% RH'}
            </div>
            <div className="text-[10px] text-[#647868]">Annual Rain: ~{savedLocation?.weather?.rainfall || 750} mm</div>
          </div>
        </div>

        <div className="bg-[#F7FAF5] border border-[#E2EAE0] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
            <FileCheck2 size={18} />
          </div>
          <div>
            <div className="text-[10px] text-[#647868] uppercase font-bold tracking-wider">Account &amp; Status</div>
            <div className="text-sm font-bold text-white mt-0.5">{user?.name || 'Registered Farmer'}</div>
            <div className="text-[10px] text-emerald-400 font-semibold">Active &amp; Grounded Session</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="agri-glass-card p-10 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#5A6F5E]">Compiling multi-module diagnostic reports...</p>
        </div>
      ) : error ? (
        <div className="agri-glass-card p-6 border border-red-500/40 text-red-300 text-xs">
          {error}
        </div>
      ) : (
        <div className="space-y-4">
          {['crop', 'fertilizer', 'yield'].map((moduleKey) => {
            const meta = MODULE_META[moduleKey];
            const item = report?.[moduleKey];
            const Icon = meta.icon;

            return (
              <SpotlightCard
                key={moduleKey}
                spotlightColor="rgba(132, 204, 22, 0.16)"
                borderColor="rgba(132, 204, 22, 0.4)"
                className="p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-2xl ${meta.bg} ${meta.color} flex items-center justify-center border ${meta.border} shadow-xs`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-serif font-bold text-[#14331B]">{meta.label}</h3>
                      <div className="text-[10px] text-[#647868] uppercase tracking-wider">{meta.sub}</div>
                    </div>
                  </div>

                  {item && (
                    <span className="text-[11px] text-[#5A6F5E] flex items-center gap-1 font-medium bg-black/40 px-2.5 py-1 rounded-full border border-[#E2EAE0]">
                      <Calendar size={12} />
                      {formatDate(item.created_at)}
                    </span>
                  )}
                </div>

                {item ? (
                  <div className="bg-[#F7FAF5] p-4 rounded-2xl border border-[#E2EAE0] space-y-2">
                    <div className="text-xs font-semibold text-[#BEF264] flex items-center gap-1.5">
                      <Sparkles size={13} className="text-[#84CC16]" />
                      <span>Latest Recorded Recommendation:</span>
                    </div>
                    <p className="text-xs text-[#3D5242] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#F7FAF5] p-4 rounded-2xl border border-[#E2EAE0] text-xs text-[#647868] flex items-center justify-between">
                    <span>No prediction run yet for this module.</span>
                    <Link
                      to={meta.link}
                      className="text-xs font-bold text-[#BEF264] hover:underline flex items-center gap-1"
                    >
                      <span>Run Now</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                )}
              </SpotlightCard>
            );
          })}

          {/* Actionable Seasonal Checklist for Farmer */}
          <div className="bg-[#121E10] border border-[#84CC16]/30 rounded-3xl p-6 space-y-3">
            <h4 className="font-serif text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck size={18} className="text-[#84CC16]" />
              <span>Recommended Farm Management Checklist</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#3D5242]">
              <div className="flex items-start gap-2 bg-[#F7FAF5]/60 p-3 rounded-xl border border-[#EEF2EC]">
                <CheckCircle2 size={15} className="text-[#84CC16] shrink-0 mt-0.5" />
                <span>Conduct Soil Health Card test every 2 years before Kharif sowing.</span>
              </div>
              <div className="flex items-start gap-2 bg-[#F7FAF5]/60 p-3 rounded-xl border border-[#EEF2EC]">
                <CheckCircle2 size={15} className="text-[#84CC16] shrink-0 mt-0.5" />
                <span>Adopt seed treatment with Trichoderma (5g/kg) to eliminate seed-borne root rots.</span>
              </div>
              <div className="flex items-start gap-2 bg-[#F7FAF5]/60 p-3 rounded-xl border border-[#EEF2EC]">
                <CheckCircle2 size={15} className="text-[#84CC16] shrink-0 mt-0.5" />
                <span>Check AgriSense Weather Spray Radar before applying any foliar chemical.</span>
              </div>
              <div className="flex items-start gap-2 bg-[#F7FAF5]/60 p-3 rounded-xl border border-[#EEF2EC]">
                <CheckCircle2 size={15} className="text-[#84CC16] shrink-0 mt-0.5" />
                <span>Register on eNAM to sell directly to verified national commodity buyers.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
