import React, { useState, useEffect } from 'react';
import InteractiveApp from './components/InteractiveApp';
import { MacroNewsEventDashboard } from './components/MacroNewsEventDashboard';
import { Trade, UserProfile } from './types';
import { Activity, Shield, Calendar, CheckCircle2, Lock, User, LogOut } from 'lucide-react';

export default function App() {
  const [lossCounterIntervention, setLossCounterIntervention] = useState<Trade | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<'macro_terminal' | 'behavioral_guard'>('macro_terminal');
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const [macroLockNotice, setMacroLockNotice] = useState<string | null>(null);
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('trademind_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const syncProfile = () => {
      try {
        const saved = localStorage.getItem('trademind_user');
        setActiveProfile(saved ? JSON.parse(saved) : null);
      } catch {
        setActiveProfile(null);
      }
    };
    window.addEventListener('storage', syncProfile);
    window.addEventListener('psychetrade-user-updated', syncProfile);
    return () => {
      window.removeEventListener('storage', syncProfile);
      window.removeEventListener('psychetrade-user-updated', syncProfile);
    };
  }, []);

  // Triggered automatically when adding a trade with profit <= 0
  const handleLossTriggered = (trade: Trade) => {
    setLossCounterIntervention(trade);
  };

  const handleClearIntervention = () => {
    setLossCounterIntervention(null);
  };

  const handleSwitchOrSignIn = () => {
    localStorage.removeItem('trademind_user');
    setActiveProfile(null);
    window.dispatchEvent(new Event('psychetrade-user-updated'));
    setWorkspaceMode('behavioral_guard');
  };

  const handleLogMacroTrade = (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => {
    try {
      const currentUid = activeProfile?.userId || 'u_personal';
      const storageKey =
        currentUid !== 'u_guest' && currentUid !== 'u1'
          ? `trademind_trades_${currentUid}`
          : 'trademind_trades';
      const existingRaw = localStorage.getItem(storageKey);
      const existingTrades: Trade[] = existingRaw ? JSON.parse(existingRaw) : [];
      const newTrade: Trade = {
        tradeId: `macro_${Date.now()}`,
        userId: currentUid,
        asset: payload.asset,
        direction: payload.direction,
        profitLoss: 0,
        riskReward: payload.riskReward,
        emotionBefore: 'Calm',
        emotionAfter: 'Confident',
        ruleFollowed: true,
        notes: payload.notes,
        createdAt: new Date().toISOString()
      };
      const updated = [newTrade, ...existingTrades];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      localStorage.setItem('trademind_trades', JSON.stringify(updated));
      setToastNotification(
        `Logged ${payload.direction} ${payload.asset} (${payload.riskReward}) setup to ${
          activeProfile?.name || 'Personal'
        } Trade Journal`
      );
      setTimeout(() => setToastNotification(null), 4500);
    } catch (err) {
      console.error('Failed to log macro trade setup:', err);
    }
  };

  const handleTriggerTerminalLock = (minutes: number, reason: string) => {
    setMacroLockNotice(`${reason} (${minutes}m Volatility Lock Active)`);
    setTimeout(() => setMacroLockNotice(null), 8000);
  };

  const isGuestProfile = !activeProfile || activeProfile.userId === 'u_guest' || activeProfile.userId === 'u1';

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col antialiased selection:bg-[#7C4DFF]/25 selection:text-white relative overflow-x-hidden">
      {/* Ambient Top Radial Glow for Seamless Depth */}
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-36 bg-[radial-gradient(ellipse_80%_100%_at_50%_-15%,rgba(124,77,255,0.14)_0%,transparent_75%)] z-0" />

      {/* Unified Glassmorphic Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-2xl bg-[#07090E]/80 border-b border-white/[0.05] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1600px] mx-auto px-3.5 sm:px-6 py-2 sm:py-0 sm:h-14 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {/* Top Row on Mobile / Left Zone on Desktop: Brand Identity + Compact Profile Pill (Mobile) */}
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7C4DFF]/30 to-[#7C4DFF]/5 border border-[#7C4DFF]/35 flex items-center justify-center shadow-[0_0_14px_rgba(124,77,255,0.22)] shrink-0">
                <Activity className="w-3.5 h-3.5 text-[#B388FF]" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13.5px] sm:text-sm font-extrabold tracking-tight text-white truncate">
                  The Intel
                </span>
                <span className="hidden lg:inline text-white/15 font-light">/</span>
                <span className="hidden lg:inline text-[11px] font-medium text-slate-400 truncate">
                  {workspaceMode === 'macro_terminal'
                    ? '19-Phase Institutional Macro Protocol'
                    : 'Cognitive Risk Guard & Trade Journal'}
                </span>
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-mono font-semibold text-emerald-400 tracking-wider uppercase shrink-0"
                  title="Real-time macro & cloud sync active"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </span>
              </div>
            </div>

            {/* Mobile-Only Compact Profile Trigger (keeps top bar to 2 clean rows max on phone viewports) */}
            <div className="flex sm:hidden items-center">
              {activeProfile && !isGuestProfile ? (
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-[11px] text-slate-200 transition cursor-pointer"
                  title="Switch or Log Out"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="font-semibold max-w-[90px] truncate">{activeProfile.name}</span>
                  <LogOut className="w-3 h-3 text-slate-400 ml-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-[11px] font-medium text-slate-300 transition cursor-pointer"
                >
                  <User className="w-3 h-3 text-[#B388FF]" />
                  <span>{activeProfile ? 'Guest' : 'Sign In'}</span>
                  <span className="text-[#B388FF] font-semibold">· Switch</span>
                </button>
              )}
            </div>
          </div>

          {/* Center/Right Zone: Segmented Workspace Switcher + Desktop Profile Pill */}
          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            {/* Segmented Mode Control */}
            <nav
              aria-label="Workspace Mode"
              className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-0.5 rounded-xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setWorkspaceMode('macro_terminal')}
                className={`flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-[10px] text-[11px] sm:text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  workspaceMode === 'macro_terminal'
                    ? 'bg-gradient-to-b from-[#7C4DFF] to-[#6336E4] text-white shadow-[0_2px_12px_rgba(124,77,255,0.35),inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Macro Terminal</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('behavioral_guard')}
                className={`flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-[10px] text-[11px] sm:text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  workspaceMode === 'behavioral_guard'
                    ? 'bg-gradient-to-b from-[#7C4DFF] to-[#6336E4] text-white shadow-[0_2px_12px_rgba(124,77,255,0.35),inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Guard & Journal</span>
              </button>
            </nav>

            {/* Desktop Profile Trigger */}
            <div className="hidden sm:flex items-center">
              {activeProfile && !isGuestProfile ? (
                <div className="inline-flex items-center gap-2 pl-2.5 pr-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="text-white font-semibold max-w-[120px] truncate">
                    {activeProfile.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleSwitchOrSignIn}
                    className="px-1.5 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-[11px] text-slate-300 hover:text-white flex items-center gap-1 transition cursor-pointer"
                    title="Switch or Log Out"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Switch</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] text-xs transition cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#B388FF]" />
                  <span className="text-slate-400">
                    {activeProfile ? 'Guest Demo' : 'Not Signed In'}
                  </span>
                  <span className="text-[#B388FF] font-semibold">Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Contextual Banner Strip for Active Lockouts or Trade Toast (Only visible when triggered) */}
        {(macroLockNotice || toastNotification) && (
          <div className="max-w-[1600px] mx-auto px-3.5 sm:px-6 pb-2 flex flex-wrap items-center gap-2">
            {macroLockNotice && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{macroLockNotice}</span>
              </div>
            )}
            {toastNotification && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{toastNotification}</span>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main viewport */}
      <main id="app-main-viewport" className="flex-grow flex flex-col z-10 w-full relative">
        {workspaceMode === 'macro_terminal' ? (
          <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3.5 sm:py-5">
            <MacroNewsEventDashboard
              onLogMacroTrade={handleLogMacroTrade}
              onTriggerTerminalLock={handleTriggerTerminalLock}
            />
          </div>
        ) : (
          <InteractiveApp
            key={activeProfile?.userId || 'logged_out'}
            onLossTriggered={handleLossTriggered}
            overrideActiveIntervention={lossCounterIntervention}
            onClearIntervention={handleClearIntervention}
          />
        )}
      </main>
    </div>
  );
}

