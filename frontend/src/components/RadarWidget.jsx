import { Compass, Navigation } from 'lucide-react';

/**
 * WindDirectionWidget (exported as RadarWidget for drop-in compatibility):
 * Displays actual live wind direction from Open-Meteo (degrees + cardinal direction).
 * Never renders fake radar blips or decorative sweep cones without real data.
 */
export default function RadarWidget({
  title = 'Wind Direction',
  subtitle = 'Open-Meteo Live',
  windDirectionDeg = null,
  windDirectionCardinal = null,
  windSpeed = null,
  compact = false,
  className = '',
}) {
  const hasDir = typeof windDirectionDeg === 'number' && !Number.isNaN(windDirectionDeg);

  return (
    <div className={`relative flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-[#E2EAE0] shadow-xs overflow-hidden ${className}`}>
      <div className="w-full flex items-center justify-between mb-3 z-10 gap-2">
        <div className="flex items-center gap-2">
          <Compass size={15} className="text-[#1B4332]" />
          <h4 className="text-xs font-bold text-[#14331B] tracking-wide">{title}</h4>
        </div>
        <span className="text-[11px] font-semibold text-[#1B4332] bg-[#EBF4E7] px-2.5 py-0.5 rounded-full border border-[#C6DFBF]">
          {subtitle}
        </span>
      </div>

      <div className={`relative ${compact ? 'w-36 h-36' : 'w-44 h-44'} flex items-center justify-center rounded-full bg-[#F4F8F2] border-2 border-[#C6DFBF]`}>
        <div className="absolute w-2/3 h-2/3 rounded-full border border-[#D5E3D1]" />
        <span className="absolute top-1.5 text-xs font-bold text-[#1B4332]">N</span>
        <span className="absolute bottom-1.5 text-xs font-bold text-[#1B4332]">S</span>
        <span className="absolute left-2 text-xs font-bold text-[#1B4332]">W</span>
        <span className="absolute right-2 text-xs font-bold text-[#1B4332]">E</span>

        {hasDir ? (
          <div
            className="flex flex-col items-center justify-center transition-transform duration-500"
            style={{ transform: `rotate(${windDirectionDeg}deg)` }}
            title={`Wind from ${windDirectionCardinal || ''} (${Math.round(windDirectionDeg)}°)`}
          >
            <Navigation size={28} className="text-[#1B4332] fill-[#1B4332]" />
          </div>
        ) : (
          <span className="text-[11px] text-[#5A6F5E] text-center px-3">Unavailable</span>
        )}
      </div>

      <div className="w-full flex items-center justify-between mt-3 text-xs text-[#14331B] z-10 border-t border-[#EEF2EC] pt-2.5">
        <span className="font-semibold">
          {hasDir
            ? `${windDirectionCardinal || ''} (${Math.round(windDirectionDeg)}°)`
            : 'Direction N/A'}
        </span>
        {windSpeed != null && (
          <span className="text-[#4A6150] font-medium">{Math.round(windSpeed)} km/h</span>
        )}
      </div>
    </div>
  );
}
