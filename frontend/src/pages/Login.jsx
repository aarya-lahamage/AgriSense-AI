import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Mail, Lock, User as UserIcon, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import SpotlightCard from '../components/SpotlightCard';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function Login() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', region: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = mode === 'login' ? '/login' : '/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password, region: form.region || null };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Something went wrong');

      login(data.user);
      navigate(data.user?.role === 'admin' ? '/admin/mandi' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F8F2] via-[#E8F2E4] to-[#DCEBD5] flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#84CC16]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#10B981]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm relative z-10 agri-animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] border border-[#84CC16]/40 flex items-center justify-center mx-auto mb-3 shadow-[0_8px_24px_rgba(27,67,50,0.25)] animate-float">
            <Sprout size={26} strokeWidth={2} className="text-[#BEF264]" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14331B] tracking-tight">
            AgriSense AI
          </h1>
          <p className="text-xs text-[#3D5A45] mt-1 font-medium">{t.login.subtitle}</p>
          <div className="inline-flex items-center bg-white/80 backdrop-blur-md border border-[#C7D9C2] rounded-full p-0.5 text-xs font-semibold mt-3 shadow-xs">
            {[
              { code: 'mr', label: 'मराठी' },
              { code: 'en', label: 'English' },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`px-3.5 py-1 rounded-full transition cursor-pointer ${
                  lang === l.code ? 'bg-[#1B4332] text-white font-bold shadow-xs' : 'text-[#3D5A45] hover:text-[#14331B]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <SpotlightCard
          spotlightColor="rgba(132, 204, 22, 0.16)"
          borderColor="rgba(45, 106, 79, 0.35)"
          className="p-6 sm:p-7 !bg-white/90 !border-[#CFE0C8] shadow-[0_16px_40px_rgba(20,51,27,0.10)]"
        >
          {/* Role Switcher: Farmer Login vs Admin Login */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#E6EFE2] border border-[#C7D9C2] rounded-xl p-1 mb-4">
            <button
              type="button"
              onClick={() => setError('')}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold bg-[#1B4332] text-white shadow-sm cursor-pointer"
            >
              <Sprout size={14} className="text-[#BEF264]" />
              <span>Farmer Login</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-[#3D5A45] hover:text-[#14331B] hover:bg-white/60 transition cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Admin Login</span>
            </button>
          </div>

          <div className="space-y-5">
            <div className="flex bg-[#EEF4EB] border border-[#D2E2CC] rounded-xl p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 text-xs py-2 rounded-lg font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1B4332] text-white shadow-sm'
                  : 'text-[#4A6853] hover:text-[#14331B]'
              }`}
            >
              {t.login.loginTab}
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 text-xs py-2 rounded-lg font-semibold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1B4332] text-white shadow-sm'
                  : 'text-[#4A6853] hover:text-[#14331B]'
              }`}
            >
              {t.login.registerTab}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="relative">
                <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E9B85]" />
                <input
                  type="text"
                  name="name"
                  placeholder={t.login.namePlaceholder}
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full bg-[#F7FAF5] border border-[#D2E2CC] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#14331B] placeholder-[#6B8572] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>
            )}
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A7A63]" />
              <input
                type="email"
                name="email"
                placeholder={t.login.emailPlaceholder}
                value={form.email}
                onChange={handleChange}
                required
                className="w-full bg-[#F7FAF5] border border-[#D2E2CC] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#14331B] placeholder-[#6B8572] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A7A63]" />
              <input
                type="password"
                name="password"
                placeholder={t.login.passwordPlaceholder}
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
                className="w-full bg-[#F7FAF5] border border-[#D2E2CC] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#14331B] placeholder-[#6B8572] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
              />
            </div>
            {mode === 'register' && (
              <div className="relative">
                <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A7A63]" />
                <input
                  type="text"
                  name="region"
                  placeholder={t.login.regionPlaceholder}
                  value={form.region}
                  onChange={handleChange}
                  className="w-full bg-[#F7FAF5] border border-[#D2E2CC] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#14331B] placeholder-[#6B8572] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]"
                />
              </div>
            )}

            {error && <p className="text-red-400 text-xs">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full agri-btn-primary py-3 rounded-xl text-xs font-semibold transition disabled:opacity-50 mt-2 cursor-pointer"
            >
              {loading ? t.login.authenticating : mode === 'login' ? t.login.submitLogin : t.login.submitRegister}
            </button>
          </form>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}

export default Login;