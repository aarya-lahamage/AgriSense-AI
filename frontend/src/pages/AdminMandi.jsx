import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Store,
  RefreshCw,
  AlertTriangle,
  LogOut,
  MapPin,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AdminDbViewer from '../components/AdminDbViewer';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function getAdminHeaders(extra = {}) {
  try {
    const token = sessionStorage.getItem('agrisense_admin_token');
    if (token) {
      return { ...extra, Authorization: `Bearer ${token}` };
    }
  } catch {
    // ignore storage errors
  }
  return extra;
}

const ALL_MAHARASHTRA_DISTRICTS = [
  'Pune', 'Nashik', 'Ahilyanagar', 'Satara', 'Sangli', 'Kolhapur', 'Solapur',
  'Chhatrapati Sambhajinagar', 'Jalna', 'Beed', 'Latur', 'Dharashiv', 'Nanded',
  'Parbhani', 'Hingoli', 'Amravati', 'Akola', 'Washim', 'Buldhana', 'Yavatmal',
  'Nagpur', 'Wardha', 'Bhandara', 'Gondia', 'Chandrapur', 'Gadchiroli',
  'Jalgaon', 'Dhule', 'Nandurbar', 'Thane', 'Palghar', 'Raigad', 'Ratnagiri', 'Sindhudurg',
];

const COMMODITY_OPTIONS = [
  { key: 'soybean', label: 'Soybean (सोयाबीन)' },
  { key: 'cotton', label: 'Cotton / Kapas (कापूस)' },
  { key: 'onion', label: 'Onion (कांदा)' },
  { key: 'tur', label: 'Tur / Arhar (तूर)' },
  { key: 'gram', label: 'Gram / Chana (हरभरा)' },
  { key: 'wheat', label: 'Wheat (गहू)' },
  { key: 'tomato', label: 'Tomato (टोमॅटो)' },
  { key: 'sugarcane', label: 'Sugarcane (ऊस)' },
  { key: 'maize', label: 'Maize (मका)' },
  { key: 'grapes', label: 'Grapes (द्राक्षे)' },
  { key: 'groundnut', label: 'Groundnut (भुईमूग)' },
];

const UNIT_OPTIONS = ['₹/Quintal', '₹/Crate (20kg)', '₹/Tonne', '₹/Kg'];

function buildInitialForm(defaultDistrict = '') {
  return {
    crop: 'soybean',
    crop_name: 'Soybean (सोयाबीन)',
    variety: '',
    state: 'Maharashtra',
    district: defaultDistrict,
    market: '',
    min_price: '',
    max_price: '',
    modal_price: '',
    unit: '₹/Quintal',
    market_date: new Date().toISOString().slice(0, 10),
    source: 'APMC Official Bulletin',
    verified: true,
  };
}

export default function AdminMandi() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const assignedRaw = useMemo(() => user?.assigned_districts || [], [user?.assigned_districts]);
  const isAllDistricts = assignedRaw.includes('*');
  const authorizedDistricts = useMemo(
    () => (isAllDistricts ? ALL_MAHARASHTRA_DISTRICTS : assignedRaw),
    [isAllDistricts, assignedRaw]
  );

  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [rates, setRates] = useState([]);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [activeTab, setActiveTab] = useState('mandi');
  const [form, setForm] = useState(() => buildInitialForm(authorizedDistricts[0] || ''));

  useEffect(() => {
    if (!editingId && authorizedDistricts.length > 0 && !authorizedDistricts.includes(form.district)) {
      setForm((prev) => ({ ...prev, district: authorizedDistricts[0] }));
    }
  }, [authorizedDistricts, editingId, form.district]);

  const loadData = useCallback(async (districtFilter = selectedDistrict) => {
    setLoading(true);
    setError('');
    try {
      const ratesUrl = districtFilter
        ? `${API_BASE}/admin/mandi-rates?district=${encodeURIComponent(districtFilter)}`
        : `${API_BASE}/admin/mandi-rates`;
      const [ratesRes, auditRes] = await Promise.all([
        fetch(ratesUrl, { credentials: 'include', headers: getAdminHeaders() }),
        fetch(`${API_BASE}/admin/mandi-audit`, { credentials: 'include', headers: getAdminHeaders() }),
      ]);
      if (!ratesRes.ok) {
        const err = await ratesRes.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to load admin mandi rates');
      }
      const ratesData = await ratesRes.json();
      const auditData = auditRes.ok ? await auditRes.json() : { audit: [] };
      setRates(ratesData.rates || []);
      setAudit(auditData.audit || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedDistrict]);

  useEffect(() => {
    loadData(selectedDistrict);
  }, [loadData, selectedDistrict]);

  const handleCropChange = (cropKey) => {
    const match = COMMODITY_OPTIONS.find((c) => c.key === cropKey);
    setForm((prev) => ({
      ...prev,
      crop: cropKey,
      crop_name: match ? match.label : cropKey,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        ...form,
        min_price: Number(form.min_price),
        max_price: Number(form.max_price),
        modal_price: Number(form.modal_price),
      };
      const url = editingId
        ? `${API_BASE}/admin/mandi-rates/${editingId}`
        : `${API_BASE}/admin/mandi-rates`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAdminHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Could not save mandi rate');

      setSuccess(editingId ? 'Mandi rate updated.' : 'New mandi rate added.');
      setEditingId(null);
      setForm(buildInitialForm(selectedDistrict || authorizedDistricts[0] || ''));
      await loadData(selectedDistrict);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rate) => {
    setEditingId(rate.id);
    setSuccess('');
    setError('');
    setForm({
      crop: rate.crop,
      crop_name: rate.crop_name,
      variety: rate.variety || '',
      state: rate.state || 'Maharashtra',
      district: rate.district,
      market: rate.market,
      min_price: String(rate.min_price),
      max_price: String(rate.max_price),
      modal_price: String(rate.modal_price),
      unit: rate.unit,
      market_date: rate.market_date,
      source: rate.source,
      verified: Boolean(rate.verified),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this mandi price record?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${API_BASE}/admin/mandi-rates/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAdminHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Failed to delete record');
      setSuccess('Mandi record deleted.');
      await loadData(selectedDistrict);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdminLogout = async () => {
    try {
      sessionStorage.removeItem('agrisense_admin_token');
    } catch {
      // ignore storage errors
    }
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const verifiedCount = rates.filter((r) => r.verified).length;

  return (
    <div className="min-h-screen bg-[#F6F8F4] text-[#1A2E22]">
      {/* Standalone Admin Top Bar (No Farmer Sidebar / No Farmer Modules) */}
      <header className="bg-white border-b border-[#E2EAE0] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#BEF264] flex items-center justify-center shadow-xs">
              <ShieldCheck size={19} />
            </div>
            <div>
              <div className="font-serif text-base font-bold text-[#14331B]">
                AgriSense Admin Portal
              </div>
              <div className="text-[11px] text-[#5A6F5E]">
                {user?.name} ({user?.email})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF4E7] border border-[#C6DFBF] text-xs font-semibold text-[#1B4332]">
              <MapPin size={13} />
              <span>
                {isAllDistricts
                  ? 'All Maharashtra Districts'
                  : `Assigned: ${authorizedDistricts.join(', ') || 'None'}`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6 agri-animate-fade-in">
        {/* Admin Portal Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-[#E2EAE0] p-1.5 rounded-2xl w-fit shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('mandi')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'mandi'
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4A6150] hover:text-[#14331B] hover:bg-[#F5F8F3]'
            }`}
          >
            <Store size={14} />
            <span>Mandi Management</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('database')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeTab === 'database'
                ? 'bg-[#1B4332] text-white shadow-xs'
                : 'text-[#4A6150] hover:text-[#14331B] hover:bg-[#F5F8F3]'
            }`}
          >
            <Database size={14} />
            <span>Database Records</span>
          </button>
        </div>

        {activeTab === 'database' ? (
          <AdminDbViewer authorizedDistricts={authorizedDistricts} />
        ) : (
          <>
        {/* Banner & Authorized Location Selector */}
        <div className="agri-hero-banner rounded-3xl text-white p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-[#BEF264] border border-[#4ADE80]/30 mb-2">
                <ShieldCheck size={13} />
                <span>Location-Scoped Mandi Rate Management</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                APMC Mandi Rates Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
                Manage verified mandi prices only for your authorized Maharashtra districts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by authorized district"
                value={selectedDistrict}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedDistrict(val);
                  if (!editingId && val) {
                    setForm((prev) => ({ ...prev, district: val }));
                  }
                }}
                className="bg-white text-[#14331B] rounded-xl px-3.5 py-2.5 text-xs font-semibold border border-[#C6DFBF] outline-none"
              >
                <option value="">
                  {isAllDistricts ? 'All Authorized Districts' : `All Assigned (${authorizedDistricts.length})`}
                </option>
                {authorizedDistricts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => loadData(selectedDistrict)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 bg-white text-[#14331B] px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#EBF4E7] transition cursor-pointer"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="agri-glass-card p-5">
            <div className="text-xs font-semibold text-[#5A6F5E]">Authorized Mandi Records</div>
            <div className="text-2xl font-serif font-bold text-[#14331B] mt-1">{rates.length}</div>
          </div>
          <div className="agri-glass-card p-5">
            <div className="text-xs font-semibold text-[#5A6F5E]">Verified Rates</div>
            <div className="text-2xl font-serif font-bold text-[#15803D] mt-1">{verifiedCount}</div>
          </div>
          <div className="agri-glass-card p-5">
            <div className="text-xs font-semibold text-[#5A6F5E]">Authorized Audit Entries</div>
            <div className="text-2xl font-serif font-bold text-[#14331B] mt-1">{audit.length}</div>
          </div>
        </div>

        {/* Add / Edit Form */}
        <div className="agri-glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
              <Plus size={18} className="text-[#15803D]" />
              <span>{editingId ? 'Edit Mandi Price Record' : 'Add New Mandi Price'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(buildInitialForm(selectedDistrict || authorizedDistricts[0] || ''));
                }}
                className="text-xs font-semibold text-[#5A6F5E] hover:text-[#14331B] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
              <AlertTriangle size={15} />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#15803D] text-xs flex items-center gap-2 font-semibold">
              <CheckCircle2 size={15} />
              <span>{success}</span>
            </div>
          )}

          {authorizedDistricts.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-amber-900">
              No districts are assigned to your admin account. Ask a system administrator to assign districts via <code>backend/create_admin.py</code>.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Commodity</label>
                <select
                  value={form.crop}
                  onChange={(e) => handleCropChange(e.target.value)}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                >
                  {COMMODITY_OPTIONS.map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">State</label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Authorized District</label>
                <select
                  required
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                >
                  {authorizedDistricts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">APMC Market Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Latur APMC"
                  value={form.market}
                  onChange={(e) => setForm({ ...form, market: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Variety (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Yellow JS-335"
                  value={form.variety}
                  onChange={(e) => setForm({ ...form, variety: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Minimum Price (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={form.min_price}
                  onChange={(e) => setForm({ ...form, min_price: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Modal / Average Price (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={form.modal_price}
                  onChange={(e) => setForm({ ...form, modal_price: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Maximum Price (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={form.max_price}
                  onChange={(e) => setForm({ ...form, max_price: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Market Date</label>
                <input
                  type="date"
                  required
                  value={form.market_date}
                  onChange={(e) => setForm({ ...form, market_date: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#3D5242] block mb-1">Price Source</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Latur APMC Daily Bulletin / Agmarknet"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="w-full agri-input px-3 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14331B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.verified}
                    onChange={(e) => setForm({ ...form, verified: e.target.checked })}
                    className="w-4 h-4 accent-[#1B4332]"
                  />
                  <span>Mark this mandi record as Verified</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="agri-btn-primary px-6 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Mandi Rate' : 'Save Mandi Rate'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Admin Records Table */}
        <div className="agri-glass-card p-6 space-y-4">
          <h2 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
            <Store size={18} className="text-[#15803D]" />
            <span>Mandi Rates ({rates.length})</span>
          </h2>

          {rates.length === 0 ? (
            <p className="text-xs text-[#5A6F5E]">
              No admin-managed rates saved yet for the selected district(s).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2EAE0] text-[#5A6F5E]">
                    <th className="py-2.5 pr-3">Commodity</th>
                    <th className="py-2.5 pr-3">APMC / District</th>
                    <th className="py-2.5 pr-3">Min / Modal / Max</th>
                    <th className="py-2.5 pr-3">Date &amp; Source</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EC]">
                  {rates.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-3 font-semibold text-[#14331B]">
                        {r.crop_name}
                        {r.variety && <div className="text-[11px] font-normal text-[#5A6F5E]">{r.variety}</div>}
                      </td>
                      <td className="py-3 pr-3 text-[#14331B]">
                        {r.market}
                        <div className="text-[11px] text-[#5A6F5E]">{r.district}, {r.state}</div>
                      </td>
                      <td className="py-3 pr-3 text-[#14331B]">
                        <span className="font-bold">₹{r.modal_price}</span> {r.unit}
                        <div className="text-[11px] text-[#5A6F5E]">₹{r.min_price} – ₹{r.max_price}</div>
                      </td>
                      <td className="py-3 pr-3 text-[#3D5242]">
                        <div>{r.market_date}</div>
                        <div className="text-[11px] text-[#5A6F5E]">{r.source}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          r.verified
                            ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                            : 'bg-[#FFFBEB] text-amber-800 border-[#FDE68A]'
                        }`}>
                          {r.verified ? 'Verified' : 'Unverified'}
                        </span>
                        <div className="text-[10px] text-[#5A6F5E] mt-0.5">By {r.updated_by_name || 'Admin'}</div>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EBF4E7] text-[#1B4332] font-semibold hover:bg-[#DCEBD5] cursor-pointer"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-semibold hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Audit Trail */}
        <div className="agri-glass-card p-6 space-y-3">
          <h2 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
            <Clock size={18} className="text-[#15803D]" />
            <span>Price Update Audit History</span>
          </h2>
          {audit.length === 0 ? (
            <p className="text-xs text-[#5A6F5E]">No price changes recorded yet for your districts.</p>
          ) : (
            <div className="space-y-2">
              {audit.slice(0, 20).map((entry) => (
                <div key={entry.id} className="p-3 rounded-xl bg-[#F7FAF5] border border-[#E2EAE0] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-bold text-[#1B4332] uppercase mr-2">{entry.action}</span>
                    <span className="font-semibold text-[#14331B]">{entry.crop}</span> — {entry.market} ({entry.district})
                    <div className="text-[11px] text-[#4A6150] mt-0.5">{entry.details}</div>
                  </div>
                  <div className="text-[11px] text-[#5A6F5E] shrink-0">
                    {entry.changed_by_name} • {entry.changed_at?.slice(0, 16).replace('T', ' ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
          </>
        )}
      </main>
    </div>
  );
}
