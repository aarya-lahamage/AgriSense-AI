import React, { useState, useEffect } from 'react';
import SpotlightCard from './SpotlightCard';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function CropCalendar({ crop }) {
  const [calendar, setCalendar] = useState(null);

  useEffect(() => {
    if (!crop) return;
    let isMounted = true;
    fetch(`${API_BASE}/crop-calendar/${encodeURIComponent(crop)}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) setCalendar(data);
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, [crop]);

  if (!crop || !calendar) return null;

  return (
    <SpotlightCard
      spotlightColor="rgba(47, 133, 90, 0.10)"
      borderColor="rgba(47, 133, 90, 0.35)"
      className="mt-5 bg-white rounded-2xl p-5 border border-[#E2EAE0]"
    >
      <h4 className="text-xs font-semibold text-[#1B4332] uppercase tracking-wider mb-4">
        {crop} - Seasonal Growth Calendar
      </h4>
      <div className="flex flex-col sm:flex-row justify-between gap-4 relative">
        {/* Connection line for larger screens */}
        <div className="hidden sm:block absolute top-4 left-6 right-6 h-[2px] bg-[#E2EAE0] z-0"></div>
        
        {/* Step 1: Sowing */}
        <div className="relative z-10 flex flex-col items-start sm:items-center flex-1">
          <div className="w-8 h-8 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-xs font-bold shadow-xs mb-2">1</div>
          <div className="text-[10px] uppercase text-[#5A6F5E] font-semibold tracking-wider">Sowing Window</div>
          <div className="text-sm font-medium text-[#14331B] sm:text-center mt-0.5">{calendar.sowing}</div>
        </div>

        {/* Step 2: Fertilizer */}
        <div className="relative z-10 flex flex-col items-start sm:items-center flex-1">
          <div className="w-8 h-8 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-xs font-bold shadow-xs mb-2">2</div>
          <div className="text-[10px] uppercase text-[#5A6F5E] font-semibold tracking-wider">Nutrient Application</div>
          <div className="text-sm font-medium text-[#14331B] sm:text-center mt-0.5">{calendar.fertilizer}</div>
        </div>

        {/* Step 3: Harvest */}
        <div className="relative z-10 flex flex-col items-start sm:items-center flex-1">
          <div className="w-8 h-8 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-xs font-bold shadow-xs mb-2">3</div>
          <div className="text-[10px] uppercase text-[#5A6F5E] font-semibold tracking-wider">Harvest Window</div>
          <div className="text-sm font-medium text-[#14331B] sm:text-center mt-0.5">{calendar.harvest}</div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export default CropCalendar;
