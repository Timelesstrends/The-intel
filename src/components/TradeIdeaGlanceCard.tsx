import React, { useState } from 'react';
import { 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  Shield, 
  Clock, 
  Target, 
  AlertCircle, 
  ChevronRight, 
  Plus, 
  Sparkles,
  Sliders,
  CheckCircle2,
  BookOpen
} from 'lucide-react';

export interface TradeIdeaSetup {
  symbol: string;
  displayName: string;
  assetClass: 'Index' | 'Commodity' | 'Forex' | 'Crypto';
  direction: 'Buy' | 'Sell' | 'Wait';
  conviction: number; // 0 - 100
  timeHorizon: string;
  headlineThesis: string;
  macroTrigger: string;
  invalidationLevel: string;
  profitTargetWindow: string;
  maxRiskCap: string;
  timingWindow: string;
  psychologicalDirective: string;
}

const PRESET_IDEAS: TradeIdeaSetup[] = [
  {
    symbol: 'NASDAQ',
    displayName: 'NASDAQ 100 (NQ)',
    assetClass: 'Index',
    direction: 'Buy',
    conviction: 88,
    timeHorizon: 'Intraday NY Session',
    headlineThesis: 'Growth Tech Multiple Expansion on Falling Real Yields',
    macroTrigger: 'Cooling Average Hourly Earnings (0.1% vs 0.3% exp) + NFP miss dropped 10Y real yields (-4 bps), creating favorable duration tailwinds into tech equities.',
    invalidationLevel: 'Stop-Loss firmly below 20,480 (NY pre-market swing low)',
    profitTargetWindow: '20,720 – 20,800 (Previous Day High + Buy-Side Liquidity Pool)',
    maxRiskCap: '1.0% Equity maximum. Scale down to 0.5% if entering before 09:45 EDT open.',
    timingWindow: 'Optimal entry: 09:45 – 11:30 EDT. Do not chase the initial 09:30 open spike.',
    psychologicalDirective: 'Patience required: Wait for liquidity sweep of session lows before triggering entry. Zero FOMO executions on extended green bars.'
  },
  {
    symbol: 'XAUUSD',
    displayName: 'Gold (XAU/USD)',
    assetClass: 'Commodity',
    direction: 'Wait',
    conviction: 72,
    timeHorizon: 'Range Consolidation',
    headlineThesis: 'DXY Rebound Pressure vs. Long-Term Lower Rate Support',
    macroTrigger: 'Fed speakers emphasizing patient easing pace sparked a Dollar Index (DXY) bounce, capping immediate upside momentum while geopolitical bid keeps downside protected.',
    invalidationLevel: 'Bullish invalidation below $2,634 / Bearish breakout above $2,670',
    profitTargetWindow: 'Mean-reversion range: $2,642 support to $2,664 resistance',
    maxRiskCap: '0.75% Equity maximum. Reduce sizing during high spread session turnovers.',
    timingWindow: 'London / NY morning overlap (08:00 – 11:00 EDT). Avoid late afternoon Chop.',
    psychologicalDirective: 'Do not force setups in consolidation. If price is stuck in the mid-range ($2,652), wait for boundary rejections.'
  },
  {
    symbol: 'EURUSD',
    displayName: 'EUR/USD',
    assetClass: 'Forex',
    direction: 'Sell',
    conviction: 81,
    timeHorizon: 'Session Trend Continuation',
    headlineThesis: 'Transatlantic Yield Divergence Favors U.S. Dollar',
    macroTrigger: 'Widening 2-year yield spread in favor of Treasuries over German Bunds continues to suppress euro rallies towards 1.0900.',
    invalidationLevel: 'Stop-Loss above 1.0915 (Session High + Invalidation)',
    profitTargetWindow: '1.0820 – 1.0840 (Weekly Value Area Low)',
    maxRiskCap: '1.0% Equity maximum with trailing stop activated at 1.5R in profit.',
    timingWindow: 'Active during London continuation into NY Open (07:00 – 11:30 EDT).',
    psychologicalDirective: 'Respect the trend: Avoid counter-trend bottom picking. Only sell after confirmed structural breakdown on lower timeframes.'
  },
  {
    symbol: 'US30',
    displayName: 'Dow Jones (US30)',
    assetClass: 'Index',
    direction: 'Buy',
    conviction: 79,
    timeHorizon: 'Intraday NY Session',
    headlineThesis: 'Soft Landing Reflation Narrative Supports Cyclicals',
    macroTrigger: 'Resilient consumer sentiment and receding recession fears support rotation into industrials and cyclical components.',
    invalidationLevel: 'Stop-Loss below 42,650 (Key VWAP support)',
    profitTargetWindow: '43,100 – 43,250 (All-time high liquidity retest)',
    maxRiskCap: '1.0% Account Equity with strict 3-point slippage tolerance.',
    timingWindow: '09:45 – 11:45 EDT (Peak NYSE execution volume).',
    psychologicalDirective: 'Maintain strict risk parameters. If the opening 30-minute bar is an outside engulfing candle, cancel pending limit orders.'
  },
  {
    symbol: 'BTCUSD',
    displayName: 'Bitcoin (BTC/USD)',
    assetClass: 'Crypto',
    direction: 'Buy',
    conviction: 75,
    timeHorizon: 'Multi-Day Hold',
    headlineThesis: 'Global Liquidity Expansion Tailwinds',
    macroTrigger: 'Central bank balance sheet expansion and institutional ETF inflow stabilization provide constructive base above major moving averages.',
    invalidationLevel: 'Stop-Loss below $66,400 (4H Swing Low)',
    profitTargetWindow: '$69,500 – $71,200 (Psychological Round Number Barrier)',
    maxRiskCap: '1.5% Equity on spot or 2x max leverage.',
    timingWindow: 'Continuous 24/7. Watch for weekend CME gap fill dynamics on Sunday night.',
    psychologicalDirective: 'Filter out intraday noise and high volatility wicks. Focus on 4-hour candle closes for invalidation rather than momentary liquidity sweeps.'
  }
];

interface TradeIdeaGlanceCardProps {
  onLogTrade?: (setup: { asset: string; direction: 'Buy' | 'Sell'; notes: string; riskReward?: string }) => void;
  onOpenCheatSheet?: () => void;
  onSwitchToPro?: () => void;
  isSimpleMode?: boolean;
  onToggleMode?: () => void;
}

export const TradeIdeaGlanceCard: React.FC<TradeIdeaGlanceCardProps> = ({
  onLogTrade,
  onOpenCheatSheet,
  onSwitchToPro,
  isSimpleMode = true,
  onToggleMode
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NASDAQ');

  const currentIdea = PRESET_IDEAS.find((i) => i.symbol === selectedSymbol) || PRESET_IDEAS[0];

  const handleLogClick = () => {
    if (onLogTrade && currentIdea.direction !== 'Wait') {
      onLogTrade({
        asset: currentIdea.displayName,
        direction: currentIdea.direction,
        notes: `Macro Setup: ${currentIdea.headlineThesis}. Stop: ${currentIdea.invalidationLevel}. Target: ${currentIdea.profitTargetWindow}`,
        riskReward: '1:2.5'
      });
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#12151C] to-[#0A0C10] border border-white/10 rounded-2xl p-4 sm:p-5 relative overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] space-y-4">
      {/* Decorative subtle ambient glows */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[radial-gradient(ellipse_at_top_right,rgba(124,77,255,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-[radial-gradient(ellipse_at_bottom_left,rgba(34,197,94,0.05)_0%,transparent_70%)] pointer-events-none" />

      {/* Top Header Bar: Section Identity + Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-[#B388FF] bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#B388FF]" />
              Trade Idea at a Glance
            </span>
            <span className="text-[11px] font-mono text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Institutional Bias
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white mt-1 tracking-tight">
            High-Conviction Directional Edge Today
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Distilled from U.S. economic prints, real Treasury yield spreads, and regime forensics.
          </p>
        </div>

        {/* View Mode Switcher Pill */}
        {onToggleMode && (
          <div className="flex items-center gap-2 self-start sm:self-auto bg-black/40 border border-white/10 p-1 rounded-xl">
            <button
              type="button"
              onClick={onToggleMode}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                isSimpleMode
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>⚡ Simple View</span>
            </button>
            <button
              type="button"
              onClick={onToggleMode}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                !isSimpleMode
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>🔬 Pro Terminal</span>
            </button>
          </div>
        )}
      </div>

      {/* Fast Asset Switcher Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 relative z-10">
        {PRESET_IDEAS.map((idea) => {
          const isSelected = idea.symbol === selectedSymbol;
          return (
            <button
              key={idea.symbol}
              type="button"
              onClick={() => setSelectedSymbol(idea.symbol)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-white/10 border-white/20 text-white shadow-sm'
                  : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
              }`}
            >
              <span>{idea.displayName}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                  idea.direction === 'Buy'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : idea.direction === 'Sell'
                    ? 'text-rose-400 bg-rose-500/10'
                    : 'text-amber-400 bg-amber-500/10'
                }`}
              >
                {idea.direction}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hero Showcase Card for Selected Trade Idea */}
      <div className="bg-black/40 border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3.5 relative z-10">
        {/* Row 1: Direction, Conviction & Thesis */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide border ${
                currentIdea.direction === 'Buy'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : currentIdea.direction === 'Sell'
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              {currentIdea.direction === 'Buy' ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : currentIdea.direction === 'Sell' ? (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              ) : (
                <Clock className="w-4 h-4 text-amber-300" />
              )}
              <span>{currentIdea.direction === 'Wait' ? 'Wait / Stand Aside' : `${currentIdea.direction} Bias`}</span>
            </div>

            <span className="text-sm font-bold text-white">
              {currentIdea.displayName}
            </span>

            <span className="text-[11px] font-mono text-slate-400">
              · {currentIdea.timeHorizon}
            </span>
          </div>

          {/* Conviction Meter */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Macro Conviction:</span>
            <div className="flex items-center gap-1 bg-black/50 border border-white/10 px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold text-[#B388FF]">
              <Sparkles className="w-3 h-3 text-[#B388FF]" />
              <span>{currentIdea.conviction}%</span>
            </div>
          </div>
        </div>

        {/* Row 2: Plain-English One-Sentence Catalyst */}
        <div className="space-y-1">
          <div className="text-xs font-bold text-white leading-snug">
            {currentIdea.headlineThesis}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {currentIdea.macroTrigger}
          </p>
        </div>

        {/* Row 3: The 4 Non-Negotiable Execution Rules (Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {/* Rule 1: Invalidation */}
          <div className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-mono uppercase font-bold text-rose-400">
              <Shield className="w-3 h-3 text-rose-400 shrink-0" />
              <span>Invalidation Stop</span>
            </div>
            <div className="text-xs text-slate-200 font-mono font-medium leading-tight">
              {currentIdea.invalidationLevel}
            </div>
          </div>

          {/* Rule 2: Profit Target Window */}
          <div className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-mono uppercase font-bold text-emerald-400">
              <Target className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Profit Target Window</span>
            </div>
            <div className="text-xs text-slate-200 font-mono font-medium leading-tight">
              {currentIdea.profitTargetWindow}
            </div>
          </div>

          {/* Rule 3: Max Risk Sizing */}
          <div className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-mono uppercase font-bold text-amber-400">
              <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Max Risk Sizing</span>
            </div>
            <div className="text-xs text-slate-200 font-mono font-medium leading-tight">
              {currentIdea.maxRiskCap}
            </div>
          </div>

          {/* Rule 4: Session Execution Timing */}
          <div className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-mono uppercase font-bold text-sky-400">
              <Clock className="w-3 h-3 text-sky-400 shrink-0" />
              <span>Execution Timing</span>
            </div>
            <div className="text-xs text-slate-200 font-mono font-medium leading-tight">
              {currentIdea.timingWindow}
            </div>
          </div>
        </div>

        {/* Row 4: Psychological Guard Directive */}
        <div className="bg-[#7C4DFF]/10 border border-[#7C4DFF]/20 rounded-lg p-2.5 flex items-start gap-2 text-xs">
          <Shield className="w-4 h-4 text-[#B388FF] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-[#B388FF] text-[11px] block uppercase tracking-wider font-mono">
              Psychological Guard Directive:
            </span>
            <p className="text-slate-300 text-xs leading-relaxed font-sans">
              {currentIdea.psychologicalDirective}
            </p>
          </div>
        </div>

        {/* Row 5: Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2">
            {currentIdea.direction !== 'Wait' ? (
              <button
                type="button"
                onClick={handleLogClick}
                className="px-3.5 py-2 rounded-xl bg-brand-green hover:bg-brand-green/90 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shadow-[0_2px_10px_rgba(34,197,94,0.25)]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Log Trade with Setup</span>
              </button>
            ) : (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
                Sidelines Advised: No action required
              </div>
            )}

            {onOpenCheatSheet && (
              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Session Cheat Sheet</span>
              </button>
            )}
          </div>

          {onSwitchToPro && (
            <button
              type="button"
              onClick={onSwitchToPro}
              className="px-3 py-2 text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer flex items-center gap-1 group"
            >
              <span>Explore 19-Phase Deep Dive</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
