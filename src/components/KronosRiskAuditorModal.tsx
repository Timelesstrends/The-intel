import React, { useState, useEffect } from 'react';
import {
  auditTradeRiskWithKronos,
  KronosRiskAuditResult
} from '../lib/kronosService';

interface KronosRiskAuditorProps {
  asset: string;
  direction: 'Buy' | 'Sell';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  timeframe?: string;
  macroBias?: string;
  onApplySafeStop?: (safeSl: number) => void;
  onClose?: () => void;
  isInline?: boolean;
}

export const KronosRiskAuditor: React.FC<KronosRiskAuditorProps> = ({
  asset,
  direction,
  entryPrice,
  stopLoss,
  takeProfit,
  timeframe = '15m',
  macroBias = 'Neutral',
  onApplySafeStop,
  onClose,
  isInline = false
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [audit, setAudit] = useState<KronosRiskAuditResult | null>(null);

  useEffect(() => {
    let isMounted = true;
    const runAudit = async () => {
      setLoading(true);
      try {
        const result = await auditTradeRiskWithKronos({
          asset,
          direction,
          entryPrice,
          stopLoss,
          takeProfit,
          timeframe,
          macroBias
        });
        if (isMounted) {
          setAudit(result);
        }
      } catch (err) {
        console.error('Kronos risk audit error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (entryPrice > 0 && stopLoss > 0) {
      runAudit();
    }
    return () => {
      isMounted = false;
    };
  }, [asset, direction, entryPrice, stopLoss, takeProfit, timeframe, macroBias]);

  if (!audit && !loading) {
    return null;
  }

  const isBuy = direction === 'Buy';
  const slPips = Math.abs(entryPrice - stopLoss);

  const content = (
    <div className="bg-slate-900 border border-slate-800 p-4 font-mono text-xs text-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
          <span className="font-bold uppercase tracking-wider text-slate-100 text-[11px]">
            Kronos Pre-Trade Stop Loss & Noise Auditor
          </span>
          <span className="text-[9px] px-1.5 py-0.5 bg-slate-800 text-slate-400 border border-slate-700">
            {asset} • {direction}
          </span>
        </div>
        {onClose && !isInline && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-100 text-sm font-bold px-1"
          >
            ✕
          </button>
        )}
      </div>

      {loading && !audit ? (
        <div className="py-6 text-center text-slate-500 animate-pulse text-xs">
          Simulating 500 Monte Carlo liquidity sweeps & measuring noise envelope...
        </div>
      ) : audit ? (
        <div className="space-y-3">
          {/* Verdict Banner */}
          <div
            className={`p-2.5 border flex items-start space-x-2 ${
              audit.verdict === 'HIGH_SWEEP_RISK' || audit.verdict === 'STOP_TOO_TIGHT'
                ? 'bg-rose-950/40 border-rose-800 text-rose-200'
                : audit.verdict === 'ASYMMETRY_NEGATIVE'
                ? 'bg-amber-950/40 border-amber-800 text-amber-200'
                : 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
            }`}
          >
            <div className="text-base leading-none">
              {audit.verdict === 'HIGH_SWEEP_RISK' || audit.verdict === 'STOP_TOO_TIGHT'
                ? '⚠️'
                : audit.verdict === 'ASYMMETRY_NEGATIVE'
                ? '⚡'
                : '🛡️'}
            </div>
            <div className="flex-1 text-[11px]">
              <div className="font-bold tracking-wide">
                {audit.verdict === 'HIGH_SWEEP_RISK'
                  ? 'CRITICAL: STOP LOSS INSIDE NOISE ZONE'
                  : audit.verdict === 'STOP_TOO_TIGHT'
                  ? 'WARNING: STOP LOSS ARBITRARILY TIGHT'
                  : audit.verdict === 'ASYMMETRY_NEGATIVE'
                  ? 'SUB-OPTIMAL ASYMMETRY RATIO'
                  : 'STATISTICAL EDGE VERIFIED (OUTSIDE NOISE)'}
              </div>
              <p className="mt-0.5 text-slate-300 text-[10px] leading-relaxed">
                {audit.auditSummary}
              </p>
            </div>
          </div>

          {/* Noise Zone Diagram */}
          <div className="bg-slate-950 p-2.5 border border-slate-800 space-y-1.5">
            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
              <span>VOLATILITY NOISE CONE ({timeframe})</span>
              <span className="text-indigo-400 font-bold">±{audit.noiseBand.bufferPips} pips envelope</span>
            </div>

            {/* Horizontal level ladder */}
            <div className="space-y-1 text-[10px]">
              <div className="flex justify-between items-center px-2 py-1 bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Target Take Profit:</span>
                <span className="font-bold text-emerald-400">{takeProfit}</span>
              </div>

              <div className="flex justify-between items-center px-2 py-1 bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Entry Spot:</span>
                <span className="font-bold text-slate-100">{entryPrice}</span>
              </div>

              {/* Noise boundary representation */}
              <div
                className={`flex justify-between items-center px-2 py-1 border ${
                  audit.isStopInsideNoise
                    ? 'bg-rose-950/30 border-rose-800/80'
                    : 'bg-slate-900/50 border-slate-800'
                }`}
              >
                <span className="text-slate-400 flex items-center space-x-1">
                  <span>Noise Floor (Random Walk):</span>
                  {audit.isStopInsideNoise && (
                    <span className="text-rose-400 font-bold text-[9px]">[SL TRAPPED HERE]</span>
                  )}
                </span>
                <span className="font-bold text-slate-300">
                  {isBuy ? audit.noiseBand.lower : audit.noiseBand.upper}
                </span>
              </div>

              <div
                className={`flex justify-between items-center px-2 py-1 border ${
                  audit.isStopInsideNoise
                    ? 'bg-rose-900/40 border-rose-600 text-rose-200'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <span className="text-slate-400">Current Stop Loss:</span>
                <span className="font-bold">{stopLoss}</span>
              </div>

              <div className="flex justify-between items-center px-2 py-1 bg-amber-950/20 border border-amber-800/60">
                <span className="text-amber-400 font-bold">Recommended Safe Stop Loss:</span>
                <span className="font-bold text-amber-300">{audit.recommendedSafeStopLoss}</span>
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <div className="bg-slate-950 p-2 border border-slate-800">
              <div className="text-slate-400">Sweep Risk</div>
              <div
                className={`text-sm font-bold ${
                  audit.sweepRiskPercent > 65
                    ? 'text-rose-400'
                    : audit.sweepRiskPercent > 40
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {audit.sweepRiskPercent}%
              </div>
              <div className="text-slate-500 text-[9px]">Monte Carlo odds</div>
            </div>

            <div className="bg-slate-950 p-2 border border-slate-800">
              <div className="text-slate-400">Current R:R</div>
              <div
                className={`text-sm font-bold ${
                  audit.realizedRiskReward >= 1.8 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                1:{audit.realizedRiskReward}
              </div>
              <div className="text-slate-500 text-[9px]">Target / Risk</div>
            </div>

            <div className="bg-slate-950 p-2 border border-slate-800">
              <div className="text-slate-400">Noise Margin</div>
              <div
                className={`text-sm font-bold ${
                  audit.isStopInsideNoise ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {audit.isStopInsideNoise ? 'INSIDE' : 'CLEAR'}
              </div>
              <div className="text-slate-500 text-[9px]">
                {audit.isStopInsideNoise ? 'Vulnerable' : 'Protected'}
              </div>
            </div>
          </div>

          {/* Actionable Guidance & Quick Fix */}
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-slate-400 flex-1">
              {audit.actionableGuidance}
            </p>

            {audit.isStopInsideNoise && onApplySafeStop && (
              <button
                type="button"
                onClick={() => onApplySafeStop(audit.recommendedSafeStopLoss)}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] tracking-wider uppercase transition-colors"
              >
                Snap SL to Safe Level ({audit.recommendedSafeStopLoss})
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full shadow-2xl">
        {content}
      </div>
    </div>
  );
};
