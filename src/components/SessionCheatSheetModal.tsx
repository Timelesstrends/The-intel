import React, { useState, useEffect } from 'react';
import { 
  X, 
  CheckSquare, 
  Square, 
  TrendingUp, 
  TrendingDown, 
  Shield, 
  Heart, 
  Lock, 
  Zap, 
  RefreshCw,
  HelpCircle,
  Clock,
  Sparkles,
  Compass
} from 'lucide-react';

interface SessionCheatSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerCooldown?: () => void;
}

interface StanceItem {
  symbol: string;
  name: string;
  bias: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  situationContext: string;
  rationale: string;
}

const MARKET_STANCE: StanceItem[] = [
  {
    symbol: 'DXY',
    name: 'U.S. Dollar Index',
    bias: 'BULLISH',
    situationContext: 'Holding Above Asian Value Area · Yield Advantage Tailwinds',
    rationale: 'Patient Fed easing guidance and transatlantic bond yield spread keep dips strongly supported.'
  },
  {
    symbol: 'NQ',
    name: 'NASDAQ 100 (NQ)',
    bias: 'BULLISH',
    situationContext: 'Consolidating Above Opening VWAP · Duration Expansion Tailwinds',
    rationale: 'Cooling wage pressure and lower 10-year real yields provide structural multiple expansion.'
  },
  {
    symbol: 'ES',
    name: 'S&P 500 (ES)',
    bias: 'BULLISH',
    situationContext: 'Trend Continuation Structure · Breadth Expanding Beyond Mega-Caps',
    rationale: 'Resilient corporate earnings stabilization and receding recession fears sustain broad bid.'
  },
  {
    symbol: 'XAUUSD',
    name: 'Gold (XAU/USD)',
    bias: 'NEUTRAL',
    situationContext: 'Multi-Session Range Consolidation · Two-Way Flow Equilibrium',
    rationale: 'Dollar strength caps immediate breakout upside, while central bank reserve bids protect downside.'
  },
  {
    symbol: 'EURUSD',
    name: 'EUR/USD',
    bias: 'BEARISH',
    situationContext: 'Lower Highs / Lower Lows Structure Below European Session Pivot',
    rationale: 'Sluggish European PMI prints contrast sharply with resilient U.S. consumer and service demand.'
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin (BTC)',
    bias: 'BULLISH',
    situationContext: 'Higher-Timeframe Bull Flag · Net Institutional ETF Accumulation',
    rationale: 'Global M2 liquidity expansion and steady ETF net absorption absorb secondary spot supply.'
  }
];

export const SessionCheatSheetModal: React.FC<SessionCheatSheetModalProps> = ({
  isOpen,
  onClose,
  onTriggerCooldown
}) => {
  // Checklist State stored in localStorage
  const [checklist, setChecklist] = useState<{ [key: string]: boolean }>(() => {
    const saved = localStorage.getItem('trademind_session_checklist');
    return saved ? JSON.parse(saved) : {
      readiness: true,
      max_loss: true,
      news_window: false,
      stop_loss: true,
      cool_down: false
    };
  });

  // Box Breathing Active State
  const [breathingActive, setBreathingActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [breathTimer, setBreathTimer] = useState<number>(4);

  useEffect(() => {
    localStorage.setItem('trademind_session_checklist', JSON.stringify(checklist));
  }, [checklist]);

  // Breathing Box Timer
  useEffect(() => {
    if (!breathingActive) return;
    const interval = setInterval(() => {
      setBreathTimer((prev) => {
        if (prev <= 1) {
          setBreathPhase((current) => {
            if (current === 'Inhale') return 'Hold';
            if (current === 'Hold') return 'Exhale';
            if (current === 'Exhale') return 'Rest';
            return 'Inhale';
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [breathingActive]);

  // Handle ESC key press to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleCheck = (key: string) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex justify-end bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-[#10131A] border-l border-white/10 w-full max-w-xl h-full overflow-y-auto flex flex-col shadow-[-10px_0_30px_rgba(0,0,0,0.8)] relative animate-in slide-in-from-right duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 sticky top-0 bg-[#10131A]/95 backdrop-blur z-20">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 flex items-center justify-center text-[#B388FF]">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
                Today's Session Playbook & Cheat Sheet
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Instant market bias, discipline pre-flight rules, and anti-tilt controls.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-5 flex-grow">
          {/* Section 1: At-a-Glance Market Stance Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B388FF]" />
                1. Market Stance Matrix
              </span>
              <span className="text-[10px] font-mono text-emerald-400">
                Institutional Alignment
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MARKET_STANCE.map((item) => (
                <div
                  key={item.symbol}
                  className="bg-black/40 border border-white/10 rounded-xl p-3 space-y-1.5 hover:border-white/20 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">{item.name}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                        item.bias === 'BULLISH'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : item.bias === 'BEARISH'
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {item.bias}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-mono text-[#B388FF] font-semibold flex items-center gap-1.5 bg-[#7C4DFF]/10 border border-[#7C4DFF]/20 px-2 py-1 rounded-lg">
                    <Compass className="w-3 h-3 text-[#B388FF] shrink-0" />
                    <span className="leading-tight">{item.situationContext}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                    {item.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Session Pre-Flight Discipline Checklist */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand-green" />
              2. Pre-Flight Discipline Checklist
            </span>

            <div className="space-y-1.5">
              {[
                { id: 'readiness', label: 'Daily Mental Readiness Check-in completed before opening charts.' },
                { id: 'max_loss', label: 'Maximum Daily Loss circuit breaker ($500) active and non-negotiable.' },
                { id: 'news_window', label: 'Verified no high-impact U.S. releases scheduled within ±15 minutes of entry.' },
                { id: 'stop_loss', label: 'Stop-loss order placed in terminal immediately upon fill (no mental stops).' },
                { id: 'cool_down', label: 'Rule: 15-minute mandatory screen step-away after any 2 consecutive losses.' }
              ].map((item) => {
                const checked = !!checklist[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                      checked
                        ? 'bg-brand-green/10 border-brand-green/30 text-slate-200'
                        : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-brand-green shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className={checked ? 'line-through text-slate-400 font-medium' : 'font-medium'}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Emergency Anti-Tilt Box Breathing Tool */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                3. Emergency Anti-Tilt Reset (Box Breathing)
              </span>
              <button
                type="button"
                onClick={() => setBreathingActive(!breathingActive)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 transition cursor-pointer"
              >
                {breathingActive ? 'Stop Breath Exercise' : 'Start 60s Breathing Reset'}
              </button>
            </div>

            {breathingActive ? (
              <div className="bg-black/50 border border-white/10 rounded-xl p-4 text-center space-y-3">
                <div className="w-24 h-24 mx-auto rounded-full border-4 border-rose-500/40 flex flex-col items-center justify-center animate-pulse shadow-[0_0_25px_rgba(244,63,94,0.25)]">
                  <span className="text-xl font-bold font-mono text-white">{breathTimer}s</span>
                  <span className="text-[10px] font-mono uppercase font-bold text-rose-300">{breathPhase}</span>
                </div>
                <p className="text-xs text-slate-300">
                  {breathPhase === 'Inhale' && 'Slowly breathe in deeply through your nose for 4 seconds.'}
                  {breathPhase === 'Hold' && 'Gently hold your breath with relaxed shoulders for 4 seconds.'}
                  {breathPhase === 'Exhale' && 'Smoothly exhale all air through your mouth for 4 seconds.'}
                  {breathPhase === 'Rest' && 'Pause calmly at empty lungs for 4 seconds before the next breath.'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Feeling elevated heart rate, urge to revenge trade, or FOMO? Trigger the Box Breathing sequence to recalibrate sympathetic nervous system tone back to baseline before executing orders.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-[#10131A] flex flex-wrap items-center justify-between gap-2.5">
          {onTriggerCooldown && (
            <button
              type="button"
              onClick={() => {
                onTriggerCooldown();
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Enforce 15m Screen Lockout</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold ml-auto transition cursor-pointer"
          >
            Close Cheat Sheet
          </button>
        </div>
      </div>
    </div>
  );
};
