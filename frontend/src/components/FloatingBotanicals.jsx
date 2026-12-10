/**
 * FloatingBotanicals — Subtle, low-opacity botanical SVG accents for hero banners.
 * Pure CSS animation; automatically disabled under prefers-reduced-motion.
 */
export default function FloatingBotanicals() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-[#4ADE80]/10 blur-2xl" />
      <div className="absolute -bottom-12 left-1/3 w-48 h-48 rounded-full bg-[#84CC16]/10 blur-2xl" />
      <svg
        viewBox="0 0 120 120"
        className="hidden sm:block absolute right-8 top-6 w-24 h-24 text-[#84CC16]/15 agri-float-botanical"
        fill="currentColor"
      >
        <path d="M98 18C62 18 28 42 22 82c26-6 48-22 62-44-10 24-30 42-56 50 28 12 64-4 76-40 4-11 4-21-6-30z" />
      </svg>
    </div>
  );
}
