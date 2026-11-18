import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Shield,
  Layers,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Scale,
  Clock,
  Coins,
  LineChart,
  DollarSign,
  Landmark,
  ShieldAlert,
  SlidersHorizontal,
  Flame,
  CheckCircle2,
  FileText,
  Building2
} from 'lucide-react';
import { requestMacroAiIntel } from '../../lib/macroAiService';
import { MacroNewsEvent, MacroScoreBreakdown, SnapshotAnalysisResult } from '../../data/macroProtocolData';
import { MacroAiMarkdownViewer } from './MacroAiMarkdownViewer';

interface MacroAiPlaybookCardProps {
  event: MacroNewsEvent;
  analysis: SnapshotAnalysisResult | MacroScoreBreakdown;
  yield2Y: number;
  yield10Y: number;
  activeRegime: string;
}

interface ParsedPlaybook {
  title: string;
  bias: string;
  status: string;
  actual: string;
  consensus: string;
  prior: string;
  rates: string;
  fedReaction: string;
  yieldCurveVector: string;
  crossAssets: Array<{
    asset: string;
    biasLabel?: string;
    description: string;
    type: 'gold' | 'equities' | 'dxy' | 'rates' | 'other';
  }>;
  phases: Array<{
    phase: string;
    window: string;
    summary: string;
    level: 'danger' | 'warning' | 'opportunity';
  }>;
  invalidation: string;
  rawFallback: string;
}

/**
 * Intelligent parser that converts institutional markdown playbook text into structured data
 */
function parsePlaybookText(raw: string, fallbackTitle: string): ParsedPlaybook {
  const result: ParsedPlaybook = {
    title: fallbackTitle,
    bias: 'Neutral / Balanced',
    status: 'SCHEDULED',
    actual: 'Pending',
    consensus: 'Consensus',
    prior: 'Prior',
    rates: '4.28% / 4.45%',
    fedReaction: '',
    yieldCurveVector: '',
    crossAssets: [],
    phases: [],
    invalidation: '',
    rawFallback: raw
  };

  if (!raw) return result;

  const lines = raw.split('\n').map((l) => l.trim());

  // Extract Title
  const titleLine = lines.find((l) => l.startsWith('### '));
  if (titleLine) {
    result.title = titleLine
      .replace(/^###\s+⚡?\s*/, '')
      .replace(/^INSTITUTIONAL AI EVENT PLAYBOOK:\s*/i, '')
      .replace(/\*\*/g, '')
      .trim();
  }

  // Extract Macro Bias & Status
  const biasLine = lines.find((l) => /Macro Bias & Vector/i.test(l));
  if (biasLine) {
    const biasMatch = biasLine.match(/Macro Bias & Vector:\*\*?\s*`?([^`|*]+)`?/i);
    if (biasMatch) result.bias = biasMatch[1].trim();
    const statusMatch = biasLine.match(/Event Status:\*\*?\s*`?([^`|*]+)`?/i);
    if (statusMatch) result.status = statusMatch[1].trim();
  }

  // Extract Actual vs Consensus vs Prior vs Rates
  const dataLine = lines.find((l) => /Actual:\*\*?/i.test(l) || /Consensus:\*\*?/i.test(l));
  if (dataLine) {
    const actMatch = dataLine.match(/Actual:\*\*?\s*`?([^`|*]+)`?/i);
    if (actMatch) result.actual = actMatch[1].trim();
    const fctMatch = dataLine.match(/Consensus:\*\*?\s*`?([^`|*]+)`?/i);
    if (fctMatch) result.consensus = fctMatch[1].trim();
    const priorMatch = dataLine.match(/Prior:\*\*?\s*`?([^`|*]+)`?/i);
    if (priorMatch) result.prior = priorMatch[1].trim();
    const ratesMatch = dataLine.match(/Rates:\*\*?\s*`?([^`|*]+)`?/i);
    if (ratesMatch) result.rates = ratesMatch[1].trim();
  }

  // Section Tracking
  let currentSection = 0; // 1: Macro Regime, 2: Cross Asset, 3: Execution Timeline, 4: Invalidation

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('#### 1.') || /macro regime/i.test(line)) {
      currentSection = 1;
      continue;
    } else if (line.startsWith('#### 2.') || /cross-asset/i.test(line)) {
      currentSection = 2;
      continue;
    } else if (line.startsWith('#### 3.') || /execution.*protocol/i.test(line) || /timeline/i.test(line)) {
      currentSection = 3;
      continue;
    } else if (line.startsWith('#### 4.') || /invalidation|trap/i.test(line)) {
      currentSection = 4;
      continue;
    }

    if (currentSection === 1) {
      if (/Federal Reserve Reaction/i.test(line)) {
        result.fedReaction = line.replace(/^[-\s*]*\*\*Federal Reserve Reaction Function:\*\*\s*/i, '').replace(/[`*]/g, '').trim();
      } else if (/Yield Curve Vector/i.test(line)) {
        result.yieldCurveVector = line.replace(/^[-\s*]*\*\*Yield Curve Vector:\*\*\s*/i, '').replace(/[`*]/g, '').trim();
      }
    } else if (currentSection === 2) {
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const itemText = line.replace(/^[-*]\s+/, '');
        const match = itemText.match(/^\*\*([^*]+)\*\*:\s*(.*)$/);
        if (match) {
          const rawAsset = match[1].replace(/[`]/g, '').trim();
          const desc = match[2].replace(/[`]/g, '').trim();

          let assetType: 'gold' | 'equities' | 'dxy' | 'rates' | 'other' = 'other';
          if (/gold|xau/i.test(rawAsset)) assetType = 'gold';
          else if (/equities|nasdaq|us100|us30|dow|spx/i.test(rawAsset)) assetType = 'equities';
          else if (/dollar|dxy|fx|eur|gbp/i.test(rawAsset)) assetType = 'dxy';
          else if (/yield|rates|treasur/i.test(rawAsset)) assetType = 'rates';

          result.crossAssets.push({
            asset: rawAsset,
            description: desc,
            type: assetType
          });
        }
      }
    } else if (currentSection === 3) {
      if (/(?:Wave|Phase)\s*\d+/i.test(line)) {
        const phaseMatch = line.match(/(?:-\s*)?\*\*((?:Wave|Phase)\s*\d+[^:]*)\*\*:\s*(.*)/i);
        if (phaseMatch) {
          const rawPhase = phaseMatch[1].replace(/[`*]/g, '').trim();
          const desc = phaseMatch[2].replace(/[`*]/g, '').trim();

          const isPhase1 = rawPhase.includes('1');
          const isPhase2 = rawPhase.includes('2');

          result.phases.push({
            phase: rawPhase.split('(')[0].trim() || 'Wave',
            window: rawPhase.includes('(') ? rawPhase.split('(')[1].replace(')', '').trim() : '0-15m',
            summary: desc,
            level: isPhase1 ? 'danger' : isPhase2 ? 'warning' : 'opportunity'
          });
        }
      }
    } else if (currentSection === 4) {
      if (line.startsWith('- ') || line.startsWith('* ') || line.length > 10) {
        result.invalidation += (result.invalidation ? '\n' : '') + line.replace(/^[-*]\s+/, '').replace(/\*\*/g, '');
      }
    }
  }

  return result;
}

export const MacroAiPlaybookCard: React.FC<MacroAiPlaybookCardProps> = ({
  event,
  analysis,
  yield2Y,
  yield10Y,
  activeRegime
}) => {
  const [playbookIntel, setPlaybookIntel] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'card' | 'editorial'>('card');
  const [lastGeneratedSig, setLastGeneratedSig] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const payloadActual = 'effectiveActual' in analysis ? analysis.effectiveActual : event.actual;
  const currentSig = `${event.id}|${payloadActual ?? 'null'}|${event.status}`;

  const fetchPlaybook = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const playbookPayload = {
      eventTitle: event.title,
      category: event.category,
      status: event.status,
      actual: payloadActual,
      forecast: event.forecast,
      previous: event.previous,
      unit: event.unit,
      companionComponents: (event as { companionComponents?: MacroNewsEvent['components'] }).companionComponents || event.components,
      activeRegime,
      yield2Y,
      yield10Y
    };

    try {
      const res = await requestMacroAiIntel('event_playbook', playbookPayload);
      if (res && res.success && res.intel) {
        setPlaybookIntel(res.intel);
        setLastGeneratedSig(currentSig);
      } else {
        setPlaybookIntel('');
        setErrorMessage(res?.error || 'Unable to generate AI playbook from backend.');
      }
    } catch (e: any) {
      setPlaybookIntel('');
      setErrorMessage(e?.message || 'Network error generating AI playbook.');
    } finally {
      setIsLoading(false);
    }
  };

  // Re-fetch when selected event or actual print changes if previously generated
  useEffect(() => {
    if (playbookIntel && lastGeneratedSig !== currentSig) {
      fetchPlaybook();
    }
  }, [currentSig]);

  const handleCopy = () => {
    if (!playbookIntel) return;
    navigator.clipboard.writeText(playbookIntel);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Parse structured playbook data
  const parsed = useMemo(() => {
    return parsePlaybookText(playbookIntel, event.shortName || event.title);
  }, [playbookIntel, event.shortName, event.title]);

  const curveSlope = Number((yield10Y - yield2Y).toFixed(2));
  const curveSlopeBps = Math.round(curveSlope * 100);

  // Bias badge coloring
  const isHawkish = /hawkish/i.test(parsed.bias);
  const isDovish = /dovish/i.test(parsed.bias);

  return (
    <div className="bg-[#0B0F19] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 font-sans transition-all">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7C4DFF] via-purple-600 to-indigo-500 flex items-center justify-center shadow-md shadow-[#7C4DFF]/20 shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#7C4DFF]/15 text-[#D8B4FE] font-bold border border-[#7C4DFF]/30">
                Institutional AI Playbook
              </span>
              <span className="text-xs text-slate-400 font-medium">Gemini 4 Hydrogen Engine</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-0.5">
              Tactical Cross-Asset Matrix: {event.shortName || event.title}
            </h3>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 self-end sm:self-center">
          {playbookIntel ? (
            <>
              {/* View Mode Toggle: Card vs Editorial */}
              <div className="flex items-center bg-white/5 p-0.5 rounded-lg border border-white/10 mr-1">
                <button
                  type="button"
                  onClick={() => setViewMode('card')}
                  title="Institutional Card View"
                  className={`px-2 py-1 rounded text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
                    viewMode === 'card'
                      ? 'bg-[#7C4DFF] text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span className="hidden md:inline">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('editorial')}
                  title="Editorial Text View"
                  className={`px-2 py-1 rounded text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
                    viewMode === 'editorial'
                      ? 'bg-[#7C4DFF] text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3 h-3" />
                  <span className="hidden md:inline">Editorial</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                title="Copy Full Playbook"
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer border border-white/10"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={fetchPlaybook}
                disabled={isLoading}
                title="Regenerate Playbook"
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer border border-white/10 flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#B388FF] ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Regenerate</span>
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer border border-white/10"
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={fetchPlaybook}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7C4DFF] to-indigo-600 hover:opacity-90 text-white text-xs font-bold transition shadow-md shadow-[#7C4DFF]/20 cursor-pointer flex items-center gap-2 active:scale-95 disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Synthesizing Tactical Playbook...' : 'Generate AI Playbook'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading / Error State */}
      {isLoading ? (
        <div className="py-12 text-center space-y-3">
          <div className="relative w-12 h-12 mx-auto">
            <div className="w-12 h-12 rounded-full border-2 border-[#7C4DFF]/30 border-t-[#7C4DFF] animate-spin" />
            <Sparkles className="w-5 h-5 text-[#B388FF] absolute inset-0 m-auto animate-pulse" />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-white">Formulating Yield Curve & Liquidity Transmission Plan...</p>
          <p className="text-[11px] text-slate-400 max-w-md mx-auto">
            Computing algorithmic stop-hunt phases, Fed reaction functions, and tactical execution targets for Gold, Tech Equities, DXY, and Treasuries.
          </p>
        </div>
      ) : errorMessage ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-rose-300">Live AI Playbook Unavailable</p>
              <p className="text-rose-200/90 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchPlaybook}
            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Generation</span>
          </button>
        </div>
      ) : playbookIntel && isExpanded ? (
        <div className="space-y-4">
          {/* Executive KPI & Bias Strip */}
          <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/5 pb-2.5">
              {/* Macro Vector Tag */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">Macro Vector:</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold font-mono tracking-wide border ${
                    isHawkish
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : isDovish
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                  }`}
                >
                  {isHawkish ? (
                    <TrendingUp className="w-3.5 h-3.5 text-rose-400" />
                  ) : isDovish ? (
                    <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Scale className="w-3.5 h-3.5 text-indigo-400" />
                  )}
                  {parsed.bias}
                </span>
              </div>

              {/* Status & Regime */}
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white font-medium">
                  {parsed.status || event.status}
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-[#B388FF] font-medium">{activeRegime}</span>
              </div>
            </div>

            {/* Metric Chips (Unboxed, clean tabular numbers) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 text-xs">
              <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                <span className="text-[10px] text-slate-400 block font-mono">Actual Release</span>
                <span className="font-bold text-white font-mono text-sm">
                  {analysis.effectiveActual !== null && analysis.effectiveActual !== undefined
                    ? `${analysis.effectiveActual}${event.unit}`
                    : parsed.actual}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                <span className="text-[10px] text-slate-400 block font-mono">Consensus vs Prior</span>
                <span className="font-bold text-slate-200 font-mono text-xs">
                  {event.forecast !== null ? `${event.forecast}${event.unit}` : parsed.consensus}
                  <span className="text-slate-500 font-normal"> / </span>
                  <span className="text-slate-400 font-normal">{event.previous !== null ? `${event.previous}${event.unit}` : parsed.prior}</span>
                </span>
              </div>
              <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                <span className="text-[10px] text-slate-400 block font-mono">2Y Rate (Fed Front-End)</span>
                <span className="font-bold text-white font-mono text-sm">{yield2Y.toFixed(2)}%</span>
              </div>
              <div className="p-2 rounded-lg bg-black/30 border border-white/5">
                <span className="text-[10px] text-slate-400 block font-mono">10Y Benchmark & Spread</span>
                <span className="font-bold text-white font-mono text-xs">
                  {yield10Y.toFixed(2)}%
                  <span className={`ml-1 text-[11px] ${curveSlopeBps >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ({curveSlopeBps >= 0 ? '+' : ''}{curveSlopeBps} bps)
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Card View Layout */}
          {viewMode === 'card' ? (
            <div className="space-y-4">
              {/* Section 1: Central Bank & Monetary Transmission */}
              {(parsed.fedReaction || parsed.yieldCurveVector) && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wide">
                    <Landmark className="w-4 h-4 text-indigo-400" />
                    <span>1. MACRO REGIME & CENTRAL BANK TRANSMISSION</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {parsed.fedReaction && (
                      <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                          <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Federal Reserve Reaction Function</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          {parsed.fedReaction}
                        </p>
                      </div>
                    )}
                    {parsed.yieldCurveVector && (
                      <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-500/20 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                          <LineChart className="w-3.5 h-3.5 text-sky-400" />
                          <span>Yield Curve Vector (2s10s Slope)</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans">
                          {parsed.yieldCurveVector}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Section 2: Cross-Asset Liquidity Playbook */}
              {parsed.crossAssets.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wide">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>2. CROSS-ASSET LIQUIDITY PLAYBOOK</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {parsed.crossAssets.map((assetItem, aIdx) => {
                      const isGold = assetItem.type === 'gold';
                      const isEquities = assetItem.type === 'equities';
                      const isDxy = assetItem.type === 'dxy';

                      const borderTone = isGold
                        ? 'border-amber-500/20 hover:border-amber-500/40 bg-amber-950/15'
                        : isEquities
                        ? 'border-emerald-500/20 hover:border-emerald-500/40 bg-emerald-950/15'
                        : isDxy
                        ? 'border-sky-500/20 hover:border-sky-500/40 bg-sky-950/15'
                        : 'border-white/10 hover:border-white/20 bg-white/[0.02]';

                      const badgeTone = isGold
                        ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        : isEquities
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                        : isDxy
                        ? 'text-sky-400 bg-sky-500/10 border-sky-500/30'
                        : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';

                      const icon = isGold ? (
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                      ) : isEquities ? (
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                      ) : isDxy ? (
                        <DollarSign className="w-3.5 h-3.5 text-sky-400" />
                      ) : (
                        <LineChart className="w-3.5 h-3.5 text-indigo-400" />
                      );

                      return (
                        <div
                          key={aIdx}
                          className={`p-3 rounded-xl border ${borderTone} transition space-y-1.5`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              {icon}
                              <span className="text-xs font-bold text-white tracking-wide">
                                {assetItem.asset}
                              </span>
                            </div>
                            <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${badgeTone}`}>
                              {isGold ? 'Commodities' : isEquities ? 'Risk Equities' : isDxy ? 'Dollar / FX' : 'Rates'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed font-sans">
                            {assetItem.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 3: 3-Phase Execution Timeline */}
              {parsed.phases.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wide">
                    <Clock className="w-4 h-4 text-sky-400" />
                    <span>3. INSTITUTIONAL EXECUTION & TRAP PROTOCOL</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {parsed.phases.map((phase, pIdx) => {
                      const isDanger = phase.level === 'danger';
                      const isWarning = phase.level === 'warning';

                      const cardBg = isDanger
                        ? 'bg-rose-950/20 border-rose-500/30'
                        : isWarning
                        ? 'bg-amber-950/20 border-amber-500/30'
                        : 'bg-emerald-950/20 border-emerald-500/30';

                      const pillStyle = isDanger
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : isWarning
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

                      return (
                        <div
                          key={pIdx}
                          className={`p-3 rounded-xl border ${cardBg} space-y-2 flex flex-col justify-between`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${pillStyle}`}>
                                {phase.phase}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 font-medium">
                                {phase.window}
                              </span>
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed font-sans">
                              {phase.summary}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-white/5 flex items-center gap-1.5 text-[10px] text-slate-400">
                            {isDanger ? (
                              <>
                                <AlertTriangle className="w-3 h-3 text-rose-400" />
                                <span className="text-rose-300 font-medium">Spreads widen · Avoid market orders</span>
                              </>
                            ) : isWarning ? (
                              <>
                                <ShieldAlert className="w-3 h-3 text-amber-400" />
                                <span className="text-amber-300 font-medium">Stop hunts & fakeout exhaustion</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-300 font-medium">Primary fundamental flow engages</span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 4: Invalidation Warnings / Traps */}
              {parsed.invalidation && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Shield className="w-4 h-4 text-amber-400" />
                    <span>CRITICAL RISK & HARD INVALIDATION CRITERIA</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed font-sans pl-6">
                    {parsed.invalidation}
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Editorial Markdown View */
            <div className="bg-white/[0.01] border border-white/5 rounded-xl p-4">
              <MacroAiMarkdownViewer content={playbookIntel} />
            </div>
          )}
        </div>
      ) : !playbookIntel ? (
        <div className="py-3 px-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
          <span className="text-[11px] leading-relaxed">
            Ready to generate an institution-grade tactical playbook based on actual deviation vs forecast and live bond yields ({yield2Y.toFixed(2)}% / {yield10Y.toFixed(2)}%).
          </span>
          <button
            type="button"
            onClick={fetchPlaybook}
            className="text-[11px] font-bold text-[#B388FF] hover:underline cursor-pointer shrink-0 self-start sm:self-auto"
          >
            Run AI Synthesis →
          </button>
        </div>
      ) : null}
    </div>
  );
};
