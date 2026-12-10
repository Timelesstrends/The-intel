import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  X,
  RefreshCw,
  Copy,
  Check,
  Volume2,
  VolumeX,
  TrendingUp,
  TrendingDown,
  Layers,
  Shield,
  Activity,
  Calendar,
  AlertTriangle,
  Flame
} from 'lucide-react';
import { requestMacroAiIntel } from '../lib/macroAiService';
import { MacroAiMarkdownViewer } from './macro/MacroAiMarkdownViewer';

interface MacroAiDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRegime: string;
  yield2Y: number;
  yield10Y: number;
  dxyPrice?: number;
  dxyChangePct?: number;
  goldPrice?: number;
  goldChangePct?: number;
  nasdaqPrice?: number;
  nasdaqChangePct?: number;
  dowPrice?: number;
  dowChangePct?: number;
  highImpactEventsToday?: any[];
}

export const MacroAiDispatchModal: React.FC<MacroAiDispatchModalProps> = ({
  isOpen,
  onClose,
  activeRegime,
  yield2Y,
  yield10Y,
  dxyPrice = 102.29,
  dxyChangePct = 0.35,
  goldPrice = 4136.70,
  goldChangePct = -0.62,
  nasdaqPrice = 27115.5,
  nasdaqChangePct = -5.08,
  dowPrice = 52162.0,
  dowChangePct = -2.51,
  highImpactEventsToday = []
}) => {
  const [dispatchText, setDispatchText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);

  const curveSlopeBps = Number(((yield10Y - yield2Y) * 100).toFixed(0));

  const fetchDispatch = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const dispatchPayload = {
      currentDate: new Date().toISOString().slice(0, 10),
      sessionPhase: 'Live Market Session',
      activeRegime,
      highImpactEventsToday,
      yields: { us2y: yield2Y, us10y: yield10Y },
      quotes: {
        DXY: { price: dxyPrice, changePct: dxyChangePct },
        XAUUSD: { price: goldPrice, changePct: goldChangePct },
        US100: { price: nasdaqPrice, changePct: nasdaqChangePct },
        US30: { price: dowPrice, changePct: dowChangePct }
      }
    };

    try {
      const res = await requestMacroAiIntel('daily_macro_dispatch', dispatchPayload);
      if (res && res.success && res.intel) {
        setDispatchText(res.intel);
        setGeneratedAt(res.generatedAt || new Date().toISOString());
      } else {
        setDispatchText('');
        setErrorMessage(res?.error || 'Unable to generate AI dispatch from backend.');
      }
    } catch (e: any) {
      setDispatchText('');
      setErrorMessage(e?.message || 'Network error generating AI dispatch.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDispatch();
    }
  }, [isOpen]);

  const handleCopy = () => {
    if (!dispatchText) return;
    navigator.clipboard.writeText(dispatchText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleSpeech = () => {
    if (!window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (!dispatchText) return;

    // Clean markdown symbols for natural TTS speech
    const cleanSpeech = dispatchText
      .replace(/[#*`_~>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  // Stop speech if modal closes
  useEffect(() => {
    if (!isOpen && isSpeaking && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen, isSpeaking]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/75 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-[#0E131F] text-slate-100 border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-5 border-b border-white/10 bg-gradient-to-r from-purple-900/30 via-transparent to-blue-900/20 shrink-0">
          <div className="flex items-start justify-between gap-2.5 min-w-0 flex-1">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7C4DFF] to-[#00E676] flex items-center justify-center shadow-lg shadow-[#7C4DFF]/20 shrink-0">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-lg font-bold text-white tracking-tight leading-snug">
                  Executive AI Macro Dispatch
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
                  <span className="text-emerald-300 font-mono">Gemini 4 Hydrogen</span>
                  <span className="text-white/25 mx-1.5">·</span>
                  <span>Morning debrief, rates & trade posture</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dispatch modal"
              className="sm:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSpeech}
              title={isSpeaking ? 'Mute Speech' : 'Listen to Audio Briefing'}
              className={`px-2.5 py-2 rounded-xl border transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                isSpeaking
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isSpeaking ? 'Stop Audio' : 'Audio Brief'}</span>
            </button>

            <button
              type="button"
              onClick={fetchDispatch}
              disabled={isLoading}
              title="Regenerate Dispatch"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#B388FF]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleCopy}
              title="Copy Dispatch"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dispatch modal"
              className="hidden sm:inline-flex p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Real-time Rate & Macro Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-black/40 border-b border-white/5 text-xs">
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">US 2Y Yield</span>
            <span className="font-bold text-white font-mono">{yield2Y.toFixed(2)}%</span>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">US 10Y Yield</span>
            <span className="font-bold text-white font-mono">{yield10Y.toFixed(2)}%</span>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">2s10s Spread</span>
            <span className={`font-bold font-mono ${curveSlopeBps >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {curveSlopeBps >= 0 ? '+' : ''}{curveSlopeBps} bps
            </span>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">Macro Regime</span>
            <span className="font-bold text-[#B388FF] truncate block">{activeRegime}</span>
          </div>
        </div>

        {/* Modal Body / Dispatch Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-sm leading-relaxed">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="relative">
                <div className="w-12 h-12 rounded-full border-2 border-[#7C4DFF]/30 border-t-[#7C4DFF] animate-spin" />
                <Sparkles className="w-5 h-5 text-[#B388FF] absolute inset-0 m-auto animate-pulse" />
              </div>
              <p className="text-sm font-semibold text-white">Synthesizing Institutional Macro Dispatch...</p>
              <p className="text-xs text-slate-400 max-w-sm">
                Aggregating US 2Y & 10Y rate differentials, high-impact catalysts, and cross-asset liquidity flows.
              </p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-rose-300">Live AI Generation Unavailable</p>
                  <p className="text-rose-200/90 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchDispatch}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Live Dispatch</span>
              </button>
            </div>
          ) : dispatchText ? (
            <div className="space-y-4">
              {generatedAt && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Generated live via Gemini AI</span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-200/80">
                    {new Date(generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              )}
              <MacroAiMarkdownViewer content={dispatchText} />
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-80" />
              <p>No dispatch generated yet. Click Regenerate to produce today's briefing.</p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Updated live for New York & London active sessions</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
