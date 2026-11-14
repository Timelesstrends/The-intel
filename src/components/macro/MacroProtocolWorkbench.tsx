import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Shield,
  TrendingUp,
  TrendingDown,
  Clock,
  Activity,
  Target,
  Layers,
  Zap,
  Lock,
  Play,
  RotateCcw,
  Check,
  ChevronRight,
  Compass,
  BookOpen,
  Award
} from 'lucide-react';
import {
  MacroNewsEvent,
  SnapshotAnalysisResult,
  MacroScoreBreakdown,
  MACRO_REGIMES,
  CORE_INDICATOR_GUIDES,
  CONFLICTING_SIGNAL_SCENARIOS,
  MacroRegimeId
} from '../../data/macroProtocolData';
import { KronosRiskAuditor } from '../KronosRiskAuditorModal';
import { getAssetBasePrice } from '../../lib/kronosService';
import { CollapsiblePanel } from '../CollapsiblePanel';
import {
  getSharedMacroState,
  subscribeToSharedMacroState,
  resolveUnifiedAssetDirection,
  SharedMacroState
} from '../../lib/macroBiasStore';
import {
  loadLocalMacroState,
  loadCloudMacroState,
  saveUserMacroState
} from '../../lib/cloudSyncService';

interface MacroProtocolWorkbenchProps {
  activeSubTab: 'protocol' | 'regimes' | 'checklists' | 'suggestions';
  selectedEvent: MacroNewsEvent;
  analysis: SnapshotAnalysisResult;
  customScores: Partial<MacroScoreBreakdown>;
  setCustomScores: React.Dispatch<React.SetStateAction<Partial<MacroScoreBreakdown>>>;
  onLogMacroTrade: (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => void;
  onTriggerTerminalLock?: (minutes: number, reason: string) => void;
}

export const MacroProtocolWorkbench: React.FC<MacroProtocolWorkbenchProps> = ({
  activeSubTab,
  selectedEvent,
  analysis,
  customScores,
  setCustomScores,
  onLogMacroTrade,
  onTriggerTerminalLock
}) => {
  // Phase 15, 16, 18, 19 interactive states
  const [selectedAssetTarget, setSelectedAssetTarget] = useState<
    'XAUUSD' | 'NAS100' | 'US30' | 'EURUSD' | 'GBPUSD' | 'USDJPY' | 'DXY' | 'BTCUSD'
  >('XAUUSD');
  const [sharedMacro, setSharedMacro] = useState<SharedMacroState>(() => getSharedMacroState());

  useEffect(() => {
    return subscribeToSharedMacroState((updated) => {
      setSharedMacro(updated);
    });
  }, []);

  const getUnifiedTargetVerdict = (assetSym: string) => {
    return resolveUnifiedAssetDirection(assetSym, {
      activeRegime: sharedMacro.activeRegime,
      realYieldBps: sharedMacro.realYieldBps,
      us2yChangeBps: sharedMacro.us2yChangeBps,
      dxyPct: sharedMacro.dxyPct,
      goldPct: sharedMacro.goldPct,
      nasdaqPct: sharedMacro.nasdaqPct,
      us30Pct: sharedMacro.us30Pct,
      btcPct: sharedMacro.btcPct,
      eventGoldBias: analysis.assetBiases.gold,
      eventUsdBias: analysis.assetBiases.usd,
      eventNasdaqBias: analysis.assetBiases.nasdaq,
      eventUs30Bias: analysis.assetBiases.us30,
      eventTitle: selectedEvent.shortName || selectedEvent.title
    });
  };
  const [entryModel, setEntryModel] = useState<'Liquidity sweep' | 'Market structure shift' | 'FVG' | 'Break/retest'>('Liquidity sweep');
  const [techChecks, setTechChecks] = useState<Record<string, boolean>>({
    htfLevels: true,
    liquiditySweep: true,
    mss: true,
    fvg: true,
    displacement: true,
    priceAccepting: true
  });
  const [customInvalidationLevel, setCustomInvalidationLevel] = useState<string>('');
  const [isKronosAuditorOpen, setIsKronosAuditorOpen] = useState<boolean>(false);
  const [postReviewChecks, setPostReviewChecks] = useState<Record<string, boolean>>(
    () => loadLocalMacroState().postReviewChecks
  );
  const [postLessonNote, setPostLessonNote] = useState<string>(
    () => loadLocalMacroState().postLessonNote
  );

  // Conflicting Signals Simulator States
  const [simCpiState, setSimCpiState] = useState<'HOT' | 'COOL'>('HOT');
  const [simNfpState, setSimNfpState] = useState<'STRONG' | 'WEAK'>('WEAK');
  const [fedFocusPriority, setFedFocusPriority] = useState<'INFLATION' | 'EMPLOYMENT'>('INFLATION');
  const [positioningExtremePct, setPositioningExtremePct] = useState<number>(82);
  const [positionedDirection, setPositionedDirection] = useState<'DOVISH' | 'HAWKISH'>('DOVISH');
  const [actualFedOutcome, setActualFedOutcome] = useState<'DOVISH' | 'NEUTRAL' | 'HAWKISH'>('NEUTRAL');

  // FOMC Forward Guidance Decoder State
  const [selectedFomcPhrase, setSelectedFomcPhrase] = useState<string>('patient_approach');

  // Pre/Post-Event Checklist & 5-Minute Liquidity Sweep Timer
  const [selectedIndicatorGuide, setSelectedIndicatorGuide] = useState<string>(selectedEvent.code === 'ISM_MFG' ? 'ISM_MFG' : selectedEvent.code);
  const [checklistState, setChecklistState] = useState<Record<string, boolean>>(
    () => loadLocalMacroState().checklistState
  );
  const [fiveMinTimerSeconds, setFiveMinTimerSeconds] = useState<number>(300);
  const [fiveMinTimerRunning, setFiveMinTimerRunning] = useState<boolean>(false);
  const hasHydratedCloudRef = React.useRef<boolean>(false);

  useEffect(() => {
    let mounted = true;
    loadCloudMacroState().then((cloud) => {
      if (!mounted) return;
      if (cloud.checklistState && Object.keys(cloud.checklistState).length > 0) {
        setChecklistState(cloud.checklistState);
      }
      if (cloud.postReviewChecks && Object.keys(cloud.postReviewChecks).length > 0) {
        setPostReviewChecks(cloud.postReviewChecks);
      }
      if (cloud.postLessonNote) {
        setPostLessonNote(cloud.postLessonNote);
      }
      hasHydratedCloudRef.current = true;
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Debounce-save checklist and post-event debrief changes to Firestore & localStorage
  useEffect(() => {
    if (!hasHydratedCloudRef.current) return;
    const handle = setTimeout(() => {
      void saveUserMacroState({
        checklistState,
        postReviewChecks,
        postLessonNote
      });
    }, 500);
    return () => clearTimeout(handle);
  }, [checklistState, postReviewChecks, postLessonNote]);

  // Sync indicator guide when selected event changes
  useEffect(() => {
    const match = CORE_INDICATOR_GUIDES.find((g) => g.code === selectedEvent.code || g.id === selectedEvent.code);
    if (match) setSelectedIndicatorGuide(match.id);
  }, [selectedEvent.code]);

  useEffect(() => {
    if (!fiveMinTimerRunning) return;
    const interval = setInterval(() => {
      setFiveMinTimerSeconds((prev) => {
        if (prev <= 1) {
          setFiveMinTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fiveMinTimerRunning]);

  const toggleChecklist = (key: string) => {
    setChecklistState((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      hasHydratedCloudRef.current = true;
      return next;
    });
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const fomcPhrases: Record<
    string,
    { phrase: string; meaning: string; bias: 'HAWKISH' | 'DOVISH' | 'NEUTRAL'; yieldImpact: string; assetImpact: string }
  > = {
    data_dependent: {
      phrase: '"Data dependent"',
      meaning: 'Fed keeping options open; refuses to pre-commit to the next meeting.',
      bias: 'NEUTRAL',
      yieldImpact: '2Y yield becomes hyper-sensitive to the next CPI and NFP prints.',
      assetImpact: 'Two-way volatility; trade incoming data surprises rather than passive trends.'
    },
    restrictive_extended: {
      phrase: '"Restrictive for an extended period"',
      meaning: 'Hawkish hold; Fed pushing back against premature rate cuts.',
      bias: 'HAWKISH',
      yieldImpact: '2Y & 10Y Real Yields rise (+6 to +12 bps); cuts priced out.',
      assetImpact: 'USD ↑ · Gold ↓ · Nasdaq valuation compression ↓'
    },
    appropriately_restrictive: {
      phrase: '"Appropriately restrictive"',
      meaning: 'Policy rate is at peak; next move is likely a cut once data allows.',
      bias: 'DOVISH',
      yieldImpact: 'Caps 2Y Treasury yield upside; supports bull steepening.',
      assetImpact: 'USD capped · Gold & Nasdaq supported on dips ↑'
    },
    patient_approach: {
      phrase: '"Patient approach to adjustments"',
      meaning: 'No rush to cut at consecutive meetings; gradual quarterly pace.',
      bias: 'HAWKISH',
      yieldImpact: 'Front-end yields firm up if market had priced back-to-back cuts.',
      assetImpact: 'Mildly bullish USD if market was overly dovish.'
    },
    qt_taper: {
      phrase: '"Slowing the pace of balance sheet runoff (QT Taper)"',
      meaning: 'Dovish liquidity signal: Fed reducing Treasury redemptions to protect reserves.',
      bias: 'DOVISH',
      yieldImpact: '10Y nominal & real yields ease lower (-5 to -8 bps).',
      assetImpact: 'Tailwind for Gold (XAUUSD) and Nasdaq (US100) ↑'
    }
  };

  // ============================================================================
  // VIEW 1: 19-PHASE MACRO EVENT PROTOCOL WORKBENCH (Pages 44–69)
  // ============================================================================
  if (activeSubTab === 'protocol') {
    const scoreKeys: { key: keyof MacroScoreBreakdown; label: string; hint: string }[] = [
      { key: 'inflation', label: '1. Inflation Trajectory', hint: '-2 Hot/Sticky → +2 Cooling toward 2%' },
      { key: 'growth', label: '2. Economic Growth', hint: '-2 Contracting → +2 Healthy Expansion' },
      { key: 'employment', label: '3. Employment Quality', hint: '-2 Collapsing/Overheating → +2 Gradual Soft Landing' },
      { key: 'fed', label: '4. Fed Policy Posture', hint: '-2 Hawkish → +2 Dovish Easing' },
      { key: 'rateExpectations', label: '5. Rate Expectations Repricing', hint: '-2 Cuts Priced Out → +2 Cuts Priced In' },
      { key: 'yield2y', label: '6. 2Y Treasury Yield', hint: '-2 Surging → +2 Falling' },
      { key: 'yield10y', label: '7. 10Y Treasury Yield', hint: '-2 Surging → +2 Falling' },
      { key: 'realYields', label: '8. 10Y Real Yields (TIPS)', hint: '-2 Rising (Headwind) → +2 Falling (Tailwind)' },
      { key: 'usd', label: '9. USD (DXY) Confirmation', hint: '-2 Strengthening → +2 Weakening' },
      { key: 'technicalStructure', label: '10. Technical + Liquidity Structure', hint: '-2 Bearish MSS/FVG → +2 Bullish Sweep & MSS' }
    ];

    return (
      <div className="space-y-4">
        {/* Protocol Header Banner */}
        <div className="bg-[#0E131F] border border-white/10 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Macro Transmission Engine</span>
              <span>·</span>
              <span className="text-emerald-400 font-medium">Auto-Populated from {selectedEvent.shortName}</span>
            </div>
            <h2 className="text-base font-bold text-white mt-0.5">
              Institutional Macro Event Protocol
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              «What is the market expecting → what actually happened → what changed → how should the market reprice → where are the opportunities and risks?»
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCustomScores({})}
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 transition cursor-pointer whitespace-nowrap"
            >
              Reset Score Overrides
            </button>
          </div>
        </div>

        {/* Macro Transmission & Cross-Market Flow */}
        <CollapsiblePanel
          title="Macro Transmission & Spillover Chain"
          subtitle="Release, Sub-Components & Cross-Market Flow"
          summary={`${selectedEvent.shortName} · Fed: ${analysis.fedBias} · ${analysis.crossMarketConfirmation}`}
          defaultOpen={false}
          icon={<Layers className="w-4 h-4 text-[#B388FF]" />}
        >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Catalyst & Expectations */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white">Catalyst, Regime & Priced Expectations</span>
              <span className="text-[11px] sm:text-xs font-mono text-slate-400 shrink-0">{selectedEvent.date} · {selectedEvent.releaseTime}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Catalyst</span>
                <span className="font-mono font-semibold text-white block mt-0.5">{selectedEvent.shortName}</span>
                <span className="text-[11px] text-amber-400 block mt-0.5">{selectedEvent.importance} · {selectedEvent.category}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Pre-Event Trend</span>
                <span className="font-mono font-semibold text-white block mt-0.5">{selectedEvent.threeMonthTrend}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Regime: {MACRO_REGIMES[analysis.impliedRegime].id}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Consensus Priced In</span>
                <span className="font-mono font-semibold text-white block mt-0.5 tabular-nums">
                  Fcst: {selectedEvent.forecast}{selectedEvent.unit}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5 tabular-nums">
                  Cut Prob: {selectedEvent.marketPositioning.fedCutProbBefore}%
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed bg-black/20 p-2.5 rounded-lg border border-white/5">
              <strong className="text-white">Pre-Event Positioning Skew:</strong> {selectedEvent.marketPositioning.skewDescription}
            </p>
          </div>

          {/* Release & Components */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white">Release Surprise, Components & Fed Reaction</span>
              <span className="text-[11px] sm:text-xs font-mono text-emerald-400 tabular-nums shrink-0">
                Surprise: {analysis.surpriseDelta >= 0 ? '+' : ''}{analysis.surpriseDelta}{selectedEvent.unit} ({analysis.surpriseMagnitude})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Underlying Signal</span>
                <span className="font-semibold text-white block mt-0.5">{analysis.underlyingSignal}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5 break-words">Verdict: {analysis.headlineVsComponentsVerdict.replace(/_/g, ' ')}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Fed Reaction Function</span>
                <span className="font-semibold text-white block mt-0.5">{analysis.fedBias}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Changes Fed Path: {analysis.materiallyChangesFedPath}</span>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed bg-black/20 p-2.5 rounded-lg border border-white/5">
              <strong className="text-white">Component Driver:</strong> {analysis.componentSurpriseDriver}
            </p>
          </div>

          {/* Cross-Market Confirmation */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white">Yield, USD & Cross-Market Confirmation</span>
              <span className="text-[11px] sm:text-xs font-mono text-slate-300 shrink-0">{analysis.crossMarketConfirmation}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Treasury Yields</span>
                <span className="font-semibold text-white block mt-0.5">{analysis.treasuryConfirmation}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Curve: {analysis.yieldCurveState}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">USD (DXY)</span>
                <span className="font-semibold text-white block mt-0.5">{analysis.usdConfirmation}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Bias: {analysis.assetBiases.usd}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 block text-[11px]">Gold & Nasdaq</span>
                <span className="font-semibold text-white block mt-0.5">Gold: {analysis.assetBiases.gold}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">NDX: {analysis.assetBiases.nasdaq}</span>
              </div>
            </div>
          </div>

          {/* Second-Order Spillovers */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white">Second-Order Effects & Reaction Check</span>
              <span className="text-[11px] sm:text-xs font-mono text-slate-300 shrink-0">{analysis.marketReactionVsFundamental}</span>
            </div>
            <div className="space-y-1.5">
              {analysis.secondOrderChain.slice(0, 4).map((step, i) => (
                <div key={i} className="text-xs text-slate-300 flex items-start gap-2">
                  <span className="font-mono text-slate-500 shrink-0">{i + 1}.</span>
                  <span className="leading-snug">{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </CollapsiblePanel>

        {/* Technical Execution & Hard-Stop Invalidation Workbench */}
        <CollapsiblePanel
          title="Technical Execution & Invalidation"
          subtitle="Chart Structure & Hard-Stop Gate"
          summary={`Target: ${selectedAssetTarget} · Model: ${entryModel}`}
          defaultOpen={true}
          icon={<Target className="w-4 h-4 text-emerald-400" />}
        >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Technical + Liquidity Analysis */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <span className="text-xs font-semibold text-white block">Technical & Liquidity Confluence</span>
                <span className="text-[11px] text-slate-400">Only after completing macro analysis should you move to the chart.</span>
              </div>
              <select
                value={selectedAssetTarget}
                onChange={(e) => setSelectedAssetTarget(e.target.value as any)}
                className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white w-full sm:w-auto"
              >
                <option value="XAUUSD">XAUUSD (Gold)</option>
                <option value="NAS100">NAS100 (Nasdaq)</option>
                <option value="US30">US30 (Dow Jones)</option>
                <option value="EURUSD">EURUSD (EUR/USD)</option>
                <option value="GBPUSD">GBPUSD (GBP/USD)</option>
                <option value="USDJPY">USDJPY (USD/JPY)</option>
                <option value="DXY">DXY (Dollar Index)</option>
                <option value="BTCUSD">BTCUSD (Bitcoin)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { key: 'htfLevels', label: 'Major PDH/PDL & HTF levels mapped' },
                { key: 'liquiditySweep', label: 'Initial 5m liquidity sweep completed' },
                { key: 'mss', label: 'Market Structure Shift (MSS) confirmed' },
                { key: 'fvg', label: 'Fair Value Gap (FVG) / displacement present' },
                { key: 'displacement', label: 'Real Yield & DXY align with candle body' },
                { key: 'priceAccepting', label: 'Price accepting new fundamental level' }
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTechChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`p-2.5 rounded-lg border text-left text-xs flex items-start gap-2 transition cursor-pointer ${
                    techChecks[item.key]
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                      : 'bg-black/20 border-white/5 text-slate-400'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${techChecks[item.key] ? 'text-emerald-400' : 'text-slate-600'}`} />
                  <span className="leading-snug">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-1">
              <span className="text-[11px] text-slate-400 block mb-1.5">Select Entry Model:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(['Liquidity sweep', 'Market structure shift', 'FVG', 'Break/retest'] as const).map((model) => (
                  <button
                    key={model}
                    type="button"
                    onClick={() => setEntryModel(model)}
                    className={`px-2.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border transition cursor-pointer whitespace-nowrap truncate ${
                      entryModel === model
                        ? 'bg-[#7C4DFF] border-[#7C4DFF] text-white'
                        : 'bg-black/30 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {model}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Trade Invalidation */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white block">Trade Invalidation ("What Would Prove Me Wrong?")</span>
              <span className="text-[11px] text-amber-400">«If the market invalidates the thesis: Exit. Reassess. Do not defend the trade.»</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 font-medium">Yield Invalidation: </span>
                <span className="text-slate-200">{analysis.invalidationCriteria.yields}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 font-medium">USD Invalidation: </span>
                <span className="text-slate-200">{analysis.invalidationCriteria.usd}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                <span className="text-slate-400 font-medium">Technical Invalidation: </span>
                <span className="text-slate-200">{analysis.invalidationCriteria.technical}</span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Optional custom hard stop price level (e.g. 2652.00)..."
                  value={customInvalidationLevel}
                  onChange={(e) => setCustomInvalidationLevel(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#7C4DFF]"
                />
                <button
                  type="button"
                  onClick={() => setIsKronosAuditorOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-300 text-[11px] font-mono font-bold whitespace-nowrap flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer"
                  title="Run Kronos Monte Carlo noise cone audit on this hard stop level"
                >
                  <Shield className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Audit SL Noise</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        </CollapsiblePanel>

        {/* Final Macro Score Interactive 10-Factor Matrix */}
        <CollapsiblePanel
          title="Institutional Macro Score Matrix"
          subtitle="Weighted Conviction Scoring (-2 to +2)"
          summary={`Total: ${analysis.totalScore >= 0 ? `+${analysis.totalScore}` : analysis.totalScore}/20 · ${analysis.scoreInterpretation}`}
          defaultOpen={true}
          icon={<Activity className="w-4 h-4 text-[#B388FF]" />}
        >
        <div className="bg-black/25 border border-white/5 rounded-xl p-3.5 sm:p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/10 pb-3">
            <div>
              <span className="text-xs font-semibold text-white block">
                Macro Conviction Matrix (-2 to +2 per Factor · Total / 20)
              </span>
              <span className="text-[11px] text-slate-400">
                Auto-scored from {selectedEvent.shortName} & Cross-Market Yields. Click any score (-2 to +2) to override.
              </span>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3 bg-black/25 sm:bg-transparent p-2.5 sm:p-0 rounded-lg border border-white/5 sm:border-0">
              <div className="text-left sm:text-right">
                <span className="text-[11px] text-slate-400 block">Total Macro Score</span>
                <span
                  className={`text-base sm:text-lg font-mono font-bold tabular-nums ${
                    analysis.totalScore >= 5
                      ? 'text-emerald-400'
                      : analysis.totalScore <= -5
                      ? 'text-red-400'
                      : 'text-amber-400'
                  }`}
                >
                  {analysis.totalScore >= 0 ? `+${analysis.totalScore}` : analysis.totalScore} / 20
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-medium text-white">
                {analysis.scoreInterpretation}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {scoreKeys.map((item) => {
              const currentVal = analysis.defaultMacroScores[item.key];
              return (
                <div
                  key={item.key}
                  className="p-2.5 rounded-lg bg-black/30 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-white block">{item.label}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{item.hint}</span>
                  </div>
                  <div className="grid grid-cols-5 sm:flex items-center gap-1 shrink-0 w-full sm:w-auto">
                    {([-2, -1, 0, 1, 2] as const).map((val) => {
                      const active = currentVal === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCustomScores((prev) => ({ ...prev, [item.key]: val }))}
                          className={`h-7 sm:w-7 rounded font-mono text-xs font-semibold transition cursor-pointer tabular-nums ${
                            active
                              ? val > 0
                                ? 'bg-emerald-500 text-slate-950'
                                : val < 0
                                ? 'bg-red-500 text-white'
                                : 'bg-slate-600 text-white'
                              : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {val > 0 ? `+${val}` : val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </CollapsiblePanel>

        {/* Final Decision & Post-Event Review */}
        <CollapsiblePanel
          title="Execution Decision & Post-Event Debrief"
          subtitle="Journal Export & Review"
          summary={`Confidence: ${analysis.confidencePercent}% · ${analysis.recommendedAction} (${selectedAssetTarget})`}
          defaultOpen={false}
          icon={<Award className="w-4 h-4 text-amber-400" />}
        >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Final Decision */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white">Final Institutional Decision</span>
              <span className="text-xs font-mono text-emerald-400 tabular-nums shrink-0">
                Confidence: {analysis.confidencePercent}%
              </span>
            </div>
            <div className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <div><strong className="text-white">The data tells me:</strong> {selectedEvent.shortName} printed {analysis.effectiveActual}{selectedEvent.unit} ({analysis.surpriseMagnitude} surprise), signaling {analysis.underlyingSignal.toLowerCase()} conditions.</div>
              <div><strong className="text-white">The Fed is likely to:</strong> Shift posture to {analysis.fedBias}.</div>
              <div><strong className="text-white">Yields & USD are likely to:</strong> Treasury confirmation is {analysis.treasuryConfirmation}; USD bias is {analysis.assetBiases.usd}.</div>
              <div><strong className="text-white">Gold, Nasdaq & US30:</strong> Gold ({analysis.assetBiases.gold}) · Nasdaq ({analysis.assetBiases.nasdaq}) · US30 ({analysis.assetBiases.us30}).</div>
            </div>
            <div className="pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-white/10">
              <div className="text-xs">
                <span className="text-slate-400">Protocol Action: </span>
                <span className="font-mono font-bold text-white uppercase">{analysis.recommendedAction} ({selectedAssetTarget})</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const unified = getUnifiedTargetVerdict(selectedAssetTarget);
                  const dir: 'Buy' | 'Sell' = unified.direction === 'Buy' ? 'Buy' : 'Sell';
                  onLogMacroTrade({
                    asset: selectedAssetTarget,
                    direction: dir,
                    riskReward: '1:2.5',
                    notes: `[Macro Protocol] Event: ${selectedEvent.shortName} (${analysis.effectiveActual}${selectedEvent.unit} vs ${selectedEvent.forecast}${selectedEvent.unit}). Score: ${analysis.totalScore}/20 (${analysis.fedBias}). Target Bias: ${unified.macroBias} (${unified.direction}). Entry Model: ${entryModel}. Invalidation: ${customInvalidationLevel || analysis.invalidationCriteria.yields}`
                  });
                }}
                className="w-full sm:w-auto px-3.5 py-2 rounded-lg bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap text-center"
              >
                Log Setup to Trade Journal
              </button>
            </div>
          </div>

          {/* Post-Event Review */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="border-b border-white/10 pb-2">
              <span className="text-xs font-semibold text-white block">Post-Event Review & Debrief</span>
              <span className="text-[11px] text-slate-400">Complete after the 15–30 minute fundamental repricing wave settles.</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {[
                { key: 'thesisCorrect', label: 'Initial macro thesis accurate' },
                { key: 'reactionLogical', label: 'Market reaction logical' },
                { key: 'yieldsConfirmed', label: '2Y & Real Yields confirmed' },
                { key: 'usdConfirmed', label: 'DXY confirmed move' },
                { key: 'liquiditySweepOccurred', label: 'Liquidity sweep occurred first' },
                { key: 'waitedFiveMins', label: 'Waited 2–5 min before entry' }
              ].map((chk) => (
                <button
                  key={chk.key}
                  type="button"
                  onClick={() => setPostReviewChecks((p) => ({ ...p, [chk.key]: !p[chk.key] }))}
                  className={`p-2.5 rounded-lg border text-left text-xs flex items-start gap-2 transition cursor-pointer ${
                    postReviewChecks[chk.key]
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                      : 'bg-black/20 border-white/5 text-slate-400'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${postReviewChecks[chk.key] ? 'text-emerald-400' : 'text-slate-600'}`} />
                  <span className="leading-snug">{chk.label}</span>
                </button>
              ))}
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Most Important Lesson From This Event:</label>
              <input
                type="text"
                value={postLessonNote}
                onChange={(e) => setPostLessonNote(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C4DFF]"
              />
            </div>
          </div>
        </div>
        </CollapsiblePanel>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: MACRO REGIMES, CONFLICTING SIGNALS & POSITIONING LAB (Pages 5, 11, 71–74)
  // ============================================================================
  if (activeSubTab === 'regimes') {
    const activeConflictScenario =
      CONFLICTING_SIGNAL_SCENARIOS.find((s) => s.cpiState === simCpiState && s.nfpState === simNfpState) ||
      CONFLICTING_SIGNAL_SCENARIOS[0];

    const activePhrase = fomcPhrases[selectedFomcPhrase] || fomcPhrases.patient_approach;

    return (
      <div className="space-y-4">
        {/* 4 Macroeconomic Regimes Grid */}
        <CollapsiblePanel
          title="Macroeconomic Regimes Matrix"
          subtitle="Growth vs. Inflation Classification"
          summary={`Active Implied: ${MACRO_REGIMES[analysis.impliedRegime].name}`}
          defaultOpen={false}
          icon={<Compass className="w-4 h-4 text-[#B388FF]" />}
        >
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(Object.keys(MACRO_REGIMES) as MacroRegimeId[]).map((rKey) => {
              const reg = MACRO_REGIMES[rKey];
              const isCurrent = analysis.impliedRegime === rKey;
              return (
                <div
                  key={reg.id}
                  className={`p-3.5 rounded-xl border transition ${
                    isCurrent
                      ? 'bg-[#171E30] border-[#7C4DFF]'
                      : 'bg-black/30 border-white/10'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="text-xs font-bold text-white">{reg.name}</span>
                    <span className="text-[11px] font-mono text-slate-300 shrink-0">
                      Growth {reg.growthDirection === 'UP' ? '↑' : '↓'} · Inflation {reg.inflationDirection === 'UP' ? '↑' : '↓'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{reg.summary}</p>
                  <div className="mt-2 pt-2 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[11px] text-emerald-400 font-medium block">BEST FOR:</span>
                      <span className="text-slate-200">{reg.bestFor.join(', ')}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-red-400 font-medium block">AVOID:</span>
                      <span className="text-slate-300">{reg.avoid.join(', ')}</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 leading-relaxed">
                    <strong className="text-slate-200">Fed & Strategy:</strong> {reg.fedPosture} — {reg.tradingApproach}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </CollapsiblePanel>

        {/* Interactive Conflicting Signals Resolver */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="border-b border-white/10 pb-2">
              <span className="text-xs text-slate-400">Cross-Asset Divergence Engine</span>
              <h3 className="text-sm font-bold text-white">Interactive Conflicting Signals Matrix (CPI × NFP)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulate what happens when Inflation (CPI/PCE) and Labor (NFP) send conflicting or reinforcing signals.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-slate-400 block mb-1">1. Inflation Signal (CPI / PCE)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['HOT', 'COOL'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSimCpiState(st)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        simCpiState === st
                          ? st === 'HOT'
                            ? 'bg-red-500/20 border-red-500 text-red-300'
                            : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-black/30 border-white/10 text-slate-400'
                      }`}
                    >
                      {st} CPI {st === 'HOT' ? '↑' : '↓'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 block mb-1">2. Labor Signal (NFP / Employment)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['STRONG', 'WEAK'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSimNfpState(st)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        simNfpState === st
                          ? st === 'STRONG'
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-black/30 border-white/10 text-slate-400'
                      }`}
                    >
                      {st} NFP {st === 'STRONG' ? '↑' : '↓'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-bold text-white">{activeConflictScenario.title}</span>
                <span className="text-xs font-mono text-amber-400 shrink-0">{activeConflictScenario.regimeDiagnosis}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeConflictScenario.fedDilemma}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                <div className="p-2.5 rounded bg-white/5">
                  <span className="text-slate-400 block text-[11px]">Yields</span>
                  <span className="font-mono font-semibold text-white">{activeConflictScenario.marketReactions.yields.direction}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{activeConflictScenario.marketReactions.yields.note}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5">
                  <span className="text-slate-400 block text-[11px]">USD (DXY)</span>
                  <span className="font-mono font-semibold text-white">{activeConflictScenario.marketReactions.usd.direction}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{activeConflictScenario.marketReactions.usd.note}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5">
                  <span className="text-slate-400 block text-[11px]">Gold (XAUUSD)</span>
                  <span className="font-mono font-semibold text-emerald-400">{activeConflictScenario.marketReactions.gold.direction}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{activeConflictScenario.marketReactions.gold.note}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5">
                  <span className="text-slate-400 block text-[11px]">Nasdaq (US100)</span>
                  <span className="font-mono font-semibold text-white">{activeConflictScenario.marketReactions.nasdaq.direction}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{activeConflictScenario.marketReactions.nasdaq.note}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5 sm:col-span-2">
                  <span className="text-slate-400 block text-[11px]">Institutional Playbook</span>
                  <span className="font-medium text-white leading-snug block mt-0.5">{activeConflictScenario.bestTradeSetup}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Positioning Extremes Squeeze Simulator & FOMC Forward Guidance Decoder */}
          <div className="space-y-3">
            {/* Positioning Extremes */}
            <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div>
                  <span className="text-xs text-slate-400">Crowded Positioning & Squeeze Risk</span>
                  <h3 className="text-sm font-bold text-white">Positioning Extremes & Squeeze Calculator</h3>
                </div>
                <span className="text-xs font-mono text-white tabular-nums shrink-0">{positioningExtremePct}% Skew</span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <span className="text-slate-400">Pre-Event Crowd Positioning (% One-Way):</span>
                  <div className="grid grid-cols-2 sm:flex gap-1.5">
                    {(['DOVISH', 'HAWKISH'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setPositionedDirection(dir)}
                        className={`px-2.5 py-1.5 sm:py-1 rounded text-xs font-medium cursor-pointer text-center ${
                          positionedDirection === dir ? 'bg-[#7C4DFF] text-white' : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        Crowd {dir}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  min={50}
                  max={95}
                  value={positioningExtremePct}
                  onChange={(e) => setPositioningExtremePct(Number(e.target.value))}
                  className="w-full accent-[#7C4DFF]"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-1">
                  <span className="text-slate-400">Actual Release / Fed Outcome:</span>
                  <div className="grid grid-cols-3 sm:flex gap-1.5">
                    {(['DOVISH', 'NEUTRAL', 'HAWKISH'] as const).map((out) => (
                      <button
                        key={out}
                        type="button"
                        onClick={() => setActualFedOutcome(out)}
                        className={`px-2.5 py-1.5 sm:py-1 rounded text-xs font-medium cursor-pointer text-center ${
                          actualFedOutcome === out ? 'bg-emerald-500 text-slate-950 font-semibold' : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {out}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs text-slate-200 mt-2 leading-relaxed">
                  {positionedDirection === 'DOVISH' && actualFedOutcome === 'DOVISH' && (
                    <span><strong className="text-amber-400">Small Rally / Buy-the-Rumor Sell-the-Fact:</strong> {positioningExtremePct}% already bought the dovish outcome. Upside is muted because expectations were already priced in.</span>
                  )}
                  {positionedDirection === 'DOVISH' && actualFedOutcome === 'NEUTRAL' && (
                    <span><strong className="text-red-400">Disappointment Sell-Off:</strong> When {positioningExtremePct}% expect a Dovish Fed, even a Neutral outcome forces long liquidations (Gold & Nasdaq drop, USD rises).</span>
                  )}
                  {positionedDirection === 'DOVISH' && actualFedOutcome === 'HAWKISH' && (
                    <span><strong className="text-red-400">Violent Positioning Unwind / Crash:</strong> {positioningExtremePct}% caught offside! Massive USD short-squeeze and rapid liquidation in Gold & Nasdaq.</span>
                  )}
                  {positionedDirection === 'HAWKISH' && actualFedOutcome === 'HAWKISH' && (
                    <span><strong className="text-amber-400">Muted Follow-Through:</strong> {positioningExtremePct}% were already long USD / short Gold. Minimal incremental move.</span>
                  )}
                  {positionedDirection === 'HAWKISH' && actualFedOutcome === 'NEUTRAL' && (
                    <span><strong className="text-emerald-400">Relief Rally:</strong> Less hawkish than feared! A "bad" number that is less bad than feared is BULLISH for Gold and Nasdaq.</span>
                  )}
                  {positionedDirection === 'HAWKISH' && actualFedOutcome === 'DOVISH' && (
                    <span><strong className="text-emerald-400">Massive Risk-On Short Squeeze:</strong> {positioningExtremePct}% hawkish crowd trapped; explosive rally in Gold (XAUUSD) and Nasdaq (US100).</span>
                  )}
                </div>
              </div>
            </div>

            {/* FOMC Forward Guidance Decoder */}
            <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-2.5">
              <span className="text-xs font-bold text-white block">FOMC Forward Guidance & Balance Sheet Decoder</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(fomcPhrases).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedFomcPhrase(key)}
                    className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-xs border transition cursor-pointer text-left ${
                      selectedFomcPhrase === key
                        ? 'bg-[#7C4DFF] border-[#7C4DFF] text-white font-medium'
                        : 'bg-black/30 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.phrase}
                  </button>
                ))}
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs space-y-1 leading-relaxed">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{activePhrase.phrase}</span>
                  <span className="font-mono text-emerald-400 shrink-0">{activePhrase.bias}</span>
                </div>
                <p className="text-slate-300">{activePhrase.meaning}</p>
                <p className="text-slate-400"><strong className="text-slate-200">Yield & Asset Impact:</strong> {activePhrase.yieldImpact} → {activePhrase.assetImpact}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 3: PRE/POST-EVENT GUARD & INDICATOR CHECKLISTS (Pages 33–42, 74–77)
  // ============================================================================
  if (activeSubTab === 'checklists') {
    const activeGuide =
      CORE_INDICATOR_GUIDES.find((g) => g.id === selectedIndicatorGuide) || CORE_INDICATOR_GUIDES[0];

    return (
      <div className="space-y-4">
        {/* Live 5-Minute Anti-Whipsaw / Liquidity Grab Guard */}
        <div className="bg-[#0E131F] border border-amber-500/30 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Execution Rule · Mandatory 5-Minute Post-Release Stand-Down</span>
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
              "The First Move Is Often WRONG (Liquidity Grab). The Second Move (15–30 min) Is Often RIGHT (Fundamental Repricing)."
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              In the first 5 minutes after {selectedEvent.shortName}, algorithmic stop-hunts and spread widening dominate. Wait for 2Y/10Y Real Yields and DXY to confirm before executing.
            </p>
          </div>

          <div className="w-full lg:w-auto flex flex-wrap items-center justify-between sm:justify-start gap-2.5 shrink-0 bg-black/40 border border-white/10 p-3 rounded-xl">
            <div className="text-left sm:text-right">
              <span className="text-[10px] font-mono text-slate-400 block">ANTI-WHIPSAW TIMER</span>
              <span className="text-xl font-mono font-bold text-amber-400 tabular-nums">
                {formatTimer(fiveMinTimerSeconds)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFiveMinTimerRunning((r) => !r)}
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer whitespace-nowrap"
              >
                {fiveMinTimerRunning ? 'Pause' : 'Start 5m Guard'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFiveMinTimerRunning(false);
                  setFiveMinTimerSeconds(300);
                }}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition cursor-pointer"
                title="Reset 5-Minute Timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              {onTriggerTerminalLock && (
                <button
                  type="button"
                  onClick={() =>
                    onTriggerTerminalLock(
                      5,
                      `Macro News First-5-Minute Liquidity Sweep Lockout for ${selectedEvent.shortName}`
                    )
                  }
                  className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  Lock MT4/MT5 (5m)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 24H Before / 1H Before / Immediately After Release Checklists */}
        <CollapsiblePanel
          title="24H / 1H / Post-Release Execution Checklists"
          subtitle="Session Readiness & Execution Discipline"
          summary={`${Object.values(checklistState).filter(Boolean).length} checks completed`}
          defaultOpen={true}
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />}
        >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: '24h',
              title: '24 Hours Before Release',
              sub: 'Preparation & Macro Context',
              items: [
                'Record consensus forecast & previous reading',
                'Check 3-month indicator trend (Cooling vs Hot)',
                'Check CME FedWatch rate cut/hike probabilities',
                'Check 2Y, 10Y, and 10Y TIPS Real Yield trend',
                'Assess DXY & Gold positioning extremes',
                'Define what constitutes a Surprise vs In-Line'
              ]
            },
            {
              id: '1h',
              title: '1 Hour Before Release',
              sub: 'Risk & Positioning Check',
              items: [
                'Compare 2Y & 10Y yields NOW vs 24h ago (Whisper drift)',
                'Check if pre-release positioning has shifted',
                'Scan for Fed speaker commentary or geopolitical leaks',
                'Map PDH/PDL and session liquidity pools on chart',
                'Reduce open risk or flatten vulnerable positions'
              ]
            },
            {
              id: 'post',
              title: 'Immediately After Release',
              sub: 'Post-Release Execution',
              items: [
                "DON'T TRADE FOR 2–5 MINUTES (Avoid algos/spreads)",
                'Read the FULL report & sub-components (not just headline)',
                'Check prior month revisions (especially on NFP/Retail)',
                'Confirm 2Y & 10Y Real Yield reaction direction',
                'Confirm USD (DXY) reaction agrees with yields',
                'Wait for liquidity sweep + MSS before entering'
              ]
            }
          ].map((col) => (
            <div key={col.id} className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-2.5">
              <div className="border-b border-white/10 pb-2">
                <span className="text-[11px] text-slate-400 block">{col.sub}</span>
                <h4 className="text-xs font-bold text-white">{col.title}</h4>
              </div>
              <div className="space-y-1.5">
                {col.items.map((item, idx) => {
                  const k = `${col.id}_${idx}`;
                  const checked = Boolean(checklistState[k]);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleChecklist(k)}
                      className={`w-full p-2.5 rounded-lg border text-left text-xs flex items-start gap-2 transition cursor-pointer ${
                        checked
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                          : 'bg-black/20 border-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Check className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${checked ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span className="leading-snug">{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        </CollapsiblePanel>

        {/* Core Economic Indicator Encyclopedia & Checklists */}
        <CollapsiblePanel
          title="Core Economic Indicators & Deep Analysis Checklists"
          subtitle="Indicator Playbooks & Forensics"
          summary={`Selected Guide: ${activeGuide.code} — ${activeGuide.title}`}
          defaultOpen={false}
          icon={<BookOpen className="w-4 h-4 text-[#B388FF]" />}
        >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
            {CORE_INDICATOR_GUIDES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedIndicatorGuide(g.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
                  selectedIndicatorGuide === g.id
                    ? 'bg-[#7C4DFF] border-[#7C4DFF] text-white'
                    : 'bg-black/30 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {g.code}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3 text-xs">
              <div>
                <h4 className="text-sm font-bold text-white">{activeGuide.title}</h4>
                <p className="text-slate-400 mt-0.5">Also Called: {activeGuide.alsoCalled} · Derived Via: {activeGuide.derivedVia}</p>
              </div>
              <div className="p-3 rounded-lg bg-black/30 border border-white/5 space-y-1.5 leading-relaxed">
                <div><strong className="text-white">Why Traders Care:</strong> <span className="text-slate-300">{activeGuide.whyTradersCare}</span></div>
                <div><strong className="text-emerald-400">Hot / Beat Chain:</strong> <span className="font-mono text-slate-200">{activeGuide.tradingRelationshipHot}</span></div>
                <div><strong className="text-sky-400">Cool / Miss Chain:</strong> <span className="font-mono text-slate-200">{activeGuide.tradingRelationshipCool}</span></div>
              </div>
              <div className="p-3 rounded-lg bg-[#7C4DFF]/10 border border-[#7C4DFF]/30">
                <span className="text-[11px] font-mono text-[#B388FF] block">THE KEY QUESTION THAT CONNECTS EVERYTHING</span>
                <p className="text-xs font-semibold text-white mt-0.5">«{activeGuide.keyQuestion}»</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-semibold text-white block">Critical Sub-Components to Watch:</span>
                {activeGuide.watchComponents.map((w, i) => (
                  <div key={i} className="text-slate-300 flex items-start gap-2">
                    <span className="text-emerald-400 shrink-0">·</span>
                    <span className="leading-snug">{w}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {activeGuide.checklistQuestions.map((sec, sIdx) => (
                <div key={sIdx} className="p-3 rounded-lg bg-black/30 border border-white/5 space-y-2">
                  <span className="text-xs font-semibold text-white block">{sec.section || 'Indicator Checklist'}</span>
                  <div className="space-y-1.5">
                    {sec.items.map((q, qIdx) => {
                      const cKey = `guide_${activeGuide.id}_${sIdx}_${qIdx}`;
                      const isDone = Boolean(checklistState[cKey]);
                      return (
                        <button
                          key={cKey}
                          type="button"
                          onClick={() => toggleChecklist(cKey)}
                          className={`w-full p-2.5 rounded-lg border text-left text-xs flex items-start gap-2 transition cursor-pointer ${
                            isDone
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                              : 'bg-black/20 border-white/5 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Check className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${isDone ? 'text-emerald-400' : 'text-slate-600'}`} />
                          <span className="leading-snug">{q}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </CollapsiblePanel>
      </div>
    );
  }

  // ============================================================================
  // VIEW 4: PRO TRADER SUGGESTIONS & INSTITUTIONAL EDGE LAB ("More Suggestions")
  // ============================================================================
  return (
    <div className="space-y-4">
      <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-2">
        <span className="text-xs text-emerald-400 font-medium">Institutional Macro Architecture · Pro Recommendations</span>
        <h3 className="text-sm sm:text-base font-bold text-white">
          6 High-Edge Additions Built & Recommended for News Event Traders
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Beyond the core Economic Calendar and Snapshot Breakdown, here are 6 high-impact institutional capabilities integrated into your daily news trading workflow:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          {
            num: '01. Pre- & Post-Release Automated MT4/MT5 Execution Lockout',
            tag: 'Integrated with PsycheTrade Guard',
            problem: 'Execution Rule: "DON’T TRADE FOR 2–5 MINUTES. The first move is often WRONG (liquidity grab)." Yet retail traders impulsively chase the 1-minute spike.',
            solution: 'Link the Economic Calendar countdown directly to your PsycheTrade MT4/MT5 Guard so execution is physically locked from T-1 min until T+5 min after Critical (CPI/NFP/FOMC) releases, unlocking only after you check off 2Y Yield + DXY confirmation.',
            actionLabel: 'Activate 5-Min News Guard Now',
            onAction: () =>
              onTriggerTerminalLock &&
              onTriggerTerminalLock(5, `Automated 5-Minute Liquidity Grab Shield for ${selectedEvent.shortName}`)
          },
          {
            num: '02. 10Y Real Yield (TIPS) vs. Gold Correlation & Divergence Radar',
            tag: 'Real-Yield Bridge',
            problem: 'Traders watch nominal 10Y yields, but Gold has a -0.8 inverse correlation with 10Y Real Yields (Nominal Yield minus Inflation Expectations) — except when central bank buying or geopolitical risk overrides it.',
            solution: 'Track live 10Y TIPS Real Yields alongside Gold (XAUUSD) in the top telemetry strip. When Gold rallies despite rising Real Yields, the dashboard flags a Geopolitical / Sovereign Accumulation Regime.',
            actionLabel: null
          },
          {
            num: '03. Whisper Number vs. Economist Consensus Skew Meter',
            tag: 'Positioning Skew Edge',
            problem: 'Economist survey forecasts are submitted days in advance. By release time, the "Whisper Number" priced by 2Y Treasury drift is often 0.1% higher or lower.',
            solution: 'Every event in our calendar tracks both Consensus Forecast and the Whisper Number implied by pre-event 2Y yield movement, preventing "false beat" traps.',
            actionLabel: null
          },
          {
            num: '04. 3-Wave Post-News Timeframe Clock (5m Sweep → 30m Reprice → Multi-Day Trend)',
            tag: 'Execution Clock',
            problem: 'Traders confuse short-term stop hunts with multi-day fundamental trends.',
            solution: 'Segment every release into 3 distinct trading clocks: Wave 1 (0–5m: Algos, Stops & Liquidity Grab), Wave 2 (15–30m: Institutional Fundamental Repricing), and Wave 3 (Day 2–5: Second-Order Trend Follow-Through).',
            actionLabel: null
          },
          {
            num: '05. Sub-Component & Revision Trap Auto-Auditor',
            tag: 'Component Forensics',
            problem: 'Algos spike USD on a +212K NFP headline beat, trapping retail buyers before the market realizes prior months were revised down -45K and Unemployment rose.',
            solution: 'Our Snapshot Breakdown automatically computes a Net Revision-Adjusted & Component-Weighted Signal (Headline vs Core/Shelter/Supercore/Wages/Prices Paid) and flashes a "REVISION TRAP" warning when components contradict the headline.',
            actionLabel: null
          },
          {
            num: '06. Macro-to-Psychology Journal Sync (BCI Score Integration)',
            tag: 'Behavioral + Fundamental Edge',
            problem: 'News days trigger the highest cortisol spikes, FOMO entries, and revenge trades.',
            solution: 'One-click "Log Setup to Trade Journal" exports your Macro Conviction Score (/20), Technical Entry Model (Liquidity Sweep / FVG), and Hard Invalidation rule straight into your PsycheTrade Journal.',
            actionLabel: 'Log Current Event Setup to Journal',
            onAction: () => {
              const unified = getUnifiedTargetVerdict(selectedAssetTarget);
              onLogMacroTrade({
                asset: selectedAssetTarget,
                direction: unified.direction === 'Buy' ? 'Buy' : 'Sell',
                riskReward: '1:2.5',
                notes: `[Macro Protocol Desk] ${selectedEvent.shortName}: Actual ${analysis.effectiveActual}${selectedEvent.unit} vs Fcst ${selectedEvent.forecast}${selectedEvent.unit}. Score ${analysis.totalScore}/20 (${analysis.fedBias}) | ${unified.reason}`
              });
            }
          }
        ].map((card, i) => (
          <div key={i} className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                <h4 className="text-xs font-bold text-white leading-snug">{card.num}</h4>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">{card.tag}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed"><strong className="text-slate-200">The Trap:</strong> {card.problem}</p>
              <p className="text-xs text-slate-300 leading-relaxed"><strong className="text-emerald-400">Institutional Edge:</strong> {card.solution}</p>
            </div>
            {card.actionLabel && card.onAction && (
              <button
                type="button"
                onClick={card.onAction}
                className="w-full py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white transition cursor-pointer"
              >
                {card.actionLabel}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Kronos Pre-Trade Stop Loss & Noise Auditor Modal */}
      {isKronosAuditorOpen && (() => {
        const entry = getAssetBasePrice(selectedAssetTarget);
        const unified = getUnifiedTargetVerdict(selectedAssetTarget);
        const dir: 'Buy' | 'Sell' = unified.direction === 'Buy' ? 'Buy' : 'Sell';
        const parsedSl = parseFloat(customInvalidationLevel);
        const digits = selectedAssetTarget === 'EURUSD' || selectedAssetTarget === 'GBPUSD' ? 4 : 2;
        const sl = !isNaN(parsedSl) && parsedSl > 0
          ? parsedSl
          : dir === 'Sell'
          ? Number((entry * 1.005).toFixed(digits))
          : Number((entry * 0.995).toFixed(digits));
        const tp = dir === 'Sell' ? Number((entry * 0.985).toFixed(digits)) : Number((entry * 1.015).toFixed(digits));
        return (
          <KronosRiskAuditor
            asset={selectedAssetTarget}
            direction={dir}
            entryPrice={entry}
            stopLoss={sl}
            takeProfit={tp}
            timeframe="15m"
            macroBias={unified.macroBias}
            onApplySafeStop={(safeSl) => {
              setCustomInvalidationLevel(String(safeSl));
              setIsKronosAuditorOpen(false);
            }}
            onClose={() => setIsKronosAuditorOpen(false)}
          />
        );
      })()}
    </div>
  );
};
