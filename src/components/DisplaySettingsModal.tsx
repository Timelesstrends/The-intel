import React from 'react';
import { X, Eye, Sliders, Shield, Calendar, Sparkles, Check, Volume2, VolumeX, Sun, Moon } from 'lucide-react';

export interface DisplayPreferences {
  isFocusMode: boolean;
  showMarketTicker: boolean;
  onlyHighImpactEvents: boolean;
  hideDevLogs: boolean;
  soundEnabled: boolean;
  theme: 'dark' | 'light';
}

interface DisplaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: DisplayPreferences;
  onUpdatePreferences: (updates: Partial<DisplayPreferences>) => void;
  onResetToDefaults: () => void;
}

export const DisplaySettingsModal: React.FC<DisplaySettingsModalProps> = ({
  isOpen,
  onClose,
  preferences,
  onUpdatePreferences,
  onResetToDefaults,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-lg bg-[#0E131F] border border-white/10 rounded-2xl shadow-2xl overflow-hidden font-sans text-left text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 flex items-center justify-center text-[#B388FF]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Display & Theme Settings</h3>
              <p className="text-[11px] text-slate-400">Tailor color theme, visual density, and notifications</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Theme Mode Selector (Dark vs Light) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-white block">Theme & Color Palette</label>
              <span className="text-[10px] font-mono text-[#B388FF] uppercase font-bold">App-Wide</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'dark' })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  preferences.theme !== 'light'
                    ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]/40 text-white shadow-sm ring-1 ring-[#7C4DFF]/50'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Dark Terminal</span>
                  </span>
                  {preferences.theme !== 'light' && <Check className="w-3.5 h-3.5 text-[#B388FF]" />}
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                  Midnight palette (#07090E) with high-contrast glowing indicators for trading rooms.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'light' })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  preferences.theme === 'light'
                    ? 'bg-amber-500/15 border-amber-500/40 text-white shadow-sm ring-1 ring-amber-500/50'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>Light Desk</span>
                  </span>
                  {preferences.theme === 'light' && <Check className="w-3.5 h-3.5 text-amber-400" />}
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                  Crisp daylight theme with clean white surfaces and light TradingView charts.
                </p>
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-white block">Workspace Experience Mode</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ isFocusMode: true, showMarketTicker: false, onlyHighImpactEvents: true, hideDevLogs: true })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  preferences.isFocusMode
                    ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]/40 text-white shadow-sm ring-1 ring-[#7C4DFF]/50'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>🍃 Focus Mode</span>
                    {preferences.isFocusMode && <Check className="w-3.5 h-3.5 text-[#B388FF]" />}
                  </span>
                  <span className="text-[9px] font-mono text-[#B388FF] uppercase font-bold">Recommended</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                  Calm, uncluttered workspace. Hides 8-box tickers, raw developer logs, and low-impact news.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePreferences({ isFocusMode: false, showMarketTicker: true, onlyHighImpactEvents: false, hideDevLogs: false })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                  !preferences.isFocusMode
                    ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]/40 text-white shadow-sm ring-1 ring-[#7C4DFF]/50'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>📊 Pro Terminal</span>
                    {!preferences.isFocusMode && <Check className="w-3.5 h-3.5 text-[#B388FF]" />}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                  Institutional multi-asset telemetry, What-If simulator, raw 19-phase protocols, and telemetry feeds.
                </p>
              </button>
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-3.5 space-y-3">
            <h4 className="text-xs font-semibold text-white tracking-tight">Granular Visibility Controls</h4>

            {/* Toggle 1: Market Telemetry Grid */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-white block">8-Asset Benchmark Ticker</span>
                <p className="text-[10px] text-slate-400 leading-snug">
                  {preferences.showMarketTicker
                    ? 'Showing full 8-box grid for yields, DXY, Gold, Nasdaq'
                    : 'Condensed into quiet 1-line market pulse (saves screen height)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ showMarketTicker: !preferences.showMarketTicker })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  preferences.showMarketTicker ? 'bg-[#7C4DFF]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    preferences.showMarketTicker ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 2: High Impact News Only */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-white block">Focus on High-Impact Catalysts Only</span>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Hides 30+ minor releases (Tier 2/3) and shows only market-moving events (CPI, NFP, FOMC, GDP).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ onlyHighImpactEvents: !preferences.onlyHighImpactEvents })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  preferences.onlyHighImpactEvents ? 'bg-emerald-500' : 'bg-white/20'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    preferences.onlyHighImpactEvents ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 3: Developer / Simulation Logs */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-white block">Hide Developer & Terminal Logs</span>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Removes raw terminal log consoles and MT4/MT5 debug text from the dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ hideDevLogs: !preferences.hideDevLogs })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  preferences.hideDevLogs ? 'bg-[#7C4DFF]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    preferences.hideDevLogs ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 4: Audio Sound FX */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-white block">Application Sound FX</span>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Play tactile audio on trade logs, timers, and button interactions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  preferences.soundEnabled ? 'bg-emerald-500' : 'bg-white/20'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    preferences.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-white/[0.02] flex items-center justify-between">
          <button
            type="button"
            onClick={onResetToDefaults}
            className="text-xs text-slate-400 hover:text-white transition cursor-pointer underline underline-offset-2"
          >
            Reset to Clean Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#7C4DFF] hover:bg-[#6c3ce8] text-xs font-bold text-white transition cursor-pointer shadow-sm active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
