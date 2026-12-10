/**
 * ProgressRing — Animated SVG circular progress indicator
 * Uses pure SVG stroke-dashoffset with GPU-friendly CSS transition.
 */
export default function ProgressRing({
  value = 0,
  max = 100,
  size = 64,
  strokeWidth = 6,
  color = '#1B4332',
  trackColor = '#E2EAE0',
  label,
  sublabel,
}) {
  const clamped = Math.max(0, Math.min(value, max));
  const pct = max > 0 ? (clamped / max) * 100 : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        {label !== undefined && (
          <span className="absolute text-xs font-bold text-[#14331B]">{label}</span>
        )}
      </div>
      {sublabel && <span className="text-[10px] font-medium text-[#5A6F5E] text-center">{sublabel}</span>}
    </div>
  );
}
