import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Bot,
  User as UserIcon,
  ArrowRight,
  Volume2,
  VolumeX,
  Trash2,
  Cpu,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  Check,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { speakText, stopSpeech, isSpeaking } from '../utils/speech';
import ShinyText from '../components/ShinyText';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const QUICK_QUESTIONS_BY_LANG = {
  mr: [
    'सोयाबीन पिकासाठी पेरणीवेळी खताचे योग्य प्रमाण काय असावे?',
    'कपाशीवरील गुलाबी बोंडअळीच्या नियंत्रणासाठी काय उपाय करावा?',
    'कांदा पिकावरील करपा रोगासाठी प्रभावी फवारणी कोणती?',
    'जमिनीची क्षारता (EC) सुरक्षितपणे कशी सुधारावी?',
  ],
  en: [
    'What is the recommended fertilizer dose for Soybean at sowing?',
    'How can I control Pink Bollworm in Cotton safely?',
    'Which spray works best for Purple Blotch in Onion?',
    'How can I improve soil electrical conductivity (EC) safely?',
  ],
};

function renderInlineBold(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-bold text-[#14331B]">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="italic text-[#2D4734]">{part.slice(1, -1)}</em>;
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1.5 text-[#14331B]">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line === '---') return <hr key={idx} className="border-[#DDE6DA] my-2" />;
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-serif font-bold text-sm text-[#1B4332] pt-1.5">
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-serif font-bold text-base text-[#14331B] pt-1.5">
              {renderInlineBold(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('* ') || line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#15803D] font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(raw)}</p>;
      })}
    </div>
  );
}

function makeWelcomeMessage(name, lang) {
  const isMr = lang === 'mr';
  return {
    role: 'assistant',
    source: 'welcome',
    text: isMr
      ? `नमस्कार${name ? `, ${name}` : ''}! मी तुमचा AgriSense शेती मदतनीस आहे. पिके, खते, कीड-रोग, हवामान किंवा सरकारी योजनांबद्दल मराठी, हिंदी किंवा इंग्रजीत विचारा. (टीप: हा AI सल्ला मदतीसाठी आहे — मोठ्या निर्णयासाठी स्थानिक कृषी केंद्राचा सल्ला घ्या.)`
      : `Namaste${name ? `, ${name}` : ''}! I am your AgriSense Farming Helper. Ask me in simple Marathi, Hindi, or English about crops, fertilizers, pests, weather, or government schemes. (Note: AI answers are helpful guidance — confirm major farm decisions with your local Krishi Kendra.)`,
    suggestions: [
      { label: isMr ? 'कोणते पीक घ्यावे?' : 'Which crop should I grow?', path: '/crop-recommendation' },
      { label: isMr ? 'तुमचे पीक तपासा' : 'Check your plant', path: '/disease-detection' },
      { label: isMr ? 'पुढील हवामान पहा' : 'Check upcoming weather', path: '/weather-advisory' },
    ],
  };
}

function AIAssistant() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState(() => [makeWelcomeMessage(user?.name, lang)]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [error, setError] = useState('');
  const [lastQuery, setLastQuery] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const handleSend = async (messageText, isRetry = false) => {
    const query = (messageText || input).trim();
    if (!query || loading) return;

    setError('');
    setLastQuery(query);
    if (!isRetry) {
      const userMessage = { role: 'user', text: query };
      setMessages((prev) => [...prev, userMessage]);
      setInput('');
    }
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const historyPayload = messages
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));
      const response = await fetch(`${API_BASE}/assistant/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: lang === 'mr'
            ? `${query} (Please reply in simple Marathi)`
            : `${query} (Please reply in simple English)`,
          history: historyPayload,
        }),
      });

      if (!response.ok) {
        throw new Error(
          lang === 'mr'
            ? 'सध्या सल्लागार सेवेत अडचण आहे. कृपया पुन्हा प्रयत्न करा.'
            : 'The farming helper could not respond right now. Please try again.'
        );
      }

      const data = await response.json();
      const assistantMessage = {
        role: 'assistant',
        source: data.source || 'ai_gemini',
        text: data.replyPrimary || data.reply || data.replyAlternate || t.ai.processError,
        suggestions: data.suggestions || [],
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      if (err.name === 'AbortError') {
        setError(
          lang === 'mr'
            ? 'उत्तर मिळायला जास्त वेळ लागला. कृपया पुन्हा प्रयत्न करा.'
            : 'The request took too long. Please check your connection and try again.'
        );
      } else {
        setError(
          lang === 'mr'
            ? 'सर्व्हरशी संपर्क होऊ शकला नाही. कृपया सर्व्हर सुरू आहे का ते तपासा किंवा पुन्हा प्रयत्न करा.'
            : 'Could not reach the AgriSense server. Please check that the backend is running and try again.'
        );
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleClear = () => {
    stopSpeech();
    setSpeakingIdx(null);
    setMessages([makeWelcomeMessage(user?.name, lang)]);
    setError('');
    setLastQuery('');
  };

  const handleSpeak = (idx, text) => {
    if (speakingIdx === idx && isSpeaking()) {
      stopSpeech();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    speakText(text, () => setSpeakingIdx(null));
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 pb-12 agri-animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl agri-hero-banner text-white p-6 sm:p-7">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-[#BEF264] border border-[#4ADE80]/30 mb-2">
              <Cpu size={13} />
              <ShinyText text="Multi-Lingual Agronomic Intelligence" speed={4} className="text-[11px] font-semibold" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              {t.ai.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#D8F3DC] mt-1">
              {t.ai.subtitle}
            </p>
          </div>

          <button
            onClick={handleClear}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 text-xs text-white font-semibold px-4 py-2.5 rounded-xl border border-white/25 transition shadow-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 size={14} />
            <span>{t.ai.clearChat}</span>
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {(QUICK_QUESTIONS_BY_LANG[lang] || QUICK_QUESTIONS_BY_LANG.en).map((q) => (
          <button
            key={q}
            onClick={() => handleSend(q)}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-[#E2EAE0] text-[#4F6354] hover:text-[#14331B] hover:border-[#2F855A] transition shadow-2xs cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="agri-glass-card flex flex-col h-[540px] overflow-hidden">
        {/* Messages Stream */}
        <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={idx}
                className={`flex gap-3 items-start ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-[#1B4332] text-white border border-[#14331B]'
                      : 'bg-[#EBF4E7] text-[#1B4332] border border-[#C6DFBF]'
                  }`}
                >
                  {isUser ? <UserIcon size={16} /> : <Bot size={16} />}
                </div>

                <div
                  className={`max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#EBF4E7] text-[#14331B] border border-[#84CC16]/30 rounded-tr-xs shadow-md'
                      : 'bg-[#F7FAF5] text-[#14331B] border border-[#E2EAE0] rounded-tl-xs'
                  }`}
                >
                  <FormattedMessage text={m.text} />

                  {/* Audio speak row & source badge for assistant messages */}
                  {!isUser && (
                    <div className="mt-3 pt-2 border-t border-[#E2EAE0] flex items-center justify-between gap-2 flex-wrap">
                      <button
                        onClick={() => handleSpeak(idx, m.text)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                      >
                        {speakingIdx === idx ? <VolumeX size={13} /> : <Volume2 size={13} />}
                        <span>{speakingIdx === idx ? t.ai.stop : t.ai.listen}</span>
                      </button>
                      {m.source === 'ai_gemini' && (
                        <span className="text-[11px] font-medium text-[#5A6F5E] bg-[#EEF4EB] px-2 py-0.5 rounded-full border border-[#D5E3D1]">
                          {lang === 'mr' ? 'AI सल्ला (कृषी केंद्रात खात्री करा)' : 'AI guidance — verify locally'}
                        </span>
                      )}
                      {m.source === 'rule_based_guide' && (
                        <span className="text-[11px] font-medium text-[#1B4332] bg-[#EBF4E7] px-2 py-0.5 rounded-full border border-[#C6DFBF]">
                          {lang === 'mr' ? 'अंगभूत शेती मार्गदर्शक' : 'Built-in farming guide'}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Contextual navigation pills */}
                  {m.suggestions?.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-[#E2EAE0] flex flex-wrap gap-2">
                      {m.suggestions.map((s) => (
                        <Link
                          key={s.path}
                          to={s.path}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#EBF4E7] text-[#1B4332] px-2.5 py-1 rounded-lg border border-[#C6DFBF] hover:bg-[#DCEBD5] transition"
                        >
                          <span>{s.label}</span>
                          <ArrowRight size={11} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-3 items-center text-xs text-[#4F6354]">
              <div className="w-8 h-8 rounded-xl bg-[#EBF4E7] text-[#1B4332] border border-[#C6DFBF] flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="inline-flex items-center gap-2 bg-[#F3F7F1] border border-[#E2EAE0] rounded-2xl px-3.5 py-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332] agri-typing-dot" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332] agri-typing-dot" style={{ animationDelay: '180ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332] agri-typing-dot" style={{ animationDelay: '360ms' }} />
                <span className="text-[#1B4332] font-semibold ml-1">{t.ai.analyzing}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>{error}</span>
              {lastQuery && (
                <button
                  type="button"
                  onClick={() => handleSend(lastQuery, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold text-xs shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>{lang === 'mr' ? 'पुन्हा प्रयत्न करा' : 'Try Again'}</span>
                </button>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-[#E2EAE0] bg-[#F7FAF5]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              placeholder={t.ai.placeholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-[#F7FAF5] border border-[#E2EAE0] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#14331B] placeholder-[#7A8B7E] focus:outline-none focus:ring-2 focus:ring-[#84CC16]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="agri-btn-primary p-2.5 rounded-xl transition shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AIAssistant;
