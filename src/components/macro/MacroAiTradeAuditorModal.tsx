import React, { useState, useEffect } from 'react';
import {
  Shield,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  X,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Activity,
  Layers,
  ArrowRight
} from 'lucide-react';
import { requestMacroAiIntel } from '../../lib/macroAiService';
import { MacroAiMarkdownViewer } from './MacroAiMarkdownViewer';

interface MacroAiTradeAuditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeIdea: {
    asset: string;
    direction: 'Buy' | 'Sell' | 'Wait';
    thesis: string;
    catalyst?: string;
    entryPrice?: number;
    stopLoss?: number;
    takeProfit?: number;
    riskReward?: string;
  } | null;
  currentYield2Y: number;
  currentYield10Y: number;
  dxyPrice?: number;
}

export const MacroAiTradeAuditorModal: React.FC<MacroAiTradeAuditorModalProps> = ({
  isOpen,
  onClose,
  tradeIdea,
  currentYield2Y,
  currentYield10Y,
  dxyPrice = 102.29
}) => {
  const [auditIntel, setAuditIntel] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchAudit = async () => {
    if (!tradeIdea) return;
    setIsLoading(true);
    setErrorMessage(null);
    const auditPayload = {
      asset: tradeIdea.asset,
      direction: tradeIdea.direction,
      thesis: tradeIdea.thesis,
      catalyst: tradeIdea.catalyst,
      entryPrice: tradeIdea.entryPrice,
      stopLoss: tradeIdea.stopLoss,
      takeProfit: tradeIdea.takeProfit,
      riskReward: tradeIdea.riskReward,
      currentYield2Y,
      currentYield10Y,
      dxyPrice
    };

    try {
      const res = await requestMacroAiIntel('trade_idea_audit', auditPayload);
      if (res && res.success && res.intel) {
        setAuditIntel(res.intel);
      } else {
        setAuditIntel('');
        setErrorMessage(res?.error || 'Unable to generate AI trade audit from backend.');
      }
    } catch (e: any) {
      setAuditIntel('');
      setErrorMessage(e?.message || 'Network error generating AI trade audit.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && tradeIdea) {
      fetchAudit();
    }
  }, [isOpen, tradeIdea?.asset, tradeIdea?.direction, tradeIdea?.thesis]);

  const handleCopy = () => {
    if (!auditIntel) return;
    navigator.clipboard.writeText(auditIntel);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen || !tradeIdea) return null;

  const isBuy = tradeIdea.direction === 'Buy';
  const isWait = tradeIdea.direction === 'Wait';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/75 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-[#0E131F] text-slate-100 border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-5 border-b border-white/10 bg-gradient-to-r from-sky-900/30 via-transparent to-purple-900/20 shrink-0">
          <div className="flex items-start justify-between gap-2.5 min-w-0 flex-1">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shrink-0 ${
                isBuy
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : isWait
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-lg font-bold text-white tracking-tight leading-snug break-words">
                  AI Macro Thesis Auditor:{' '}
                  <span className={isBuy ? 'text-emerald-400' : isWait ? 'text-amber-400' : 'text-rose-400'}>
                    {tradeIdea.direction} {tradeIdea.asset}
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
                  <span className="text-sky-300 font-mono">Gemini 4 Audit</span>
                  <span className="text-white/25 mx-1.5">·</span>
                  <span>Rate sensitivity & liquidity trap check</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close audit modal"
              className="sm:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={fetchAudit}
              disabled={isLoading}
              title="Re-audit Setup"
              className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 text-xs font-semibold shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
              <span className="sm:hidden">Re-audit</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy Audit"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close audit modal"
              className="hidden sm:inline-flex p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Macro Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-black/40 border-b border-white/5 text-xs">
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">US 2Y Yield</span>
            <span className="font-bold text-white font-mono">{currentYield2Y.toFixed(2)}%</span>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">US 10Y Yield</span>
            <span className="font-bold text-white font-mono">{currentYield10Y.toFixed(2)}%</span>
          </div>
          <div className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <span className="text-[10px] text-slate-400 block font-mono">DXY Index</span>
            <span className="font-bold text-sky-400 font-mono">{dxyPrice.toFixed(2)}</span>
          </div>
        </div>

        {/* Audit Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-sm leading-relaxed">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
              <p className="text-sm font-semibold text-white">Running AI Confluence & Invalidation Audit...</p>
              <p className="text-xs text-slate-400 max-w-sm">
                Testing thesis against real yield trajectories, dollar pressure, and retail liquidity stop clusters.
              </p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-300">Live AI Trade Audit Unavailable</p>
                  <p className="text-rose-200/90 leading-relaxed mt-1">{errorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchAudit}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Audit</span>
              </button>
            </div>
          ) : auditIntel ? (
            <MacroAiMarkdownViewer content={auditIntel} />
          ) : (
            <div className="py-12 text-center text-slate-400">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-80" />
              <p>No audit generated. Click retry to run the institutional sanity check.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs text-slate-400">
          <span>Target Risk/Reward: {tradeIdea.riskReward || '1:2.5'}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
