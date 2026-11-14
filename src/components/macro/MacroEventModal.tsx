import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  Sparkles,
  Loader2,
  RefreshCw,
  Sliders,
  Layers,
  Activity,
  Shield,
  Zap,
  ArrowRight
} from 'lucide-react';
import { MacroNewsEvent, SnapshotAnalysisResult } from '../../data/macroProtocolData';
import { MacroAiPlaybookCard } from './MacroAiPlaybookCard';
import { KronosTrajectoryCanvas } from '../KronosTrajectoryCanvas';
import { MacroAiMarkdownViewer } from './MacroAiMarkdownViewer';
import { CollapsiblePanel } from '../CollapsiblePanel';

interface SafeCrossMarket {
  us2y: { before: number; after: number };
  us10y: { before: number; after: number };
  realYield10y: { before: number; after: number };
  dxy: { before: number; after: number };
  gold: { before: number; after: number };
  nasdaq: { before: number; after: number };
  us30: { before: number; after: number };
}

interface MacroEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: MacroNewsEvent;
  analysis: SnapshotAnalysisResult;
  safeCrossMarket: SafeCrossMarket;
  simulatedActual: number | null;
  setSimulatedActual: (val: number | null) => void;
  onSyncOfficialWebPrint: () => void;
  isWebSyncing: boolean;
  onCommitOfficialPrint: () => void;
  webSyncNotice: string | null;
  webSyncSources: Array<{ uri: string; title?: string }>;
  yield2Y: number;
  yield10Y: number;
  activeRegime: string;
  deskBrief: string;
  isGeneratingBrief: boolean;
  onGenerateDeskBrief: () => void;
  onOpenFullWorkbench: () => void;
  onLogMacroTrade: (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => void;
}

type ModalSectionTab = 'overview' | 'playbook' | 'forensics' | 'kronos';

export const MacroEventModal: React.FC<MacroEventModalProps> = ({
  isOpen,
  onClose,
  event,
  analysis,
  safeCrossMarket,
  simulatedActual,
  setSimulatedActual,
  onSyncOfficialWebPrint,
  isWebSyncing,
  onCommitOfficialPrint,
  webSyncNotice,
  webSyncSources,
  yield2Y,
  yield10Y,
  activeRegime,
  deskBrief,
  isGeneratingBrief,
  onGenerateDeskBrief,
  onOpenFullWorkbench,
  onLogMacroTrade
}) => {
  const [modalTab, setModalTab] = useState<ModalSectionTab>('overview');
  const [showSimulator, setShowSimulator] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !event) return null;

  const fc = event.forecast;
  const spread = event.code === 'NFP' ? 120 : event.unit === '%' ? 1.5 : 3.0;
  const minVal = Number((fc - spread).toFixed(2));
  const maxVal = Number((fc + spread).toFixed(2));
  const stepVal = event.code === 'NFP' ? 1 : 0.05;
  const currVal = simulatedActual !== null ? simulatedActual : analysis.effectiveActual;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="macro-event-modal-title"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-[#0B0F19] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="bg-[#0E131F] border-b border-white/10 p-3.5 sm:p-4 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono">
                <span
                  className={`font-bold uppercase ${
                    String(event.importance).toUpperCase() === 'CRITICAL'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {event.importance} Impact
                </span>
                <span className="text-white/20">·</span>
                <span className="text-slate-300 tabular-nums">
                  {event.date} · {event.releaseTime}
                </span>
                {event.sourceAgency && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="text-slate-400">{event.sourceAgency}</span>
                  </>
                )}
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    event.status === 'RELEASED'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {event.status}
                </span>
              </div>
              <h3 id="macro-event-modal-title" className="text-sm sm:text-lg font-bold text-white leading-snug">
                {event.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
              aria-label="Close event modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Key Prints Strip + Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums bg-black/40 border border-white/10 rounded-xl px-3 py-1.5">
              <span>
                Prev: <strong className="text-slate-200">{event.previous}{event.unit}</strong>
              </span>
              <span className="text-white/20">|</span>
              <span>
                Consensus: <strong className="text-white">{event.forecast}{event.unit}</strong>
              </span>
              <span className="text-white/20">|</span>
              <span>
                Whisper: <strong className="text-slate-300">{event.whisperNumber}{event.unit}</strong>
              </span>
              <span className="text-white/20">|</span>
              <span>
                Actual:{' '}
                <strong className="text-emerald-400">
                  {currVal !== null ? `${currVal}${event.unit}` : 'Pending'}
                </strong>
              </span>
              <span className="text-white/20">|</span>
              <span>
                Score:{' '}
                <strong className={analysis.totalScore >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {analysis.totalScore >= 0 ? `+${analysis.totalScore}` : analysis.totalScore}/20
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSimulator((s) => !s)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  showSimulator || simulatedActual !== null
                    ? 'bg-[#7C4DFF]/25 border-[#7C4DFF]/50 text-[#D8B4FE]'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>What-If Simulator</span>
              </button>

              <button
                type="button"
                onClick={onSyncOfficialWebPrint}
                disabled={isWebSyncing}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-semibold text-slate-200 transition cursor-pointer flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#B388FF] ${isWebSyncing ? 'animate-spin' : ''}`} />
                <span>{isWebSyncing ? 'Syncing...' : 'Sync Print'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const goldBias = analysis.assetBiases.gold;
                  const usdBias = analysis.assetBiases.usd;
                  let logAsset = 'Gold (XAUUSD)';
                  let logDir: 'Buy' | 'Sell' = 'Sell';
                  if (goldBias === 'Bullish') {
                    logAsset = 'Gold (XAUUSD)';
                    logDir = 'Buy';
                  } else if (goldBias === 'Bearish') {
                    logAsset = 'Gold (XAUUSD)';
                    logDir = 'Sell';
                  } else if (usdBias === 'Bullish') {
                    logAsset = 'DXY Index';
                    logDir = 'Buy';
                  } else if (usdBias === 'Bearish') {
                    logAsset = 'DXY Index';
                    logDir = 'Sell';
                  } else {
                    logAsset = event.higherIsHawkish ? 'DXY Index' : 'Gold (XAUUSD)';
                    logDir = 'Buy';
                  }
                  onLogMacroTrade({
                    asset: logAsset,
                    direction: logDir,
                    riskReward: '1:2.5',
                    notes: `[Macro Modal] ${event.shortName || event.title}: Print ${currVal}${event.unit} vs Fcst ${event.forecast}${event.unit} · Signal: ${analysis.underlyingSignal} · Gold: ${goldBias} (${goldBias === 'Bullish' ? 'Buy' : goldBias === 'Bearish' ? 'Sell' : 'Neutral'})`
                  });
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Log Setup</span>
              </button>
            </div>
          </div>

          {/* Expandable What-If Live Print Simulator Drawer */}
          {showSimulator && (
            <div className="bg-black/45 border border-white/10 rounded-xl p-3 space-y-2 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                  What-If Print Simulator ({event.unit})
                </span>
                <span className="text-[11px] font-mono font-bold text-white tabular-nums">
                  Simulated: {currVal}{event.unit} (
                  {currVal > fc ? `+${(currVal - fc).toFixed(2)} Beat` : currVal < fc ? `${(currVal - fc).toFixed(2)} Miss` : 'In-Line'})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  value={currVal}
                  onChange={(e) => setSimulatedActual(parseFloat(e.target.value) || 0)}
                  className="w-20 bg-[#0E131F] border border-white/15 rounded px-2 py-1 text-xs font-mono font-bold text-white tabular-nums"
                />
                <button
                  type="button"
                  onClick={onCommitOfficialPrint}
                  className="px-2.5 py-1 rounded bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Lock Print
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSimulatedActual(Number((event.forecast + (event.code === 'NFP' ? 55 : 0.3)).toFixed(2)))
                  }
                  className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Hot Beat
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedActual(event.forecast)}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  In-Line
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSimulatedActual(Number((event.forecast - (event.code === 'NFP' ? 55 : 0.3)).toFixed(2)))
                  }
                  className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  Cool Miss
                </button>
                {simulatedActual !== null && (
                  <button
                    type="button"
                    onClick={() => setSimulatedActual(null)}
                    className="px-2 py-1 text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <input
                type="range"
                min={minVal}
                max={maxVal}
                step={stepVal}
                value={currVal}
                onChange={(e) => setSimulatedActual(parseFloat(e.target.value))}
                className="w-full accent-[#7C4DFF] bg-black/60 h-1.5 rounded-full appearance-none cursor-pointer"
              />
            </div>
          )}

          {/* Internal Modal Section Tabs — Prevents long vertical scroll inside the popup */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none bg-black/40 p-1 rounded-xl border border-white/10">
            {[
              { id: 'overview', label: 'Transmission & Decision', icon: Activity },
              { id: 'playbook', label: 'AI Playbook & Scenarios', icon: Sparkles },
              { id: 'forensics', label: 'Sub-Components & Cross-Market', icon: Layers },
              { id: 'kronos', label: 'Kronos Fan & 14-Q Audit', icon: Shield }
            ].map((tab) => {
              const active = modalTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id as ModalSectionTab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    active ? 'bg-[#7C4DFF] text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Modal Content Area */}
        <div className="p-3.5 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {webSyncNotice && (
            <div className="p-2.5 rounded-xl bg-[#7C4DFF]/10 border border-[#7C4DFF]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <span>{webSyncNotice}</span>
              {webSyncSources.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {webSyncSources.map((s, idx) => (
                    <a
                      key={idx}
                      href={s.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#B388FF] hover:underline font-mono"
                    >
                      [{s.title ? s.title.slice(0, 22) : `Source ${idx + 1}`}]
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MODAL TAB 1: OVERVIEW & TRANSMISSION */}
          {modalTab === 'overview' && (
            <div className="space-y-4 animate-fade-in">
              {/* 6-Stage Transmission Chain */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs font-bold text-white">
                    Macro Transmission Chain (Data → Expectations → Yields → USD → Assets)
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Surprise Magnitude: <strong className="text-white">{analysis.surpriseMagnitude} ({analysis.surprisePercent}%)</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {[
                    {
                      step: '01. SURPRISE',
                      val: `${analysis.effectiveActual}${event.unit} vs ${event.forecast}${event.unit}`,
                      sub: `${analysis.surpriseDelta >= 0 ? '+' : ''}${analysis.surpriseDelta}${event.unit} (${analysis.surpriseMagnitude})`,
                      accent: analysis.surpriseDirection === 'IN_LINE' ? 'text-slate-300' : 'text-amber-400'
                    },
                    {
                      step: '02. SIGNAL',
                      val: analysis.underlyingSignal,
                      sub: analysis.headlineVsComponentsVerdict.replace(/_/g, ' '),
                      accent:
                        analysis.underlyingSignal === 'More Hawkish'
                          ? 'text-red-400'
                          : analysis.underlyingSignal === 'More Dovish'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                    },
                    {
                      step: '03. FED PATH',
                      val: analysis.fedBias,
                      sub: `Cut Odds: ${event.marketPositioning.fedCutProbBefore}% → ${event.marketPositioning.fedCutProbAfter}%`,
                      accent: 'text-white'
                    },
                    {
                      step: '04. YIELDS',
                      val: `2Y: ${safeCrossMarket.us2y.after.toFixed(2)}% | TIPS: ${safeCrossMarket.realYield10y.after.toFixed(2)}%`,
                      sub: `Confirms: ${analysis.treasuryConfirmation}`,
                      accent: 'text-sky-400'
                    },
                    {
                      step: '05. USD (DXY)',
                      val: `DXY ${analysis.assetBiases.usd}`,
                      sub: `Confirms: ${analysis.usdConfirmation}`,
                      accent:
                        analysis.assetBiases.usd === 'Bullish'
                          ? 'text-emerald-400'
                          : analysis.assetBiases.usd === 'Bearish'
                          ? 'text-red-400'
                          : 'text-amber-400'
                    },
                    {
                      step: '06. ASSETS',
                      val: `Gold: ${analysis.assetBiases.gold} (${analysis.assetBiases.gold === 'Bullish' ? 'Buy' : analysis.assetBiases.gold === 'Bearish' ? 'Sell' : 'Wait'}) | NDX: ${analysis.assetBiases.nasdaq}`,
                      sub: `Score: ${analysis.totalScore >= 0 ? `+${analysis.totalScore}` : analysis.totalScore}/20 (${analysis.recommendedAction})`,
                      accent:
                        analysis.assetBiases.gold === 'Bullish'
                          ? 'text-emerald-400'
                          : analysis.assetBiases.gold === 'Bearish'
                          ? 'text-red-400'
                          : 'text-amber-400'
                    }
                  ].map((node, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between min-w-0"
                    >
                      <span className="text-[10px] font-mono text-slate-400 truncate">{node.step}</span>
                      <span className={`text-xs font-bold mt-1 ${node.accent} tabular-nums break-words`}>{node.val}</span>
                      <span className="text-[10px] text-slate-400 mt-1 tabular-nums break-words">{node.sub}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trap Banner if Detected */}
              {analysis.headlineVsComponentsVerdict !== 'CONFIRMED' && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <span className="font-bold text-amber-300 block">
                      HEADLINE VS. SUB-COMPONENT TRAP ({analysis.headlineVsComponentsVerdict.replace(/_/g, ' ')})
                    </span>
                    <p className="text-slate-200 leading-relaxed">{analysis.componentSurpriseDriver}</p>
                  </div>
                </div>
              )}

              {/* Decision & Invalidation Criteria */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0E131F] border border-white/10 space-y-2 text-xs">
                  <span className="text-[10px] font-mono uppercase text-[#B388FF] font-bold block">
                    Market Positioning & Context
                  </span>
                  <p className="text-slate-300 leading-relaxed">{event.marketPositioning.skewDescription}</p>
                  <div className="pt-2 border-t border-white/5 text-slate-300 space-y-1">
                    <div>
                      <strong className="text-white">Fed Implications:</strong> {analysis.fedPathChangeExplanation}
                    </div>
                    <div>
                      <strong className="text-white">Verdict:</strong> {analysis.scoreInterpretation} (Confidence: {analysis.confidencePercent}%)
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#0E131F] border border-white/10 space-y-2 text-xs">
                  <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
                    Thesis Invalidation Boundaries
                  </span>
                  <div className="space-y-1.5 text-slate-300">
                    <div>
                      <strong className="text-white">Yields:</strong> {analysis.invalidationCriteria.yields}
                    </div>
                    <div>
                      <strong className="text-white">USD:</strong> {analysis.invalidationCriteria.usd}
                    </div>
                    <div>
                      <strong className="text-white">Technical:</strong> {analysis.invalidationCriteria.technical}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODAL TAB 2: AI PLAYBOOK & 3 SCENARIOS */}
          {modalTab === 'playbook' && (
            <div className="space-y-4 animate-fade-in">
              <MacroAiPlaybookCard
                event={event}
                analysis={analysis}
                yield2Y={yield2Y}
                yield10Y={yield10Y}
                activeRegime={activeRegime}
              />

              <CollapsiblePanel
                title="3-Scenario Forecast Matrix (Hot / In-Line / Cool)"
                subtitle="Pre-calibrated probabilities and expected cross-asset reactions"
                defaultOpen={true}
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {analysis.scenarios.map((scen) => (
                    <div
                      key={scen.id}
                      className={`p-3.5 rounded-xl border space-y-2 ${
                        scen.isTriggered
                          ? 'bg-[#171E30] border-[#7C4DFF]'
                          : 'bg-black/30 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{scen.label}</span>
                        <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                          {scen.probability}% Prob
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">{scen.expectedResult}</p>
                      <div className="space-y-1 pt-1 border-t border-white/5 text-[11px] text-slate-300">
                        <div>
                          <strong className="text-slate-200">Fed:</strong> {scen.fedInterpretation}
                        </div>
                        <div>
                          <strong className="text-slate-200">Yields/USD:</strong> {scen.yieldReaction} · {scen.usdReaction}
                        </div>
                        <div>
                          <strong className="text-slate-200">Gold:</strong> {scen.goldReaction}
                        </div>
                        <div>
                          <strong className="text-slate-200">NDX/US30:</strong> {scen.nasdaqReaction}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsiblePanel>
            </div>
          )}

          {/* MODAL TAB 3: SUB-COMPONENTS & CROSS-MARKET */}
          {modalTab === 'forensics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade-in">
              <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white">Sub-Component & Revision Forensics</span>
                  <span className="text-[11px] text-slate-400">Weight & surprise</span>
                </div>
                <div className="space-y-2">
                  {event.components.map((comp) => {
                    const cDelta = Number((comp.actual - comp.forecast).toFixed(2));
                    const isHawk = comp.higherIsHawkish ? cDelta > 0 : cDelta < 0;
                    return (
                      <div key={comp.id} className="p-3 rounded-lg bg-[#0E131F] border border-white/5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{comp.name}</span>
                          <span
                            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 tabular-nums ${
                              cDelta === 0
                                ? 'bg-white/5 text-slate-400'
                                : isHawk
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {cDelta > 0 ? `+${cDelta}` : cDelta}
                            {comp.unit}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 py-1 px-2 rounded bg-black/35 font-mono text-[11px] tabular-nums">
                          <span>Prev: {comp.previous}{comp.unit}</span>
                          <span>Fcst: {comp.forecast}{comp.unit}</span>
                          <span className="font-bold text-white">Act: {comp.actual}{comp.unit}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{comp.interpretationNote}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white">Cross-Market Confirmation Matrix</span>
                  <span className="text-xs font-mono text-emerald-400">{analysis.crossMarketConfirmation}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-mono text-[10.5px]">
                        <th className="py-1.5 px-2">Market</th>
                        <th className="py-1.5 px-2 text-right">Before</th>
                        <th className="py-1.5 px-2 text-right">After</th>
                        <th className="py-1.5 px-2 text-right">Move</th>
                        <th className="py-1.5 px-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {[
                        {
                          name: '2Y Yield',
                          before: `${safeCrossMarket.us2y.before.toFixed(2)}%`,
                          after: `${safeCrossMarket.us2y.after.toFixed(2)}%`,
                          move: `${Math.round((safeCrossMarket.us2y.after - safeCrossMarket.us2y.before) * 100)} bps`,
                          dir: safeCrossMarket.us2y.after >= safeCrossMarket.us2y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: '10Y Yield',
                          before: `${safeCrossMarket.us10y.before.toFixed(2)}%`,
                          after: `${safeCrossMarket.us10y.after.toFixed(2)}%`,
                          move: `${Math.round((safeCrossMarket.us10y.after - safeCrossMarket.us10y.before) * 100)} bps`,
                          dir: safeCrossMarket.us10y.after >= safeCrossMarket.us10y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: '10Y TIPS',
                          before: `${safeCrossMarket.realYield10y.before.toFixed(2)}%`,
                          after: `${safeCrossMarket.realYield10y.after.toFixed(2)}%`,
                          move: `${Math.round((safeCrossMarket.realYield10y.after - safeCrossMarket.realYield10y.before) * 100)} bps`,
                          dir: safeCrossMarket.realYield10y.after >= safeCrossMarket.realYield10y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: 'DXY Index',
                          before: safeCrossMarket.dxy.before.toFixed(2),
                          after: safeCrossMarket.dxy.after.toFixed(2),
                          move: `${(((safeCrossMarket.dxy.after - safeCrossMarket.dxy.before) / safeCrossMarket.dxy.before) * 100).toFixed(2)}%`,
                          dir: safeCrossMarket.dxy.after >= safeCrossMarket.dxy.before ? '↑' : '↓',
                          confirms: analysis.usdConfirmation !== 'Conflicting'
                        },
                        {
                          name: 'Gold (XAU)',
                          before: `$${safeCrossMarket.gold.before.toFixed(1)}`,
                          after: `$${safeCrossMarket.gold.after.toFixed(1)}`,
                          move: `${(((safeCrossMarket.gold.after - safeCrossMarket.gold.before) / safeCrossMarket.gold.before) * 100).toFixed(2)}%`,
                          dir: safeCrossMarket.gold.after >= safeCrossMarket.gold.before ? '↑' : '↓',
                          confirms: true
                        },
                        {
                          name: 'Nasdaq 100',
                          before: safeCrossMarket.nasdaq.before.toLocaleString(),
                          after: safeCrossMarket.nasdaq.after.toLocaleString(),
                          move: `${(((safeCrossMarket.nasdaq.after - safeCrossMarket.nasdaq.before) / safeCrossMarket.nasdaq.before) * 100).toFixed(2)}%`,
                          dir: safeCrossMarket.nasdaq.after >= safeCrossMarket.nasdaq.before ? '↑' : '↓',
                          confirms: true
                        },
                        {
                          name: 'US30 (Dow)',
                          before: safeCrossMarket.us30.before.toLocaleString(),
                          after: safeCrossMarket.us30.after.toLocaleString(),
                          move: `${(((safeCrossMarket.us30.after - safeCrossMarket.us30.before) / safeCrossMarket.us30.before) * 100).toFixed(2)}%`,
                          dir: safeCrossMarket.us30.after >= safeCrossMarket.us30.before ? '↑' : '↓',
                          confirms: true
                        }
                      ].map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-2 font-sans font-medium text-white">{row.name}</td>
                          <td className="py-2 px-2 text-right text-slate-400">{row.before}</td>
                          <td className="py-2 px-2 text-right text-white font-semibold">{row.after}</td>
                          <td className="py-2 px-2 text-right text-slate-300">
                            {row.dir} {row.move}
                          </td>
                          <td className="py-2 px-2 text-right">
                            <span className={row.confirms ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                              {row.confirms ? 'Confirmed' : 'Divergence'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* MODAL TAB 4: KRONOS FAN & 14-QUESTION AUDIT */}
          {modalTab === 'kronos' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white flex items-center gap-2 font-mono">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Kronos Probabilistic Trajectory Fan ({event.code === 'GDP' || event.code === 'RETAIL' ? 'US100' : 'XAUUSD'})
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {currVal}{event.unit} · {analysis.impliedRegime}
                  </span>
                </div>
                <KronosTrajectoryCanvas
                  asset={event.code === 'GDP' || event.code === 'RETAIL' ? 'US100' : 'XAUUSD'}
                  currentPrice={event.code === 'GDP' || event.code === 'RETAIL' ? safeCrossMarket.nasdaq.after : safeCrossMarket.gold.after}
                  macroBias={
                    (event.code === 'GDP' || event.code === 'RETAIL'
                      ? analysis.assetBiases.nasdaq
                      : analysis.assetBiases.gold) === 'Bullish'
                      ? 'Bullish'
                      : (event.code === 'GDP' || event.code === 'RETAIL'
                          ? analysis.assetBiases.nasdaq
                          : analysis.assetBiases.gold) === 'Bearish'
                      ? 'Bearish'
                      : 'Neutral'
                  }
                  surpriseDelta={analysis.surpriseDelta}
                  regime={analysis.impliedRegime}
                  compact={true}
                />
              </div>

              <CollapsiblePanel
                title="14-Question Institutional Macro Audit & AI Desk Brief"
                subtitle="Sequential checklist from Expectations → Surprise → Fed → Yields → USD → Invalidation"
                defaultOpen={false}
                headerActions={
                  <button
                    type="button"
                    onClick={onGenerateDeskBrief}
                    disabled={isGeneratingBrief}
                    className="px-2.5 py-1 rounded-lg bg-[#7C4DFF]/20 hover:bg-[#7C4DFF]/30 border border-[#7C4DFF]/40 text-[11px] font-semibold text-white transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
                  >
                    {isGeneratingBrief ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-[#B388FF]" />}
                    <span>{isGeneratingBrief ? 'Synthesizing...' : 'Desk Brief'}</span>
                  </button>
                }
              >
                <div className="space-y-3">
                  {deskBrief && !isGeneratingBrief && (
                    <div className="p-3 rounded-xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/40 text-xs text-slate-100">
                      <MacroAiMarkdownViewer content={deskBrief} />
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {analysis.fourteenQuestions.map((item) => (
                      <div key={item.step} className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-xs font-semibold text-white block">{item.question}</span>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsiblePanel>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="bg-[#0E131F] border-t border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-400">
            Action Bias: <strong className="text-white">{analysis.recommendedAction}</strong> · {analysis.underlyingSignal}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFullWorkbench}
              className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white transition cursor-pointer flex items-center gap-1.5"
            >
              <span>Open Protocol Workbench</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
