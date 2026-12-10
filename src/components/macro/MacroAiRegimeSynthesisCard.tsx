import React, { useState, useEffect } from 'react';
import {
  Compass,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Activity,
  TrendingUp,
  TrendingDown,
  Layers,
  ChevronDown,
  ChevronUp,
  AlertTriangle
} from 'lucide-react';
import { requestMacroAiIntel } from '../../lib/macroAiService';
import { MacroAiMarkdownViewer } from './MacroAiMarkdownViewer';

interface MacroAiRegimeSynthesisCardProps {
  activeRegime: string;
  yield2Y: number;
  yield10Y: number;
  dxy?: number;
  goldPrice?: number;
  nasdaqPrice?: number;
  dowPrice?: number;
  sentimentIndex?: string | number;
}

export const MacroAiRegimeSynthesisCard: React.FC<MacroAiRegimeSynthesisCardProps> = ({
  activeRegime,
  yield2Y,
  yield10Y,
  dxy = 102.29,
  goldPrice = 4136.70,
  nasdaqPrice = 31160.00,
  dowPrice = 51180.00,
  sentimentIndex = 'Neutral'
}) => {
  const [synthesisIntel, setSynthesisIntel] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const curveSlope = Number((yield10Y - yield2Y).toFixed(2));
  const curveSlopeBps = Math.round(curveSlope * 100);

  const fetchSynthesis = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const regimePayload = {
      activeRegime,
      yield2Y,
      yield10Y,
      dxy,
      goldPrice,
      nasdaqPrice,
      dowPrice,
      sentimentIndex
    };

    try {
      const res = await requestMacroAiIntel('regime_synthesis', regimePayload);
      if (res && res.success && res.intel) {
        setSynthesisIntel(res.intel);
      } else {
        setSynthesisIntel('');
        setErrorMessage(res?.error || 'Unable to generate regime synthesis from backend.');
      }
    } catch (e: any) {
      setSynthesisIntel('');
      setErrorMessage(e?.message || 'Network error generating regime synthesis.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!synthesisIntel) return;
    navigator.clipboard.writeText(synthesisIntel);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#0E131F] border border-emerald-500/30 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3 font-sans transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-md shrink-0">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
              <span className="uppercase text-emerald-300 font-bold">
                AI Yield Curve & Regime Synthesis
              </span>
              <span className="text-white/25">·</span>
              <span className="text-slate-400 tabular-nums">
                2s10s: {curveSlopeBps >= 0 ? '+' : ''}{curveSlopeBps} bps
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-0.5 break-words">
              Macro Regime Intelligence: {activeRegime}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto shrink-0">
          {synthesisIntel ? (
            <>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy Synthesis"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={fetchSynthesis}
                disabled={isLoading}
                title="Regenerate Synthesis"
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Regenerate</span>
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={fetchSynthesis}
              disabled={isLoading}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 text-white text-xs font-bold transition shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Synthesizing Macro Regime...' : 'Generate Regime Synthesis'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Yield Curve Summary Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
        <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
          <span className="text-[10px] text-slate-400 block font-mono">2Y Rate (Fed Proxy)</span>
          <span className="font-bold text-white font-mono">{yield2Y.toFixed(2)}%</span>
        </div>
        <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
          <span className="text-[10px] text-slate-400 block font-mono">10Y Rate (Benchmark)</span>
          <span className="font-bold text-white font-mono">{yield10Y.toFixed(2)}%</span>
        </div>
        <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
          <span className="text-[10px] text-slate-400 block font-mono">Curve Slope (2s10s)</span>
          <span className={`font-bold font-mono ${curveSlopeBps >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {curveSlopeBps >= 0 ? '+' : ''}{curveSlopeBps} bps ({curveSlope >= 0 ? 'Steepening' : 'Inverted'})
          </span>
        </div>
        <div className="p-2 rounded-xl bg-white/[0.02] border border-white/5">
          <span className="text-[10px] text-slate-400 block font-mono">Dollar Index (DXY)</span>
          <span className="font-bold text-sky-400 font-mono">{dxy.toFixed(2)}</span>
        </div>
      </div>

      {/* Synthesis Intel */}
      {isLoading ? (
        <div className="py-8 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-white">Evaluating Sovereign Yield Curve Dynamics & Macro Regimes...</p>
          <p className="text-[11px] text-slate-400">
            Synthesizing capital flows across equities, commodities, and currency rate differentials.
          </p>
        </div>
      ) : errorMessage ? (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-300">Live Regime Synthesis Unavailable</p>
              <p className="text-rose-200/90 leading-relaxed mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchSynthesis}
            className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry Synthesis</span>
          </button>
        </div>
      ) : synthesisIntel && isExpanded ? (
        <div className="pt-2">
          <MacroAiMarkdownViewer content={synthesisIntel} />
        </div>
      ) : !synthesisIntel ? (
        <div className="py-2.5 px-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-xs text-slate-400">
          <span className="text-[11px]">
            AI is ready to analyze how the current 2Y/10Y spread ({curveSlopeBps} bps) and {activeRegime} regime impact your asset allocations.
          </span>
          <button
            type="button"
            onClick={fetchSynthesis}
            className="text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer shrink-0 ml-2"
          >
            Synthesize →
          </button>
        </div>
      ) : null}
    </div>
  );
};
