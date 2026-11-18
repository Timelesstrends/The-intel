import React, { useState, useEffect, Suspense } from 'react';
import { Trade, UserProfile } from './types';
import { Activity, Shield, Calendar, CheckCircle2, Lock, User, LogOut, RefreshCw, Volume2, VolumeX, Search, BookOpen, Sliders, BarChart3, Sun, Moon } from 'lucide-react';
import { DisplaySettingsModal, DisplayPreferences } from './components/DisplaySettingsModal';
import {
  saveLoggedTradeEverywhere,
  syncLockStateEverywhere
} from './lib/cloudSyncService';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallBanner';

const InteractiveApp = React.lazy(() => import('./components/InteractiveApp'));
const MacroNewsEventDashboard = React.lazy(() =>
  import('./components/MacroNewsEventDashboard').then((m) => ({ default: m.MacroNewsEventDashboard }))
);
const TechnicalTerminalDashboard = React.lazy(() =>
  import('./components/TechnicalTerminalDashboard').then((m) => ({ default: m.TechnicalTerminalDashboard }))
);

export default function App() {
  const [lossCounterIntervention, setLossCounterIntervention] = useState<Trade | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<'macro_terminal' | 'technical_terminal' | 'behavioral_guard'>('macro_terminal');
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const [macroLockNotice, setMacroLockNotice] = useState<string | null>(null);
  const [isGlobalSyncing, setIsGlobalSyncing] = useState<boolean>(false);
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem('trademind_sound') !== 'false';
  });

  const [displayPreferences, setDisplayPreferences] = useState<DisplayPreferences>(() => {
    try {
      const raw = localStorage.getItem('trademind_display_prefs');
      const savedTheme = (localStorage.getItem('trademind_theme') as 'dark' | 'light') || 'dark';
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          isFocusMode: parsed.isFocusMode ?? true,
          showMarketTicker: parsed.showMarketTicker ?? false,
          onlyHighImpactEvents: parsed.onlyHighImpactEvents ?? true,
          hideDevLogs: parsed.hideDevLogs ?? true,
          soundEnabled: parsed.soundEnabled ?? (localStorage.getItem('trademind_sound') !== 'false'),
          theme: parsed.theme ?? savedTheme
        };
      }
    } catch {}
    // Serene default: Focus Mode ON, 8-box ticker collapsed, only high-impact catalysts
    return {
      isFocusMode: true,
      showMarketTicker: false,
      onlyHighImpactEvents: true,
      hideDevLogs: true,
      soundEnabled: localStorage.getItem('trademind_sound') !== 'false',
      theme: (localStorage.getItem('trademind_theme') as 'dark' | 'light') || 'dark'
    };
  });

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

  const handleLogMacroTrade = async (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => {
    try {
      await saveLoggedTradeEverywhere(payload, activeProfile);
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
    void syncLockStateEverywhere(
      activeProfile?.userId || 'u_guest',
      true,
      minutes,
      reason
    );
  };

  const isGuestProfile = !activeProfile || activeProfile.userId === 'u_guest' || activeProfile.userId === 'u1';

  // Apply light-theme class to HTML root element whenever theme changes
  useEffect(() => {
    const isLight = displayPreferences.theme === 'light';
    if (isLight) {
      document.documentElement.classList.add('light-theme');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.classList.remove('light-theme');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    localStorage.setItem('trademind_theme', displayPreferences.theme);
  }, [displayPreferences.theme]);

  const handleToggleTheme = () => {
    const nextTheme = displayPreferences.theme === 'light' ? 'dark' : 'light';
    handleUpdateDisplayPreferences({ theme: nextTheme });
    setToastNotification(nextTheme === 'light' ? '☀️ Switched to Light Desk Theme' : '🌙 Switched to Dark Terminal Theme');
    setTimeout(() => setToastNotification(null), 3000);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem('trademind_sound', String(next));
    window.dispatchEvent(new CustomEvent('trademind-sound-toggled', { detail: next }));
  };

  const handleUpdateDisplayPreferences = (updates: Partial<DisplayPreferences>) => {
    const next = { ...displayPreferences, ...updates };
    setDisplayPreferences(next);
    localStorage.setItem('trademind_display_prefs', JSON.stringify(next));
    if (updates.soundEnabled !== undefined) {
      localStorage.setItem('trademind_sound', String(updates.soundEnabled));
      setSoundEnabled(updates.soundEnabled);
      window.dispatchEvent(new CustomEvent('trademind-sound-toggled', { detail: updates.soundEnabled }));
    }
    if (updates.theme !== undefined) {
      localStorage.setItem('trademind_theme', updates.theme);
      window.dispatchEvent(new CustomEvent('trademind-theme-changed', { detail: updates.theme }));
    }
    if (updates.isFocusMode !== undefined) {
      localStorage.setItem('trademind_view_mode', updates.isFocusMode ? 'simple' : 'pro');
      window.dispatchEvent(new CustomEvent('trademind-view-mode-changed', { detail: updates.isFocusMode }));
    }
  };

  const handleToggleFocusMode = () => {
    const nextMode = !displayPreferences.isFocusMode;
    handleUpdateDisplayPreferences({
      isFocusMode: nextMode,
      showMarketTicker: nextMode ? false : true
    });
    setToastNotification(
      nextMode
        ? "🍃 Focus Mode active: Clean, serene view with essential data only"
        : "📊 Pro Terminal active: Full multi-asset telemetry and deep analytics"
    );
    setTimeout(() => setToastNotification(null), 3500);
  };

  const handleResetDisplayDefaults = () => {
    handleUpdateDisplayPreferences({
      isFocusMode: true,
      showMarketTicker: false,
      onlyHighImpactEvents: true,
      hideDevLogs: true,
      soundEnabled: true,
      theme: 'dark'
    });
    setToastNotification("Display reset to clean Focus Mode defaults.");
    setTimeout(() => setToastNotification(null), 3000);
  };

  const handleOpenCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('the-intel-open-command-palette'));
    if (workspaceMode !== 'behavioral_guard') {
      setWorkspaceMode('behavioral_guard');
    }
  };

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

            {/* Mobile-Only Quick Action Triggers */}
            <div className="flex sm:hidden items-center gap-1.5">

              {/* Quick Search / Command trigger */}
              <button
                type="button"
                onClick={handleOpenCommandPalette}
                className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white transition"
                title="Search & Quick Actions (⌘K)"
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              {/* Quick Theme Toggle (Light / Dark) */}
              <button
                type="button"
                onClick={handleToggleTheme}
                className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white transition cursor-pointer"
                title={displayPreferences.theme === 'light' ? "Switch to Dark Terminal" : "Switch to Light Desk"}
              >
                {displayPreferences.theme === 'light' ? (
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                )}
              </button>

              {/* Quick Settings Modal trigger */}
              <button
                type="button"
                onClick={() => setIsDisplaySettingsOpen(true)}
                className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white transition cursor-pointer"
                title="Display & Theme Settings"
              >
                <Sliders className="w-3.5 h-3.5 text-slate-300" />
              </button>

              {/* Quick Audio Mute */}
              <button
                type="button"
                onClick={handleToggleSound}
                className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white transition"
                title={soundEnabled ? "Mute Application Sound" : "Unmute Sound"}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              </button>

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
            className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-0.5 sm:p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]"
          >
            <button
              type="button"
              onClick={() => setWorkspaceMode('macro_terminal')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                workspaceMode === 'macro_terminal'
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Macro Terminal</span>
              <span className="sm:hidden">Macro</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('technical_terminal')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                workspaceMode === 'technical_terminal'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Technical Terminal</span>
              <span className="sm:hidden">Technical</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('behavioral_guard')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                workspaceMode === 'behavioral_guard'
                  ? 'bg-[#7C4DFF] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Guard & Journal</span>
              <span className="sm:hidden">Guard</span>
            </button>
          </nav>

          {/* Zone 3: Desktop Live Sync, Cross-Workspace Quick Pill, Audio Toggle & Account */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">

            {/* Quick Command Palette Button */}
            <button
              type="button"
              onClick={handleOpenCommandPalette}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-xs text-slate-300 hover:text-white transition cursor-pointer"
              title="Quick Search & Actions (⌘K)"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[10px] font-mono bg-white/10 px-1.5 py-0.2 rounded text-slate-300 font-bold">⌘K</span>
            </button>

            {/* Quick Theme Toggle (Light / Dark) */}
            <button
              type="button"
              onClick={handleToggleTheme}
              className="p-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-slate-300 hover:text-white transition cursor-pointer"
              title={displayPreferences.theme === 'light' ? "Switch to Dark Terminal" : "Switch to Light Desk"}
            >
              {displayPreferences.theme === 'light' ? (
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
            </button>

            {/* Display & Theme Settings Modal Trigger */}
            <button
              type="button"
              onClick={() => setIsDisplaySettingsOpen(true)}
              className="p-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-slate-300 hover:text-white transition cursor-pointer"
              title="Display & Theme Settings"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-300" />
            </button>

            {/* Quick Sound/Mute Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              className="p-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-slate-300 hover:text-white transition cursor-pointer"
              title={soundEnabled ? "Mute App Sound FX" : "Unmute Sound FX"}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {/* Cross-Workspace Seamless Bridge Pill */}
            {workspaceMode === 'macro_terminal' ? (
              <button
                type="button"
                onClick={() => setWorkspaceMode('technical_terminal')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 hover:text-white transition cursor-pointer"
                title="Jump directly to Technical Execution Terminal"
              >
                <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
                <span>Technical Terminal →</span>
              </button>
            ) : workspaceMode === 'technical_terminal' ? (
              <button
                type="button"
                onClick={() => setWorkspaceMode('behavioral_guard')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#7C4DFF]/15 hover:bg-[#7C4DFF]/25 border border-[#7C4DFF]/30 text-xs font-semibold text-[#D8B4FE] hover:text-white transition cursor-pointer"
                title="Jump directly to Active Journal & Risk Guard"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#B388FF]" />
                <span>Trade Journal →</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setWorkspaceMode('macro_terminal')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-xs font-semibold text-emerald-300 hover:text-white transition cursor-pointer"
                title="Jump directly to Macro Economic Calendar"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>Macro Feed →</span>
              </button>
            )}

            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={handleGlobalRefreshAll}
              disabled={isGlobalSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
              title={`Force-refresh all live feeds (Last synced ${lastGlobalSync})`}
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isGlobalSyncing ? 'animate-spin' : ''}`} />
              <span>{isGlobalSyncing ? 'Refreshing...' : 'Refresh'}</span>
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
        <Suspense
          fallback={
            <div className="flex-grow flex items-center justify-center min-h-[60vh]">
              <div className="flex flex-col items-center gap-3 text-slate-400">
                <div className="w-7 h-7 rounded-full border-2 border-[#7C4DFF]/30 border-t-[#7C4DFF] animate-spin" />
                <span className="text-xs font-mono tracking-wider uppercase">Loading Workspace...</span>
              </div>
            </div>
          }
        >
          {workspaceMode === 'macro_terminal' ? (
            <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3.5 sm:py-5">
              <MacroNewsEventDashboard
                onLogMacroTrade={handleLogMacroTrade}
                onTriggerTerminalLock={handleTriggerTerminalLock}
                displayPreferences={displayPreferences}
                onUpdateDisplayPreferences={handleUpdateDisplayPreferences}
              />
            </div>
          ) : workspaceMode === 'technical_terminal' ? (
            <TechnicalTerminalDashboard
              onLogTrade={handleLogMacroTrade}
              onSwitchWorkspace={(mode) => setWorkspaceMode(mode)}
              theme={displayPreferences.theme}
            />
          ) : (
            <InteractiveApp
              key={activeProfile?.userId || 'logged_out'}
              onLossTriggered={handleLossTriggered}
              overrideActiveIntervention={lossCounterIntervention}
              onClearIntervention={handleClearIntervention}
              focusMode={displayPreferences.isFocusMode}
              hideDevLogs={displayPreferences.hideDevLogs}
            />
          )}
        </Suspense>
      </main>

      {/* Declutter & Visual Density Settings Modal */}
      <DisplaySettingsModal
        isOpen={isDisplaySettingsOpen}
        onClose={() => setIsDisplaySettingsOpen(false)}
        preferences={displayPreferences}
        onUpdatePreferences={handleUpdateDisplayPreferences}
        onResetToDefaults={handleResetDisplayDefaults}
      />

      {/* Offline Network Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}

