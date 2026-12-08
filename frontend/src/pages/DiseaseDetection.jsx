import { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { speakText, stopSpeech } from "../utils/speech";
import {
  Volume2,
  VolumeX,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  Upload,
  X,
  Info,
  Camera,
} from "lucide-react";
import LaserScannerOverlay from "../components/LaserScannerOverlay";
import AnimatedCounter from "../components/AnimatedCounter";
import SpotlightCard from "../components/SpotlightCard";
import ShinyText from "../components/ShinyText";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const CROP_KEYS = [
  "general",
  "tomato",
  "cotton",
  "soybean",
  "wheat",
  "rice",
  "onion",
  "grapes",
  "sugarcane",
];

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

function DiseaseDetection() {
  const { token } = useAuth();
  const { t } = useLanguage();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [crop, setCrop] = useState("general");
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const applySelectedFile = (selected) => {
    if (!selected) return;
    if (selected.type && !ALLOWED_TYPES.has(selected.type.toLowerCase())) {
      setError(t.disease.invalidFileType);
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError(t.disease.fileTooLarge);
      return;
    }
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    setFile(selected);
    setResult(null);
    setError("");
    setPreview(URL.createObjectURL(selected));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (selected) applySelectedFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (loading) return;
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) applySelectedFile(dropped);
  };

  const handleClearImage = () => {
    if (loading) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    setResult(null);
    setError("");
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!file) {
      setError(t.disease.selectFirst);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/predict/disease?crop=${encodeURIComponent(crop)}`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.detail || t.disease.connError);
      }

      setResult(data);
    } catch (e) {
      setError(e.message || t.disease.connError);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeech = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }

    if (!result || result.valid === false) return;

    let text = "";
    if (result.is_healthy) {
      text = `${result.crop}: ${result.disease_name}. ${result.symptoms} ${result.organic_treatment}`;
    } else {
      text = `${result.disease_name}. ${result.disease_name_hindi || ""}. ${result.severity}. ${result.symptoms}. ${result.chemical_treatment}. ${result.organic_treatment}.`;
    }

    setSpeaking(true);
    speakText(text, () => setSpeaking(false));
  };

  const isInvalidResult = result && result.valid === false;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 pb-12 agri-animate-fade-in">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#14331B] via-[#1B4332] to-[#24553F] text-white p-6 sm:p-7 shadow-[0_12px_36px_rgba(0,0,0,0.5)] border border-[#E2EAE0]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 mb-2">
              <Sparkles size={13} />
              <ShinyText text={t.disease.badge} speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.pages.diseaseTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              {t.pages.diseaseSub}
            </p>
          </div>
        </div>
      </div>

      <div className="agri-glass-card p-6 sm:p-8 space-y-6">
        {/* Crop Selector */}
        <div>
          <label className="block text-xs font-semibold text-[#5A6F5E] uppercase tracking-wider mb-1.5">
            {t.disease.selectCrop}
          </label>
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            disabled={loading}
            className="w-full bg-[#F7FAF5] border border-[#DDE6DA] rounded-xl px-3.5 py-2.5 text-sm text-[#14331B] focus:outline-none focus:ring-2 focus:ring-[#84CC16]"
          >
            {CROP_KEYS.map((key) => (
              <option key={key} value={key} className="bg-[#F7FAF5] text-[#14331B]">
                {t.disease.crops?.[key] || key}
              </option>
            ))}
          </select>
        </div>

        {/* Drag & Drop Leaf Upload Zone */}
        <div>
          <label className="block text-xs font-semibold text-[#5A6F5E] uppercase tracking-wider mb-1.5">
            {t.disease.leafPhoto}
          </label>
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !loading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer ${
              isDragging
                ? "border-[#84CC16] bg-[#84CC16]/10"
                : "border-[#84CC16]/35 hover:border-[#84CC16]/70 bg-[#F7FAF5]"
            } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/jpg,image/webp"
              onChange={handleFileChange}
              disabled={loading}
              className="hidden"
            />
            <div className="w-11 h-11 rounded-2xl bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 flex items-center justify-center mx-auto mb-2.5">
              <Upload size={20} />
            </div>
            <p className="text-sm font-semibold text-[#14331B]">
              {file ? file.name : t.disease.uploadHint}
            </p>
            <p className="text-xs text-[#5A6F5E] mt-1 max-w-md mx-auto">
              {t.disease.uploadTips}
            </p>
          </div>
        </div>

        {/* Image Preview */}
        {preview && (
          <div className="relative border border-[#DDE6DA] rounded-2xl p-4 bg-[#F7FAF5] flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-[#5A6F5E] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#84CC16] animate-ping" />
                {t.disease.preview}
              </p>
              <button
                type="button"
                onClick={handleClearImage}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-40"
              >
                <X size={13} />
                <span>{t.disease.removeBtn}</span>
              </button>
            </div>
            <div className="relative max-h-72 w-full flex items-center justify-center rounded-xl overflow-hidden">
              <img
                src={preview}
                alt={t.disease.preview}
                className="max-h-72 object-contain rounded-xl shadow-lg border border-[#E2EAE0]"
              />
              {loading && (
                <LaserScannerOverlay
                  title={t.disease.scanningTitle}
                  subtitle={t.disease.scanningSub}
                  laserColor="lime"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || !file}
            className="w-full sm:w-auto agri-btn-primary px-7 py-3 rounded-xl transition text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{t.disease.analyzingBtn}</span>
              </>
            ) : (
              <span>{t.disease.runBtn}</span>
            )}
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-950/50 border border-red-500/40 rounded-xl text-red-200 text-xs sm:text-sm flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* INVALID / UNSUPPORTED / POOR QUALITY / INCONCLUSIVE RESULT */}
        {isInvalidResult && (
          <div className="mt-6 border border-amber-500/40 rounded-2xl overflow-hidden shadow-xl agri-animate-fade-in bg-[#FFFBEB]">
            <div className="p-5 bg-gradient-to-r from-[#2D1E08] to-[#1F1507] border-b border-amber-500/30 flex items-start gap-3">
              <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={24} />
              <div>
                <div className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
                  {t.disease.validationStatusTitle}
                </div>
                <h3 className="text-lg font-bold text-[#14331B] mt-0.5">
                  {t.disease.statusLabels?.[result.status] || result.status}
                </h3>
                {result.detected_category && (
                  <p className="text-xs text-amber-200/90 mt-1">
                    {t.disease.detectedCategoryLabel}{" "}
                    <span className="font-semibold text-white">{result.detected_category}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-amber-300 uppercase tracking-wider mb-1">
                  {t.disease.whyNotDiagnosed}
                </h4>
                <p className="text-sm text-[#14331B] bg-black/30 p-3.5 rounded-xl border border-[#E2EAE0]">
                  {result.reason}
                </p>
              </div>

              <div className="bg-[#F2F7F0] border border-[#84CC16]/30 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#BEF264]">
                  <Camera size={15} />
                  <span>{t.disease.howToUploadTitle}</span>
                </div>
                <p className="text-xs text-[#3D5242] leading-relaxed">{result.guidance}</p>
                {Array.isArray(result.next_steps) && result.next_steps.length > 0 && (
                  <ul className="list-disc list-inside text-xs text-[#5A6F5E] space-y-1 pt-1">
                    {result.next_steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VALID HEALTHY OR DISEASED RESULT */}
        {result && result.valid !== false && (
          <div className="mt-6 border border-[#E2EAE0] rounded-2xl overflow-hidden shadow-xl agri-animate-fade-in">
            <div
              className={`p-5 flex items-start justify-between gap-3 ${
                result.is_healthy
                  ? "bg-gradient-to-r from-[#0F2913] to-[#16381C] border-b border-[#22C55E]/40"
                  : "bg-gradient-to-r from-[#2B1B0A] to-[#3B240E] border-b border-[#F59E0B]/40"
              }`}
            >
              <div className="flex items-start gap-3">
                {result.is_healthy ? (
                  <CheckCircle className="text-[#4ADE80] shrink-0 mt-1" size={24} />
                ) : (
                  <ShieldAlert className="text-[#F59E0B] shrink-0 mt-1" size={24} />
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-[#14331B]">
                      {result.disease_name}
                    </h3>
                    {result.disease_name_hindi && (
                      <span className="text-sm bg-black/40 px-2.5 py-0.5 rounded-full font-medium text-[#BEF264] border border-[#E2EAE0]">
                        {result.disease_name_hindi}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#3D5242] mt-1">
                    {t.disease.cropLabel} <span className="font-semibold text-white">{result.crop}</span> |{" "}
                    {t.disease.pathogenLabel} <span className="font-semibold text-white">{result.pathogen_type}</span> |{" "}
                    {t.disease.severityLabel} <span className="font-semibold text-white">{result.severity}</span>
                  </p>
                </div>
              </div>

              {result.confidence !== null && result.confidence !== undefined && (
                <div className="text-right shrink-0">
                  <span className="text-2xl font-bold text-[#84CC16]">
                    <AnimatedCounter value={result.confidence} suffix="%" duration={1200} />
                  </span>
                  <p className="text-[10px] text-[#5A6F5E] uppercase tracking-wider">{t.disease.confidence}</p>
                </div>
              )}
            </div>

            <div className="p-5 bg-[#F7FAF5] space-y-4">
              {/* Symptoms */}
              <div>
                <h4 className="text-xs font-semibold text-[#5A6F5E] uppercase tracking-wider mb-1">
                  {t.disease.symptomsTitle}
                </h4>
                <p className="text-sm text-[#14331B] bg-[#F7FAF5] p-3.5 rounded-xl border border-[#E2EAE0]">
                  {result.symptoms}
                </p>
              </div>

              {/* Possible Causes */}
              {result.causes && (
                <div>
                  <h4 className="text-xs font-semibold text-[#5A6F5E] uppercase tracking-wider mb-1">
                    {t.disease.causesTitle}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#3D5242] bg-[#F7FAF5] p-3 rounded-xl border border-[#E2EAE0]">
                    {result.causes}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Chemical Treatment */}
                <SpotlightCard
                  spotlightColor="rgba(56, 189, 248, 0.16)"
                  borderColor="rgba(56, 189, 248, 0.4)"
                  className="border border-[#38BDF8]/30 bg-[#EFF6FF] rounded-xl p-4"
                >
                  <div className="flex items-center gap-2 text-[#0369A1] font-semibold text-sm mb-1.5">
                    <Sparkles size={16} className="text-[#38BDF8]" />
                    <h4>{t.disease.chemicalTitle}</h4>
                  </div>
                  <p className="text-xs text-[#1E3A5F] leading-relaxed">
                    {result.chemical_treatment}
                  </p>
                </SpotlightCard>

                {/* Organic Treatment */}
                <SpotlightCard
                  spotlightColor="rgba(34, 197, 94, 0.16)"
                  borderColor="rgba(34, 197, 94, 0.4)"
                  className="border border-[#22C55E]/30 bg-[#ECFDF5] rounded-xl p-4"
                >
                  <div className="flex items-center gap-2 text-[#15803D] font-semibold text-sm mb-1.5">
                    <CheckCircle size={16} className="text-[#4ADE80]" />
                    <h4>{t.disease.organicTitle}</h4>
                  </div>
                  <p className="text-xs text-[#14532D] leading-relaxed">
                    {result.organic_treatment}
                  </p>
                </SpotlightCard>
              </div>

              {/* Preventive Measures */}
              {result.preventive_measures && (
                <div className="border border-[#E2EAE0] bg-[#F7FAF5] rounded-xl p-3.5">
                  <h4 className="text-xs font-semibold text-[#5A6F5E] mb-1">
                    {t.disease.preventionTitle}
                  </h4>
                  <p className="text-xs text-[#3D5242] leading-relaxed">
                    {result.preventive_measures}
                  </p>
                </div>
              )}

              {/* Next Steps */}
              {Array.isArray(result.next_steps) && result.next_steps.length > 0 && (
                <div className="border border-[#84CC16]/25 bg-[#F2F7F0] rounded-xl p-3.5">
                  <h4 className="text-xs font-semibold text-[#BEF264] mb-1.5 flex items-center gap-1.5">
                    <Info size={14} />
                    <span>{t.disease.nextStepsTitle}</span>
                  </h4>
                  <ul className="list-disc list-inside text-xs text-[#3D5242] space-y-1">
                    {result.next_steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Listen Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSpeech}
                  className="flex items-center gap-2 text-xs font-medium bg-[#84CC16]/20 text-[#BEF264] border border-[#84CC16]/30 hover:bg-[#84CC16]/30 px-3.5 py-2 rounded-xl transition cursor-pointer"
                >
                  {speaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  <span>{speaking ? t.disease.stopBtn : t.disease.listenBtn}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DiseaseDetection;
