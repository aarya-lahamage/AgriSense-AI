import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ScanLine, Upload, AlertTriangle, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import LaserScannerOverlay from '../components/LaserScannerOverlay';
import AnimatedCounter from '../components/AnimatedCounter';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function SoilCardOCR() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    setFile(selected);
    setResult(null);
    setError('');
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(selected);
  };

  const handleUpload = async () => {
    if (!file || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/ocr/soil-card`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || 'OCR processing failed');
      }
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || t.soilCardOcrPage.ocrError);
    } finally {
      setLoading(false);
    }
  };

  const handleTransferToAdvisor = () => {
    if (!result) return;
    navigate('/crop-recommendation', {
      state: {
        N: result.N,
        P: result.P,
        K: result.K,
        ph: result.pH,
      },
    });
  };

  // Use structured parameters array if available, otherwise fall back to flat keys
  const parametersList = result?.parameters || null;
  const hasAnyValue = parametersList
    ? parametersList.some((p) => p.value !== null && p.value !== undefined)
    : result && (result.N !== null || result.P !== null || result.K !== null || result.pH !== null);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#38BDF8]/20 text-[#BAE6FD] border border-[#38BDF8]/30 mb-2">
            <ScanLine size={13} />
            <ShinyText text={t.soilCardOcrPage.badge} speed={4} className="text-[11px] font-semibold" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            {t.pages.ocrTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
            {t.pages.ocrSub}
          </p>
        </div>
      </div>

      <div className="agri-glass-card p-6 sm:p-7 space-y-6">
        {/* File Dropzone */}
        <div>
          <label className="block text-xs font-semibold text-[#647868] uppercase tracking-wider mb-2">
            {t.soilCardOcrPage.uploadLabel}
          </label>
          <div className="border-2 border-dashed border-[#84CC16]/30 hover:border-[#84CC16]/60 bg-[#F7FAF5] rounded-2xl p-6 text-center transition cursor-pointer relative">
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              disabled={loading}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
            />
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#84CC16]/20 text-[#1B4332] border border-[#84CC16]/30 flex items-center justify-center mx-auto shadow-xs">
                <Upload size={22} />
              </div>
              <div className="text-sm font-semibold text-[#14331B]">
                {file ? file.name : t.soilCardOcrPage.dropPrompt}
              </div>
              <p className="text-xs text-[#647868]">{t.soilCardOcrPage.dropHint}</p>
            </div>
          </div>
        </div>

        {/* Image Preview */}
        {preview && (
          <div className="relative border border-[#E2EAE0] rounded-2xl p-3 bg-[#F7FAF5]">
            <div className="text-xs font-semibold text-[#647868] mb-2 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              {t.soilCardOcrPage.previewTitle}
            </div>
            <div className="relative max-h-64 flex items-center justify-center rounded-xl overflow-hidden">
              <img src={preview} alt="Soil Card Preview" className="max-h-64 rounded-xl object-contain mx-auto shadow-md border border-[#E2EAE0]" />
              {loading && (
                <LaserScannerOverlay
                  title={t.soilCardOcrPage.scannerTitle}
                  subtitle={t.soilCardOcrPage.scannerSub}
                  laserColor="amber"
                />
              )}
            </div>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={!file || loading}
          className="w-full agri-btn-primary py-3.5 rounded-2xl text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>{t.soilCardOcrPage.scanningBtn}</span>
            </>
          ) : (
            <>
              <ScanLine size={16} />
              <span>{t.soilCardOcrPage.extractBtn}</span>
            </>
          )}
        </button>

        {error && (
          <div className="p-4 bg-red-50 border border-red-500/40 rounded-2xl text-red-700 text-xs flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Extracted Parameters Card */}
        {result && (
          <div className="space-y-4 pt-4 border-t border-[#E2EAE0] agri-animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                <CheckCircle2 size={16} className="text-[#15803D]" />
                <span>{t.soilCardOcrPage.extractedTitle}</span>
              </div>
              {!hasAnyValue && (
                <div className="flex items-center gap-1 text-[10px] text-amber-700">
                  <Info size={12} />
                  <span>{t.soilCardOcrPage.noValuesDetected}</span>
                </div>
              )}
            </div>

            {/* Structured Parameters Table */}
            {parametersList ? (
              <div className="overflow-x-auto rounded-2xl border border-[#E2EAE0]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#F3F7F1] border-b border-[#E2EAE0]">
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#647868]">{t.soilCardOcrPage.colParam}</th>
                      <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#647868]">{t.soilCardOcrPage.colValue}</th>
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#647868]">{t.soilCardOcrPage.colUnit}</th>
                      <th className="text-center px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#647868]">Confidence</th>
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-[#647868]">OCR Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parametersList.map((p, idx) => (
                      <tr
                        key={p.key}
                        className={`border-b border-[#EEF2EC] hover:bg-[#F3F7F1] transition-colors ${idx % 2 === 0 ? 'bg-white/[0.02]' : ''}`}
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#14331B]">{p.name}</td>
                        <td className="px-4 py-2.5 text-right font-serif font-bold text-[#14331B]">
                          {p.value !== null && p.value !== undefined ? (
                            <AnimatedCounter value={p.value} decimals={p.value % 1 !== 0 ? 2 : 0} duration={800} />
                          ) : (
                            <span className="text-[#647868] font-sans text-[10px]">Not detected</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[#647868]">{p.unit}</td>
                        <td className="px-3 py-2.5 text-center">
                          {p.value !== null && p.value !== undefined ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-[#E6F4EA] text-[#1B4332] text-[10px] font-semibold">
                              {Math.round((p.confidence ?? 0.85) * 100)}%
                            </span>
                          ) : (
                            <span className="text-[#94A398] text-[10px]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-[#5A6F5E] max-w-[200px] truncate" title={p.evidence || ''}>
                          {p.evidence || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Fallback: legacy 4-card grid for old response format */
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: t.soilCardOcrPage.labelN, val: result.N, unit: 'kg/ha', decimals: 0 },
                  { label: t.soilCardOcrPage.labelP, val: result.P, unit: 'kg/ha', decimals: 0 },
                  { label: t.soilCardOcrPage.labelK, val: result.K, unit: 'kg/ha', decimals: 0 },
                  { label: t.soilCardOcrPage.labelPh, val: result.pH, unit: 'pH', decimals: 1 },
                ].map((p) => (
                  <div key={p.label} className="bg-[#F7FAF5] p-3.5 rounded-2xl border border-[#E2EAE0] hover:border-lime-500/30 transition-colors">
                    <div className="text-[10px] text-[#647868] uppercase font-semibold">{p.label}</div>
                    <div className="text-xl font-serif font-bold text-[#14331B] mt-1">
                      {p.val !== null && p.val !== undefined ? (
                        <AnimatedCounter value={p.val} decimals={p.decimals} duration={1000} />
                      ) : (
                        <span className="text-[#647868] text-sm">{t.soilCardOcrPage.notFound}</span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#647868] mt-0.5">{p.unit}</div>
                  </div>
                ))}
              </div>
            )}

            {result.raw_text && (
              <details className="rounded-xl border border-[#E2EAE0] bg-[#FAF9F5] p-3 text-xs text-[#4A5D50]">
                <summary className="cursor-pointer font-semibold text-[#14331B]">
                  Original OCR Text &amp; Verification (ID: {result.image_sha256 || 'n/a'})
                </summary>
                <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] text-[#3B4E40] max-h-40 overflow-y-auto">
                  {result.raw_text}
                </pre>
              </details>
            )}

            <button
              onClick={handleTransferToAdvisor}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#1B4332] hover:bg-[#14331B] active:scale-[0.99] text-white border border-[#14331B] font-semibold text-sm py-3.5 rounded-2xl transition shadow-sm cursor-pointer"
            >
              <span>{t.soilCardOcrPage.transferBtn}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
