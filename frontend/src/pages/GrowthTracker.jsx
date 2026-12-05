import { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  CheckCircle2,
  Sprout,
  ArrowRight,
  Sparkles,
  Info,
  Droplets,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';
import AnimatedCounter from '../components/AnimatedCounter';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const TRACKABLE_CROPS = [
  { key: 'soybean', label: 'Soybean (सोयाबीन)', icon: '🫘' },
  { key: 'wheat', label: 'Wheat (गहू)', icon: '🌾' },
  { key: 'cotton', label: 'Cotton (कापूस)', icon: '☁️' },
  { key: 'rice', label: 'Rice / Paddy (भात)', icon: '🌾' },
  { key: 'sugarcane', label: 'Sugarcane (ऊस)', icon: '🎋' },
  { key: 'onion', label: 'Onion (कांदा)', icon: '🧅' },
  { key: 'tomato', label: 'Tomato (टोमॅटो)', icon: '🍅' },
  { key: 'grapes', label: 'Grapes (द्राक्षे)', icon: '🍇' },
];

export default function GrowthTracker() {
  const [selectedCrop, setSelectedCrop] = useState('wheat');
  // Default sowing date: 35 days ago to demonstrate mid-cycle progress immediately
  const getDefaultSowingDate = () => {
    const d = new Date();
    d.setDate(d.getDate() - 35);
    return d.toISOString().split('T')[0];
  };

  const [sowingDate, setSowingDate] = useState(getDefaultSowingDate());
  const [growthData, setGrowthData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ sowing_date: sowingDate });
    fetch(`${API_BASE}/growth-tracker/${selectedCrop}?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setGrowthData(data))
      .catch((err) => console.error('Failed to load growth stages:', err))
      .finally(() => setLoading(false));
  }, [selectedCrop, sowingDate]);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0C150A] via-[#162512] to-[#1F331A] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-white/10">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Clock size={13} />
              <ShinyText text="Crop Lifecycle Telemetry" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#FDFAF2]">
              Growth Stage Tracker &amp; Harvest Countdown
            </h2>
            <p className="text-xs sm:text-sm text-[#A3B39C] mt-1 max-w-xl">
              Track phenological growth milestones from seedling to maturity with stage-specific nutrition, irrigation, and harvest timing.
            </p>
          </div>

          {growthData?.has_sowing_date && (
            <div className="bg-black/40 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-xs text-right">
              <span className="text-[#8E9B85] uppercase text-[10px] font-semibold block">Target Harvest Date</span>
              <span className="font-serif text-base font-bold text-[#BEF264]">
                {new Date(growthData.harvest_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Crop & Sowing Date Input Card */}
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.15)"
        borderColor="rgba(132, 204, 22, 0.3)"
        className="p-5 border border-white/10 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8E9B85] block">
              Active Field Crop
            </span>
            <div className="flex flex-wrap gap-2">
              {TRACKABLE_CROPS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setSelectedCrop(c.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                    selectedCrop === c.key
                      ? 'bg-[#84CC16] text-[#070B06] font-bold shadow-[0_0_12px_rgba(132,204,22,0.4)]'
                      : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10'
                  }`}
                >
                  <span>{c.icon}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#8E9B85] flex items-center gap-1.5">
              <Calendar size={13} className="text-[#84CC16]" />
              <span>Sowing / Planting Date</span>
            </label>
            <input
              type="date"
              value={sowingDate}
              onChange={(e) => setSowingDate(e.target.value)}
              className="w-full bg-[#10190D] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-[#FDFAF2] outline-none focus:ring-2 focus:ring-[#84CC16]"
            />
          </div>
        </div>
      </SpotlightCard>

      {/* Progress & Countdown Counters */}
      {growthData?.has_sowing_date && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Days Since Sowing
                </span>
                <div className="text-3xl font-serif font-bold text-[#FDFAF2] mt-1 flex items-baseline gap-1.5">
                  <AnimatedCounter value={growthData.days_since_sowing} duration={1000} />
                  <span className="text-xs text-[#8E9B85] font-normal">of {growthData.total_days} total days</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#84CC16]/20 text-[#BEF264] flex items-center justify-center">
                <Sprout size={20} />
              </div>
            </div>
            {/* Progress bar */}
            <div className="mt-3 w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#84CC16] h-full rounded-full transition-all duration-700"
                style={{ width: `${growthData.overall_progress_pct}%` }}
              />
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Countdown to Harvest
                </span>
                <div className="text-3xl font-serif font-bold text-[#84CC16] mt-1 flex items-baseline gap-1.5">
                  <AnimatedCounter value={growthData.days_to_harvest} duration={1000} />
                  <span className="text-xs text-[#8E9B85] font-normal">days remaining</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Clock size={20} />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-[#8E9B85]">
              <span>Lifecycle: {growthData.overall_progress_pct}% Done</span>
              <span className="text-[#84CC16] font-semibold">Target: {growthData.harvest_date}</span>
            </div>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(132, 204, 22, 0.15)"
            className="p-5 border border-white/10"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8E9B85] uppercase tracking-wider font-semibold">
                  Current Growth Milestone
                </span>
                <div className="text-base font-serif font-bold text-[#BEF264] mt-1 flex items-center gap-2">
                  <span>{growthData.current_stage_icon || '🌱'}</span>
                  <span>{growthData.current_stage || growthData.status_label}</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[#84CC16]/20 text-[#BEF264] flex items-center justify-center">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="mt-3 text-[11px] text-[#A3B39C] truncate">
              {growthData.status_label}
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* Active Stage Advice Card */}
      {growthData?.current_advice && (
        <SpotlightCard
          spotlightColor="rgba(132, 204, 22, 0.2)"
          borderColor="rgba(132, 204, 22, 0.5)"
          className="p-5 bg-gradient-to-r from-[#142311] to-[#0B1309] border border-[#84CC16]/40 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#84CC16] uppercase tracking-wider">
            <Sparkles size={14} />
            <span>Immediate Agronomic Protocol for Current Stage</span>
          </div>
          <p className="text-xs sm:text-sm text-[#FDFAF2] leading-relaxed">
            {growthData.current_advice}
          </p>
        </SpotlightCard>
      )}

      {/* Stage Timeline Breakdown */}
      <div className="space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#FDFAF2] flex items-center gap-2">
          <Layers size={18} className="text-[#84CC16]" />
          <span>Phenological Growth Stages &amp; Timelines</span>
        </h3>

        {loading ? (
          <div className="agri-glass-card p-12 text-center text-xs text-[#8E9B85]">
            <div className="w-8 h-8 border-2 border-[#84CC16]/20 border-t-[#84CC16] rounded-full animate-spin mx-auto mb-3" />
            Computing developmental growth stages...
          </div>
        ) : (
          <div className="space-y-3">
            {growthData?.stages?.map((stage, i) => {
              const isCurrent = stage.is_current;
              const isCompleted = stage.is_completed;
              return (
                <SpotlightCard
                  key={stage.name}
                  spotlightColor="rgba(132, 204, 22, 0.15)"
                  borderColor={isCurrent ? 'rgba(132, 204, 22, 0.6)' : isCompleted ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255, 255, 255, 0.08)'}
                  className={`p-5 border space-y-3 transition-all ${
                    isCurrent
                      ? 'bg-[#142311]/90 shadow-[0_0_20px_rgba(132,204,22,0.15)] ring-1 ring-[#84CC16]/40'
                      : isCompleted
                      ? 'bg-[#0B1309]/80 border-white/10 opacity-90'
                      : 'bg-[#091008]/60 border-white/5 opacity-75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${
                        isCurrent
                          ? 'bg-[#84CC16] text-[#070B06] shadow-sm'
                          : isCompleted
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-white/5 text-white/40 border border-white/10'
                      }`}>
                        {isCompleted ? '✓' : i + 1}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base">{stage.icon}</span>
                          <h4 className="text-sm font-serif font-bold text-[#FDFAF2]">{stage.name}</h4>
                          {isCurrent && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#84CC16] text-[#070B06] uppercase tracking-wider animate-pulse">
                              Active Stage
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              Completed
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#8E9B85]">
                          Days {stage.start_day} to {stage.end_day} ({stage.duration_days} days total)
                        </span>
                      </div>
                    </div>

                    {isCurrent && stage.days_remaining_in_stage !== undefined && (
                      <div className="text-xs text-[#84CC16] font-semibold bg-black/40 px-3 py-1 rounded-xl border border-[#84CC16]/30 self-start sm:self-auto">
                        {stage.days_remaining_in_stage} days left in this stage ({stage.progress_pct}% done)
                      </div>
                    )}
                  </div>

                  {/* Stage Progress if current */}
                  {isCurrent && (
                    <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#65A30D] to-[#84CC16] h-full rounded-full transition-all duration-500"
                        style={{ width: `${stage.progress_pct}%` }}
                      />
                    </div>
                  )}

                  {/* Advice Box */}
                  <div className="bg-[#0B1309] p-3 rounded-xl border border-white/10 text-xs text-[#D1DAC9] leading-relaxed">
                    <span className="text-[#84CC16] font-semibold block text-[10px] uppercase mb-0.5">
                      Stage Action &amp; Nutrition Guidelines:
                    </span>
                    {stage.advice}
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
