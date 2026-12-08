import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Sprout } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-xl mx-auto py-16 text-center agri-animate-fade-in">
      <div className="agri-glass-card p-8 sm:p-12 space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-[#E6F4EA] border border-[#B7DFC3] flex items-center justify-center text-[#1E422B] mx-auto">
          <Sprout size={32} />
        </div>

        <div>
          <span className="text-4xl font-serif font-bold text-[#2F855A]">404</span>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#163020] mt-2">
            {t.common.notFoundTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#4A5D50] mt-2 max-w-md mx-auto">
            {t.common.notFoundDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 agri-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold"
          >
            <Home size={15} />
            <span>{t.common.backToDashboard}</span>
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 bg-[#F4F6F0] hover:bg-[#E2E8DF] text-[#163020] border border-[#CBD5C8] px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>{t.common.back}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
