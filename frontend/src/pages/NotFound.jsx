import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Sprout } from 'lucide-react';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';

export default function NotFound() {
  return (
    <div className="w-full max-w-xl mx-auto py-16 text-center agri-animate-fade-in">
      <SpotlightCard
        spotlightColor="rgba(132, 204, 22, 0.2)"
        borderColor="rgba(132, 204, 22, 0.4)"
        className="p-8 sm:p-12 space-y-6 border border-white/10"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#84CC16]/20 border border-[#84CC16]/40 flex items-center justify-center text-[#BEF264] mx-auto shadow-[0_0_25px_rgba(132,204,22,0.35)]">
          <Sprout size={32} />
        </div>

        <div>
          <span className="text-4xl font-serif font-bold text-[#84CC16]">404</span>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#FDFAF2] mt-2">
            Field Not Found
          </h2>
          <p className="text-xs sm:text-sm text-[#A3B39C] mt-2 max-w-md mx-auto">
            The page or agricultural module you are looking for has been relocated or does not exist in AgriSense AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 agri-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold"
          >
            <Home size={15} />
            <span>Back to Dashboard</span>
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white/90 border border-white/15 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
          >
            <ArrowLeft size={15} />
            <span>Go Back</span>
          </button>
        </div>
      </SpotlightCard>
    </div>
  );
}
