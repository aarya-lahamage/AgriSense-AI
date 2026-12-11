import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function AdminLogin() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin/mandi', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Admin login failed');
      }
      if (data.token) {
        try {
          sessionStorage.setItem('agrisense_admin_token', data.token);
        } catch {
          // ignore storage errors
        }
      }
      login(data.user);
      navigate('/admin/mandi', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F8F2] via-[#E8F2E4] to-[#DCEBD5] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white border border-[#DCE6D8] rounded-3xl p-7 shadow-xl space-y-6 agri-animate-fade-in">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#1B4332] text-[#BEF264] flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck size={24} />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#14331B]">
            AgriSense Admin Portal
          </h1>
          <p className="text-xs text-[#4A6150]">
            Authorized APMC Mandi Rate Managers Only
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#3D5242] block mb-1">Admin Email</label>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#647868]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@agrisense.in"
                className="w-full agri-input pl-10 pr-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3D5242] block mb-1">Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#647868]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full agri-input pl-10 pr-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full agri-btn-primary py-3 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In to Admin Portal'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#EEF2EC] text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
          >
            <ArrowLeft size={13} />
            <span>Back to Farmer Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
