import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import {
  Home,
  Sprout,
  ScanLine,
  CloudSun,
  FlaskConical,
  TrendingUp,
  MessageCircle,
  User,
  ClipboardList,
  Landmark,
  IndianRupee,
  Calculator,
  Store,
  Droplets,
  Layers,
  Menu,
  X,
  Bell,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ShieldAlert,
  Scale,
  Clock,
  FileText,
  ShieldCheck,
  Warehouse,
  Leaf
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider, useFarmLocation } from './context/LocationContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import LocationModal from './components/LocationModal';
import LocationBar from './components/LocationBar';
import ShinyText from './components/ShinyText';

import Dashboard from './pages/Dashboard';
import CropRecommendation from './pages/CropRecommendation';
import DiseaseDetection from './pages/DiseaseDetection';
import WeatherAdvisory from './pages/WeatherAdvisory';
import FertilizerTreatment from './pages/FertilizerTreatment';
import YieldProfit from './pages/YieldProfit';
import AIAssistant from './pages/AIAssistant';
import Profile from './pages/Profile';
import Login from './pages/Login';
import FarmReport from './pages/FarmReport';
import GovernmentSchemes from './pages/GovernmentSchemes';
import Expenses from './pages/Expenses';
import SoilCardOCR from './pages/SoilCardOCR';
import FarmBudgetPlanner from './pages/FarmBudgetPlanner';
import MandiRates from './pages/MandiRates';
import IrrigationPlanner from './pages/IrrigationPlanner';
import CropRotation from './pages/CropRotation';
import PestRadar from './pages/PestRadar';
import CropCompare from './pages/CropCompare';
import GrowthTracker from './pages/GrowthTracker';
import AdminMandi from './pages/AdminMandi';
import AdminLogin from './pages/AdminLogin';
import NotFound from './pages/NotFound';
import StorageAdvisor from './pages/StorageAdvisor';
import CarbonCredits from './pages/CarbonCredits';

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center gap-3 text-xs text-[#4A5D50]">
        <div className="w-8 h-8 border-2 border-[#E2E8DF] border-t-[#2F855A] rounded-full animate-spin" />
        <span>Verifying admin session...</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

const navSections = [
  { icon: Home, label: 'Home', path: '/', routes: ['/'] },
  { icon: MessageCircle, label: 'AI Assistant', path: '/ai-assistant', routes: ['/ai-assistant'] },
  {
    icon: Sprout,
    label: 'Crop & Field',
    path: '/crop-recommendation',
    routes: ['/crop-recommendation', '/crop-compare', '/growth-tracker', '/crop-rotation'],
    tabs: [
      { icon: Sprout, label: 'Crop Advisor', path: '/crop-recommendation' },
      { icon: Scale, label: 'Crop Compare', path: '/crop-compare' },
      { icon: Clock, label: 'Growth Tracker', path: '/growth-tracker' },
      { icon: Layers, label: 'Crop Rotation', path: '/crop-rotation' },
    ],
  },
  {
    icon: ShieldAlert,
    label: 'Crop Protection',
    path: '/disease-detection',
    routes: ['/disease-detection', '/pest-radar'],
    tabs: [
      { icon: ScanLine, label: 'Disease Scan', path: '/disease-detection' },
      { icon: ShieldAlert, label: 'Pest Radar', path: '/pest-radar' },
    ],
  },
  {
    icon: CloudSun,
    label: 'Weather & Water',
    path: '/weather-advisory',
    routes: ['/weather-advisory', '/irrigation-planner'],
    tabs: [
      { icon: CloudSun, label: 'Weather', path: '/weather-advisory' },
      { icon: Droplets, label: 'Irrigation', path: '/irrigation-planner' },
    ],
  },
  {
    icon: FlaskConical,
    label: 'Soil & Nutrition',
    path: '/fertilizer-treatment',
    routes: ['/fertilizer-treatment', '/soil-card-ocr', '/carbon-credits'],
    tabs: [
      { icon: FlaskConical, label: 'Fertilizer', path: '/fertilizer-treatment' },
      { icon: FileText, label: 'Soil Health Card', path: '/soil-card-ocr' },
      { icon: Leaf, label: 'Carbon Credits', path: '/carbon-credits' },
    ],
  },
  {
    icon: Store,
    label: 'Market & Finance',
    path: '/mandi-rates',
    routes: ['/mandi-rates', '/storage-advisor', '/yield-profit', '/expenses', '/farm-budget', '/farm-report'],
    tabs: [
      { icon: Store, label: 'Mandi Rates', path: '/mandi-rates' },
      { icon: Warehouse, label: 'Storage Advisor', path: '/storage-advisor' },
      { icon: TrendingUp, label: 'Yield & Profit', path: '/yield-profit' },
      { icon: IndianRupee, label: 'Expenses', path: '/expenses' },
      { icon: Calculator, label: 'Farm Budget', path: '/farm-budget' },
      { icon: ClipboardList, label: 'Farm Report', path: '/farm-report' },
    ],
  },
  { icon: Landmark, label: 'Gov. Schemes', path: '/government-schemes', routes: ['/government-schemes'] },
  { icon: User, label: 'Profile', path: '/profile', routes: ['/profile'] },
];

function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  const location = useLocation();
  const { user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-40 sm:hidden transition-opacity duration-200"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        id="main-sidebar"
        aria-label="AgriSense Navigation"
        className={`fixed z-50 top-0 left-0 h-screen bg-white border-r border-[#E4EBE1] flex flex-col shrink-0 transform transition-all duration-200 ease-out ${
          collapsed ? 'sm:w-[74px]' : 'sm:w-[236px]'
        } w-[240px] ${open ? 'translate-x-0' : '-translate-x-full'} sm:translate-x-0`}
      >
        {/* Brand Header */}
        <div className={`flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'} py-4 border-b border-[#EEF2EC]`}>
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5 group min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1B4332] flex items-center justify-center text-[#D8F3DC] shrink-0 group-hover:scale-105 transition-transform">
              <Sprout size={19} strokeWidth={2.1} />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-serif text-[#14331B] font-bold text-[16px] leading-tight flex items-center gap-1.5 tracking-tight">
                  <span>AgriSense</span>
                  <span className="text-[10px] font-sans px-1.5 py-0.5 rounded-md bg-[#EBF4E7] text-[#1B4332] font-bold">
                    AI
                  </span>
                </div>
                <div className="text-[10px] text-[#647868] tracking-wide font-medium truncate">
                  {t.brandTagline}
                </div>
              </div>
            )}
          </Link>

          <button
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="sm:hidden p-1.5 rounded-lg text-[#647868] hover:text-[#14331B] hover:bg-[#F4F7F2] transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Clean 9-Item Navigation */}
        <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
          {navSections.map((item) => {
            const isActive = item.routes.includes(location.pathname);
            const Icon = item.icon;
            const labelText = t.nav?.[item.label] || item.label;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                title={collapsed ? labelText : undefined}
                className={`group relative flex items-center ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
                } rounded-xl text-[13px] transition-all duration-150 select-none ${
                  isActive
                    ? 'bg-[#EBF4E7] text-[#14331B] font-semibold'
                    : 'text-[#4F6354] font-medium hover:text-[#14331B] hover:bg-[#F5F8F3]'
                }`}
              >
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-[#1B4332] rounded-r-full" />
                )}
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.2 : 1.75}
                  className={isActive ? 'text-[#1B4332] shrink-0' : 'text-[#6D8071] group-hover:text-[#1B4332] shrink-0'}
                />
                {!collapsed && <span className="truncate">{labelText}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Collapse Toggle */}
        <div className="hidden sm:flex px-2.5 py-2 border-t border-[#EEF2EC]">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? (t.nav?.expandSidebar || 'Expand sidebar') : (t.nav?.collapseSidebar || 'Collapse sidebar')}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center' : 'justify-between px-3'
            } py-2 rounded-xl text-xs font-medium text-[#5A6F5E] hover:text-[#14331B] hover:bg-[#F5F8F3] transition cursor-pointer`}
          >
            {!collapsed && <span>{t.nav?.collapseSidebar || 'Collapse'}</span>}
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Profile Footer */}
        <Link
          to="/profile"
          onClick={onClose}
          aria-label="View user profile"
          className={`flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3.5'} py-3 border-t border-[#EEF2EC] bg-[#FAFBF9] hover:bg-[#F2F6F0] transition`}
        >
          <div className="w-8 h-8 rounded-full bg-[#1B4332] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-xs text-[#14331B] font-semibold truncate">{user?.name || t.farmer}</div>
              <div className="text-[10px] text-[#647868] truncate">{user?.region || 'Maharashtra'}</div>
            </div>
          )}
        </Link>
      </aside>
    </>
  );
}

function SectionSubNav() {
  const location = useLocation();
  const { t } = useLanguage();
  const activeSection = navSections.find(
    (s) => s.tabs && s.routes.includes(location.pathname)
  );
  if (!activeSection) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-1.5 bg-white border border-[#E4EBE1] rounded-2xl p-1.5 shadow-2xs">
      {activeSection.tabs.map((tab) => {
        const isTabActive = location.pathname === tab.path;
        const TabIcon = tab.icon;
        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              isTabActive
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4F6354] hover:text-[#14331B] hover:bg-[#F3F7F1]'
            }`}
          >
            <TabIcon size={14} strokeWidth={isTabActive ? 2.2 : 1.8} />
            <span>{t.nav?.[tab.label] || tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function TopHeaderNav() {
  const { user } = useAuth();
  const { savedLocation, openLocationModal } = useFarmLocation();
  const { lang, setLang, t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const getDynamicSeason = () => {
    const month = new Date().getMonth(); // 0-indexed
    const year = new Date().getFullYear();
    if (month >= 5 && month <= 9) {
      return `${t.seasonKharif} ${year}`;
    } else if (month >= 10 || month <= 2) {
      return `${t.seasonRabi} ${year}`;
    } else {
      return `${t.seasonZaid} ${year}`;
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchTerm.toLowerCase().trim();
    if (!query) return;

    if (query.includes('pest') || query.includes('radar') || query.includes('insect') || query.includes('bug')) {
      navigate('/pest-radar');
    } else if (query.includes('compare') || query.includes('vs') || query.includes('matrix')) {
      navigate('/crop-compare');
    } else if (query.includes('growth') || query.includes('stage') || query.includes('track') || query.includes('timeline')) {
      navigate('/growth-tracker');
    } else if (query.includes('crop') || query.includes('recom') || query.includes('plant')) {
      navigate('/crop-recommendation');
    } else if (query.includes('disease') || query.includes('leaf') || query.includes('scan')) {
      navigate('/disease-detection');
    } else if (query.includes('weather') || query.includes('rain') || query.includes('spray')) {
      navigate('/weather-advisory');
    } else if (query.includes('irrigation') || query.includes('water') || query.includes('drip') || query.includes('pump')) {
      navigate('/irrigation-planner');
    } else if (query.includes('rotation') || query.includes('intercrop') || query.includes('ler')) {
      navigate('/crop-rotation');
    } else if (query.includes('fertilizer') || query.includes('npk')) {
      navigate('/fertilizer-treatment');
    } else if (query.includes('yield') || query.includes('profit') || query.includes('harvest')) {
      navigate('/yield-profit');
    } else if (query.includes('mandi') || query.includes('price') || query.includes('rate')) {
      navigate('/mandi-rates');
    } else if (query.includes('storage') || query.includes('godown') || query.includes('spoil') || query.includes('hold')) {
      navigate('/storage-advisor');
    } else if (query.includes('carbon') || query.includes('credit') || query.includes('sustain') || query.includes('soc')) {
      navigate('/carbon-credits');
    } else if (query.includes('soil') || query.includes('card') || query.includes('ocr')) {
      navigate('/soil-card-ocr');
    } else if (query.includes('budget') || query.includes('cost')) {
      navigate('/farm-budget');
    } else if (query.includes('scheme') || query.includes('subsid') || query.includes('pm')) {
      navigate('/government-schemes');
    } else if (query.includes('ai') || query.includes('assist') || query.includes('chat') || query.includes('ask')) {
      navigate('/ai-assistant');
    } else if (query.includes('expense')) {
      navigate('/expenses');
    } else if (query.includes('report')) {
      navigate('/farm-report');
    } else if (query.includes('profile')) {
      navigate('/profile');
    } else {
      navigate('/');
    }
    setSearchTerm('');
  };

  return (
    <header className="hidden sm:flex items-center justify-between gap-3 px-6 py-3 bg-white/95 backdrop-blur-md border-b border-[#E2E8DF] sticky top-0 z-30">
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Dynamic Season Pill */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4EA] border border-[#B7DFC3] text-xs text-[#163020] font-semibold whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2F855A]" />
          <Sprout size={13} className="text-[#2F855A]" />
          <span>{getDynamicSeason()}</span>
        </div>

        {/* Location Dropdown Pill */}
        <button
          onClick={openLocationModal}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F5] border border-[#E2E8DF] hover:border-[#2F855A] text-xs text-[#1A2E22] font-medium transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="text-[#2F855A]">📍</span>
          <span className="max-w-[140px] truncate">{savedLocation?.name || t.setLocation}</span>
          <ChevronDown size={13} className="text-[#7A8B7E]" />
        </button>

        {/* Language Switcher — Two Languages Only: मराठी & English */}
        <div className="flex items-center bg-[#F4F6F0] border border-[#E2E8DF] rounded-full p-0.5 text-xs font-semibold shrink-0">
          {[
            { code: 'mr', label: 'मराठी' },
            { code: 'en', label: 'English' },
          ].map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={`px-3 py-1 rounded-full transition cursor-pointer whitespace-nowrap ${
                lang === l.code
                  ? 'bg-[#1E422B] text-white shadow-xs'
                  : 'text-[#4A5D50] hover:text-[#163020]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8B7E]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-44 lg:w-60 bg-[#FAF9F5] border border-[#E2E8DF] focus:border-[#2F855A] rounded-full pl-9 pr-4 py-1.5 text-xs text-[#1A2E22] placeholder-[#7A8B7E] focus:outline-none transition"
          />
        </form>

        {/* Avatar */}
        <Link
          to="/profile"
          className="w-8 h-8 rounded-full bg-[#1E422B] flex items-center justify-center text-white text-xs font-bold hover:bg-[#2F855A] transition shrink-0"
        >
          {user?.name?.charAt(0).toUpperCase() || 'A'}
        </Link>
      </div>
    </header>
  );
}

function ProtectedLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, loading } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center gap-3 text-xs text-[#4A5D50]">
        <div className="w-8 h-8 border-2 border-[#E2E8DF] border-t-[#2F855A] rounded-full animate-spin" />
        <span>{t.common.authenticating}</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/mandi" replace />;

  return (
    <div className="min-h-screen bg-[#F6F8F4] text-[#1A2E22] overflow-x-hidden">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />
      <div className={`${sidebarCollapsed ? 'sm:ml-[74px]' : 'sm:ml-[236px]'} flex flex-col min-h-screen min-w-0 w-full sm:w-auto overflow-x-hidden transition-all duration-200`}>
        <TopHeaderNav />

        {/* Mobile Header Bar */}
        <header className="sm:hidden sticky top-0 z-30 flex items-center justify-between bg-white/95 backdrop-blur-md border-b border-[#E2E8DF] px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#1E422B] flex items-center justify-center text-white">
              <Sprout size={16} strokeWidth={2.2} />
            </div>
            <span className="font-serif font-bold text-base text-[#163020]">AgriSense AI</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#F4F6F0] border border-[#E2E8DF] rounded-full p-0.5 text-[11px] font-semibold">
              {[
                { code: 'mr', label: 'मराठी' },
                { code: 'en', label: 'English' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
                    lang === l.code ? 'bg-[#1E422B] text-white' : 'text-[#4A5D50]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-xl text-[#163020] hover:bg-[#F4F6F0] transition"
            >
              <Menu size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 px-3 sm:px-6 md:px-8 py-5 sm:py-6 overflow-x-hidden">
          <LocationBar />
          <SectionSubNav />
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/crop-recommendation" element={<CropRecommendation />} />
            <Route path="/disease-detection" element={<DiseaseDetection />} />
            <Route path="/weather-advisory" element={<WeatherAdvisory />} />
            <Route path="/irrigation-planner" element={<IrrigationPlanner />} />
            <Route path="/crop-rotation" element={<CropRotation />} />
            <Route path="/fertilizer-treatment" element={<FertilizerTreatment />} />
            <Route path="/yield-profit" element={<YieldProfit />} />
            <Route path="/ai-assistant" element={<AIAssistant />} />
            <Route path="/farm-report" element={<FarmReport />} />
            <Route path="/government-schemes" element={<GovernmentSchemes />} />
            <Route path="/mandi-rates" element={<MandiRates />} />
            <Route path="/storage-advisor" element={<StorageAdvisor />} />
            <Route path="/carbon-credits" element={<CarbonCredits />} />
            <Route path="/pest-radar" element={<PestRadar />} />
            <Route path="/crop-compare" element={<CropCompare />} />
            <Route path="/growth-tracker" element={<GrowthTracker />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/soil-card-ocr" element={<SoilCardOCR />} />
            <Route path="/farm-budget" element={<FarmBudgetPlanner />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <LocationProvider>
          <BrowserRouter>
            <LocationModal />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<Navigate to="/admin/mandi" replace />} />
              <Route path="/admin/mandi" element={<AdminRoute><AdminMandi /></AdminRoute>} />
              <Route path="/*" element={<ProtectedLayout />} />
            </Routes>
          </BrowserRouter>
        </LocationProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
