import React, { useState, useEffect } from 'react';
import InteractiveApp from './components/InteractiveApp';
import { MacroNewsEventDashboard } from './components/MacroNewsEventDashboard';
import { Trade, UserProfile } from './types';
import { Activity, Shield, Calendar, CheckCircle2, Lock, User, LogOut, RefreshCw } from 'lucide-react';

export default function App() {
  const [lossCounterIntervention, setLossCounterIntervention] = useState<Trade | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<'macro_terminal' | 'behavioral_guard'>('macro_terminal');
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const [macroLockNotice, setMacroLockNotice] = useState<string | null>(null);
  const [isGlobalSyncing, setIsGlobalSyncing] = useState<boolean>(false);
  const [lastGlobalSync, setLastGlobalSync] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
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

  const handleGlobalRefreshAll = () => {
    if (isGlobalSyncing) return;
    setIsGlobalSyncing(true);
    window.dispatchEvent(new CustomEvent('the-intel-refresh-all'));
    setTimeout(() => {
      setIsGlobalSyncing(false);
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastGlobalSync(nowTime);
      setToastNotification(`Live macro calendar, Treasury yields & sentiment refreshed (${nowTime})`);
      setTimeout(() => setToastNotification(null), 3500);
    }, 650);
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
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-36 bg-[radial-gradient(ellipse_80%_100%_at_50%_-15%,rgba(124,77,255,0.12)_0%,transparent_75%)] z-0" />

      {/* Unified Glassmorphic Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-2xl bg-[#07090E]/85 border-b border-white/[0.06] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.45)]">
        <div className="max-w-[1600px] mx-auto px-3.5 sm:px-6 py-2 sm:py-0 sm:h-14 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand Identity + Mobile Quick Controls */}
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div className="flex items-center gap-2.5 min-w-0 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-[#7C4DFF]/20 border border-[#7C4DFF]/35 flex items-center justify-center shrink-0">
                <Activity className="w-3.5 h-3.5 text-[#B388FF]" />
              </div>
              <span className="text-sm sm:text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
                The Intel
              </span>
            </div>

            {/* Mobile-Only Refresh + Profile Trigger */}
            <div className="flex sm:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={handleGlobalRefreshAll}
                disabled={isGlobalSyncing}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-medium text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
                title={`Refresh all live market & calendar data (Last: ${lastGlobalSync})`}
              >
                <RefreshCw className={`w-3 h-3 text-emerald-400 ${isGlobalSyncing ? 'animate-spin' : ''}`} />
                <span>{isGlobalSyncing ? 'Syncing' : 'Refresh'}</span>
              </button>

              {activeProfile && !isGuestProfile ? (
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
                  title="Switch or Log Out"
                >
                  <span className="font-semibold max-w-[80px] truncate">{activeProfile.name}</span>
                  <LogOut className="w-3 h-3 text-slate-400" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-medium text-slate-300 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <User className="w-3 h-3 text-[#B388FF]" />
                  <span>{activeProfile ? 'Guest' : 'Sign In'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Zone 2: Segmented Workspace Switcher */}
          <nav
            aria-label="Workspace Mode"
            className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]"
          >
            <button
              type="button"
              onClick={() => setWorkspaceMode('macro_terminal')}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                workspaceMode === 'macro_terminal'
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>Macro Terminal</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('behavioral_guard')}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                workspaceMode === 'behavioral_guard'
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Guard & Journal</span>
            </button>
          </nav>

          {/* Zone 3: Desktop Live Sync + Account Action */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleGlobalRefreshAll}
              disabled={isGlobalSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
              title={`Force-refresh all live feeds (Last synced ${lastGlobalSync})`}
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isGlobalSyncing ? 'animate-spin' : ''}`} />
              <span>{isGlobalSyncing ? 'Refreshing...' : 'Refresh Live Data'}</span>
            </button>

            {activeProfile && !isGuestProfile ? (
              <div className="inline-flex items-center gap-2 pl-3 pr-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs">
                <span className="text-white font-semibold max-w-[120px] truncate">
                  {activeProfile.name}
                </span>
                <button
                  type="button"
                  onClick={handleSwitchOrSignIn}
                  className="px-2 py-0.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-slate-300 hover:text-white flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-xs transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-[#B388FF]" />
                <span className="text-slate-300">
                  {activeProfile ? 'Guest Demo' : 'Sign In'}
                </span>
                <span className="text-[#B388FF] font-semibold">· Switch</span>
              </button>
            )}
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

