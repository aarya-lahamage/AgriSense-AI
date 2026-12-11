import { useState, useEffect, useCallback } from 'react';
import { Database, Search, Download, ChevronLeft, ChevronRight, RefreshCw, HardDrive, Lock } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function getAdminHeaders() {
  try {
    const token = sessionStorage.getItem('agrisense_admin_token');
    if (token) return { Authorization: `Bearer ${token}` };
  } catch {
    // ignore storage errors
  }
  return {};
}

const TABLES = [
  { key: 'users', label: 'Registered Users' },
  { key: 'predictions', label: 'Crop / Farm Predictions' },
  { key: 'soil_ocr', label: 'Soil OCR History' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'mandi_rates', label: 'Mandi Rates' },
  { key: 'mandi_audit_log', label: 'Admin Audit Logs' },
];

export default function AdminDbViewer({ authorizedDistricts = [] }) {
  const [overview, setOverview] = useState(null);
  const [table, setTable] = useState('users');
  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState({ columns: [], rows: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/db/overview`, {
        credentials: 'include',
        headers: getAdminHeaders(),
      });
      if (res.ok) setOverview(await res.json());
    } catch {
      // handled on records fetch
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        table,
        page: String(page),
        limit: '15',
      });
      if (search.trim()) params.set('search', search.trim());
      if (districtFilter) params.set('district', districtFilter);
      if (table === 'predictions' && moduleFilter) params.set('module', moduleFilter);

      const res = await fetch(`${API_BASE}/admin/db/records?${params.toString()}`, {
        credentials: 'include',
        headers: getAdminHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Failed to load database records');
      setRecords(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [table, page, search, districtFilter, moduleFilter]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleExportCsv = () => {
    if (!records.rows || records.rows.length === 0) return;
    const cols = records.columns;
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      cols.join(','),
      ...records.rows.map((row) => cols.map((c) => escapeCell(row[c])).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrisense_${table}_page${records.page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Storage Architecture & Persistence Banner */}
      {overview && (
        <div className="p-5 bg-white border border-[#E2EAE0] rounded-2xl shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14331B]">
              <HardDrive size={17} className="text-[#2F855A]" />
              <span>Database Storage Status ({overview.engine})</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E6F4EA] text-[#1B4332] border border-[#B7DFC3]">
                <Lock size={10} /> Read-Only Demo View
              </span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                overview.persistent_mount
                  ? 'bg-[#E6F4EA] text-[#1B4332] border border-[#B7DFC3]'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {overview.persistent_mount ? 'Persistent Disk Mounted' : 'Container Local SQLite'}
            </span>
          </div>

          <div className="text-xs text-[#4A6150] flex flex-wrap gap-x-5 gap-y-1">
            <span><strong>Path:</strong> <code className="text-[11px] bg-[#F4F6F0] px-1.5 py-0.5 rounded">{overview.db_path}</code></span>
            <span><strong>Size:</strong> {(overview.file_size_bytes / 1024).toFixed(1)} KB</span>
            <span>{overview.persistence_note}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-1">
            {TABLES.map((tItem) => (
              <button
                key={tItem.key}
                type="button"
                onClick={() => { setTable(tItem.key); setPage(1); }}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  table === tItem.key
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-[#F7FAF5] text-[#14331B] border-[#E2EAE0] hover:border-[#2F855A]'
                }`}
              >
                <div className={`text-[10px] font-semibold ${table === tItem.key ? 'text-[#D8F3DC]' : 'text-[#5A6F5E]'}`}>
                  {tItem.label}
                </div>
                <div className="text-lg font-mono font-bold mt-0.5">
                  {overview.counts?.[tItem.key] ?? 0}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search, Filters & CSV Export */}
      <div className="p-5 bg-white border border-[#E2EAE0] rounded-2xl shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#14331B]">
            <Database size={17} className="text-[#2F855A]" />
            <span>{TABLES.find((t) => t.key === table)?.label}</span>
            <span className="text-xs font-normal text-[#5A6F5E]">({records.total} records)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#647868]" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search records..."
                className="bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#14331B] focus:outline-none focus:border-[#2F855A]"
              />
            </div>

            {authorizedDistricts.length > 0 && (
              <select
                value={districtFilter}
                onChange={(e) => { setDistrictFilter(e.target.value); setPage(1); }}
                className="bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-1.5 text-xs text-[#14331B]"
              >
                <option value="">All Authorized Districts</option>
                {authorizedDistricts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            )}

            {table === 'predictions' && (
              <select
                value={moduleFilter}
                onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}
                className="bg-[#FAF9F5] border border-[#D8E2D5] rounded-xl px-3 py-1.5 text-xs text-[#14331B]"
              >
                <option value="">All Modules</option>
                <option value="crop">Crop</option>
                <option value="fertilizer">Fertilizer</option>
                <option value="yield">Yield</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => { loadOverview(); loadRecords(); }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F7FAF5] border border-[#D8E2D5] hover:bg-[#EBF4E7] text-xs font-semibold text-[#14331B] cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!records.rows?.length}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#14331B] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
            >
              <Download size={12} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-[#E2EAE0]">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#F3F7F1] border-b border-[#E2EAE0]">
                {records.columns.map((col) => (
                  <th key={col} className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#5A6F5E] whitespace-nowrap">
                    {col.replace(/_/g, ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.rows.length === 0 ? (
                <tr>
                  <td colSpan={Math.max(1, records.columns.length)} className="px-4 py-8 text-center text-[#5A6F5E]">
                    {loading ? 'Loading records...' : 'No records found for this filter.'}
                  </td>
                </tr>
              ) : (
                records.rows.map((row, idx) => (
                  <tr key={row.id ?? idx} className="border-b border-[#EEF2EC] hover:bg-[#F7FAF5]">
                    {records.columns.map((col) => (
                      <td key={col} className="px-3 py-2 text-[#14331B] max-w-[260px] truncate" title={String(row[col] ?? '')}>
                        {row[col] === null || row[col] === undefined || row[col] === '' ? '—' : String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-xs text-[#5A6F5E]">
          <span>
            Page {records.page} of {records.total_pages} ({records.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={records.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8E2D5] bg-[#FAF9F5] text-[#14331B] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <button
              type="button"
              disabled={records.page >= records.total_pages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8E2D5] bg-[#FAF9F5] text-[#14331B] disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
