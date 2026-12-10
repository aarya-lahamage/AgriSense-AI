import { useState, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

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

const EMPTY_FORM = {
  crop: 'soybean',
  crop_name: 'Soybean (सोयाबीन)',
  variety: '',
  state: 'Maharashtra',
  district: '',
  market: '',
  min_price: '',
  max_price: '',
  modal_price: '',
  unit: '₹/Quintal',
  market_date: new Date().toISOString().slice(0, 10),
  source: 'APMC Official Bulletin',
  verified: true,
};

export default function AdminMandi() {
  const { user } = useAuth();
  const [rates, setRates] = useState([]);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ratesRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/admin/mandi-rates`, { credentials: 'include' }),
        fetch(`${API_BASE}/admin/mandi-audit`, { credentials: 'include' }),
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
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Could not save mandi rate');

      setSuccess(editingId ? 'Mandi rate updated.' : 'New mandi rate added.');
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadData();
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
      });
      if (!res.ok) throw new Error('Failed to delete record');
      setSuccess('Mandi record deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const verifiedCount = rates.filter((r) => r.verified).length;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header */}
      <div className="agri-hero-banner rounded-3xl text-white p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-[#BEF264] border border-[#4ADE80]/30 mb-2">
              <ShieldCheck size={13} />
              <span>Admin Role Verified • {user?.email}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Admin Mandi Rate Management
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              Add, verify, update, or remove Maharashtra APMC mandi prices with full audit history.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 bg-white text-[#14331B] px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#EBF4E7] transition cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="agri-glass-card p-5">
          <div className="text-xs font-semibold text-[#5A6F5E]">Admin-Managed Records</div>
          <div className="text-2xl font-serif font-bold text-[#14331B] mt-1">{rates.length}</div>
        </div>
        <div className="agri-glass-card p-5">
          <div className="text-xs font-semibold text-[#5A6F5E]">Verified Rates</div>
          <div className="text-2xl font-serif font-bold text-[#15803D] mt-1">{verifiedCount}</div>
        </div>
        <div className="agri-glass-card p-5">
          <div className="text-xs font-semibold text-[#5A6F5E]">Audit Log Entries</div>
          <div className="text-2xl font-serif font-bold text-[#14331B] mt-1">{audit.length}</div>
        </div>
      </div>

      {/* Add / Edit Form */}
      <div className="agri-glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
            <Plus size={18} className="text-[#15803D]" />
            <span>{editingId ? 'Edit Mandi Price Record' : 'Add New Mandi Price'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
              className="text-xs font-semibold text-[#5A6F5E] hover:text-[#14331B] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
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
            <label className="text-xs font-semibold text-[#3D5242] block mb-1">District</label>
            <input
              type="text"
              required
              placeholder="e.g. Latur, Nashik, Akola"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              className="w-full agri-input px-3 py-2.5 text-sm"
            />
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
      </div>

      {/* Admin Records List */}
      <div className="agri-glass-card p-6 space-y-4">
        <h3 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
          <Store size={18} className="text-[#15803D]" />
          <span>Saved Admin Mandi Rates ({rates.length})</span>
        </h3>

        {rates.length === 0 ? (
          <p className="text-xs text-[#5A6F5E]">
            No admin-managed rates saved yet. Farmers currently see curated reference benchmarks until you add verified rates above.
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
        <h3 className="text-base font-serif font-bold text-[#14331B] flex items-center gap-2">
          <Clock size={18} className="text-[#15803D]" />
          <span>Recent Price Update Audit Log</span>
        </h3>
        {audit.length === 0 ? (
          <p className="text-xs text-[#5A6F5E]">No price changes recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {audit.slice(0, 15).map((entry) => (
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
    </div>
  );
}
