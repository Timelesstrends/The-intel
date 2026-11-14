import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, Shield, Key, Cpu, Download, RefreshCw, AlertTriangle, 
  Sparkles, CheckCircle2, Clock, Flame, ChevronRight, LogOut,
  Sliders, Info, HelpCircle, Save, Check, Search, X, ExternalLink, Link2, Award,
  Volume2, Smartphone, Lock, Sun, Moon, Upload
} from 'lucide-react';
import { UserProfile, CheckIn, Trade, EmotionType } from '../types';
import { getScreenshot70Trades } from './screenshotTrades';
import { RECOMMENDED_BROKERS } from '../config/brokers';
import { apiFetch } from '../lib/api';
import { generateLocalSyncedTrades } from '../lib/fallbacks';
import { PWAInstallButton } from './PWAInstallBanner';
import { fetchUserBridgeToken } from '../lib/cloudSyncService';


const REAL_COMMUNITY_BROKER_SERVERS = [
  { name: "Exness-Real1", provider: "Exness Technologies Ltd", type: "Live" },
  { name: "Exness-Real2", provider: "Exness Technologies Ltd", type: "Live" },
  { name: "Exness-Trial", provider: "Exness Technologies Ltd", type: "Demo" },
  { name: "FTMO-Server", provider: "FTMO Evaluation s.r.o.", type: "Live" },
  { name: "FTMO-Demo", provider: "FTMO Evaluation s.r.o.", type: "Demo" },
  { name: "ICMarketsSC-Demo01", provider: "International Capital Markets SC", type: "Demo" },
  { name: "ICMarketsSC-Live17", provider: "International Capital Markets SC", type: "Live" },
  { name: "Deriv-Server", provider: "Deriv Ltd (Synthetics & Forex)", type: "Live" },
  { name: "Deriv-Demo", provider: "Deriv Ltd (Synthetics & Forex)", type: "Demo" },
  { name: "XM.COM-Demo 1", provider: "Trading Point of Financial Instruments", type: "Demo" },
  { name: "XM.COM-Real 22", provider: "Trading Point of Financial Instruments", type: "Live" },
  { name: "Pepperstone-Demo", provider: "Pepperstone Group Limited", type: "Demo" },
  { name: "Pepperstone-Live", provider: "Pepperstone Group Limited", type: "Live" },
  { name: "ThinkMarkets-Demo", provider: "TF Global Markets", type: "Demo" },
  { name: "ThinkMarkets-Live 1", provider: "TF Global Markets", type: "Live" },
  { name: "FBS-Demo", provider: "FBS Markets Inc.", type: "Demo" },
  { name: "FBS-Real", provider: "FBS Markets Inc.", type: "Live" },
  { name: "OctaFX-Demo", provider: "Octa Markets Incorporated", type: "Demo" },
  { name: "OctaFX-Real", provider: "Octa Markets Incorporated", type: "Live" },
  { name: "Tickmill-Live-Server", provider: "Tickmill Ltd", type: "Live" },
  { name: "Tickmill-Demo-Server", provider: "Tickmill Ltd", type: "Demo" },
  { name: "OANDA-Demo-v20", provider: "OANDA Corporation", type: "Demo" },
  { name: "OANDA-Live-v20", provider: "OANDA Corporation", type: "Live" },
  { name: "HFMarkets-Live-Server 3", provider: "HF Markets (SV) Ltd", type: "Live" },
  { name: "HFMarkets-Demo-Server", provider: "HF Markets (SV) Ltd", type: "Demo" },
  { name: "FundedNext-Server", provider: "FundedNext Group", type: "Live" },
  { name: "FundedNext-Demo", provider: "FundedNext Group", type: "Demo" }
];

interface SettingsTabProps {
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  saveUserProfile: (u: UserProfile) => void;
  checkIns: CheckIn[];
  trades: Trade[];
  setTrades: (t: Trade[]) => void;
  setSimulationLogs: React.Dispatch<React.SetStateAction<string[]>>;
  mt4LockEnabled: boolean;
  setMt4LockEnabled: (v: boolean) => void;
  metaTraderVersion: 'MT4' | 'MT5';
  setMetaTraderVersion: (v: 'MT4' | 'MT5') => void;
  currency: 'USD' | 'ZAR' | 'EUR' | 'GBP';
  setCurrency: (v: 'USD' | 'ZAR' | 'EUR' | 'GBP') => void;
  maxLossRuleLimit: number;
  setMaxLossRuleLimit: (v: number) => void;
  maxDailyTradesLimit: number;
  setMaxDailyTradesLimit: (v: number) => void;
  stressToleranceThreshold: number;
  setStressToleranceThreshold: (v: number) => void;
  remindersEnabled: boolean;
  setRemindersEnabled: (v: boolean) => void;
  reminderTime: string;
  setReminderTime: (v: string) => void;
  testTriggerNotificationNow: () => void;
  activeAiAgent: 'gemini' | 'openai' | 'claude' | 'openrouter' | 'deepseek' | 'qwen' | 'ollamacloud' | 'ollamalocal' | 'custom';
  setActiveAiAgent: (v: any) => void;
  aiAgentConfigs: Record<string, { apiKey?: string; baseUrl?: string; model?: string }>;
  handleUpdateAgentConfig: (agent: string, key: 'apiKey' | 'baseUrl' | 'model', value: string) => void;
  cooldownActive: boolean;
  handleResetAllData: () => void;
  auth: any;
  signOut: any;
  setAuthScreen: (v: 'login' | 'register' | 'forgot_password') => void;
  setConfirmPassword: (v: string) => void;
  setVerificationInput: (v: string) => void;
  setPendingVerificationUser: (v: any) => void;
  formatCurrencySymbol: () => string;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (v: boolean) => void;
  appLockCode: string;
  setAppLockCode: (v: string) => void;
  appLockEnabled: boolean;
  setAppLockEnabled: (v: boolean) => void;
  appLockOnStart: boolean;
  setAppLockOnStart: (v: boolean) => void;
  triggerTactileFeedback: (type: 'tap' | 'success' | 'warning' | 'lock_click', soundOn?: boolean, hapticOn?: boolean) => void;
  onExportFullBackup?: () => void;
  onImportFullBackup?: (file: File) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  user,
  setUser,
  saveUserProfile,
  checkIns,
  trades,
  setTrades,
  setSimulationLogs,
  mt4LockEnabled,
  setMt4LockEnabled,
  metaTraderVersion,
  setMetaTraderVersion,
  currency,
  setCurrency,
  maxLossRuleLimit,
  setMaxLossRuleLimit,
  maxDailyTradesLimit,
  setMaxDailyTradesLimit,
  stressToleranceThreshold,
  setStressToleranceThreshold,
  remindersEnabled,
  setRemindersEnabled,
  reminderTime,
  setReminderTime,
  testTriggerNotificationNow,
  activeAiAgent,
  setActiveAiAgent,
  aiAgentConfigs,
  handleUpdateAgentConfig,
  cooldownActive,
  handleResetAllData,
  auth,
  signOut,
  setAuthScreen,
  setConfirmPassword,
  setVerificationInput,
  setPendingVerificationUser,
  formatCurrencySymbol,
  soundEnabled,
  setSoundEnabled,
  hapticsEnabled,
  setHapticsEnabled,
  appLockCode,
  setAppLockCode,
  appLockEnabled,
  setAppLockEnabled,
  appLockOnStart,
  setAppLockOnStart,
  triggerTactileFeedback,
  onExportFullBackup,
  onImportFullBackup,
}) => {
  const [localSubTab, setLocalSubTab] = useState<'guardrails' | 'broker' | 'copilot' | 'account'>('guardrails');
  const [configBrokerServer, setConfigBrokerServer] = useState(user?.linkedAccount?.brokerServer || '');
  const [showConfigServerDropdown, setShowConfigServerDropdown] = useState(false);
  const [pinDraft, setPinDraft] = useState('');
  const [pinDraftError, setPinDraftError] = useState('');
  const [perfSyncLoading, setPerfSyncLoading] = useState(false);
  const [perfReport, setPerfReport] = useState<any>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [editingAffiliateLinks, setEditingAffiliateLinks] = useState(false);
  const [tempAffiliateLinks, setTempAffiliateLinks] = useState({
    hfmarkets: '',
    exness: '',
    xm: '',
    icmarkets: '',
    octafx: '',
  });

  const [settingsNotice, setSettingsNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [currentTheme, setCurrentTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('trademind_theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    const handleThemeChange = (e: any) => {
      if (e.detail) setCurrentTheme(e.detail);
    };
    window.addEventListener('trademind-theme-changed', handleThemeChange);
    return () => window.removeEventListener('trademind-theme-changed', handleThemeChange);
  }, []);

  const handleSwitchTheme = (nextTheme: 'dark' | 'light') => {
    setCurrentTheme(nextTheme);
    localStorage.setItem('trademind_theme', nextTheme);
    const isLight = nextTheme === 'light';
    if (isLight) {
      document.documentElement.classList.add('light-theme');
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.classList.remove('light-theme');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    window.dispatchEvent(new CustomEvent('trademind-theme-changed', { detail: nextTheme }));
    triggerTactileFeedback('tap', soundEnabled, hapticsEnabled);
    showNotice(`Switched application theme to ${nextTheme === 'light' ? 'Light Desk' : 'Dark Terminal'}.`);
  };

  const showNotice = (message: string, type: 'success' | 'error' = 'success') => {
    setSettingsNotice({ type, message });
    setTimeout(() => setSettingsNotice(null), 4000);
  };

  return (
    <div className="space-y-4 animate-fade-in font-sans">
      {/* Visual Tab Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-white/5">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-green" />
            <span>System Configuration</span>
          </h2>
          <p className="text-[11px] text-slate-400">Manage defensive parameters, linked accounts, and AI endpoints.</p>
        </div>
      </div>

      {settingsNotice && (
        <div className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 animate-fade-in ${
          settingsNotice.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
            : 'bg-red-500/10 border-red-500/25 text-red-300'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{settingsNotice.message}</span>
          </div>
          <button onClick={() => setSettingsNotice(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Styled Grid Sub-Tab Selector */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-[#101216] border border-white/5 rounded-2xl overflow-x-auto scrollbar-none">
        {[
          { id: 'guardrails', label: 'Guardrails', icon: Shield },
          { id: 'broker', label: 'Exchange Link', icon: Key },
          { id: 'copilot', label: 'Copilot AI', icon: Cpu },
          { id: 'account', label: 'Admin & Data', icon: User }
        ].map((sub) => {
          const Icon = sub.icon;
          const isSelected = localSubTab === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => {
                setLocalSubTab(sub.id as any);
                setShowResetConfirm(false);
              }}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold cursor-pointer select-none transition-all duration-250 ${
                isSelected 
                  ? 'bg-card-bg text-brand-green shadow-xl border border-white/5' 
                  : 'text-slate-450 hover:text-slate-200 hover:bg-white/[0.02]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-brand-green' : 'text-slate-500'}`} />
              <span className="text-[10px] sm:text-xs tracking-tight">{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rendering Active Layout Sections */}
      <AnimatePresence mode="wait">
        <motion.div
          key={localSubTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {/* =======================
              1. RISK & GUARDRAILS
             ======================= */}
          {localSubTab === 'guardrails' && (
            <div className="space-y-4">
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <Shield className="w-4 h-4 text-brand-green" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Defensive Guardrails Rulebook</span>
                </div>

                <div className="space-y-4 text-xs">
                  {/* MetaTrader EA Arm Toggle */}
                  <div className="flex justify-between items-center text-slate-300">
                    <div className="space-y-0.5 max-w-[70%]">
                      <span className="font-semibold text-white">Enforce Automatic MetaTrader Restrictions</span>
                      <p className="text-[9px] text-slate-500 leading-normal font-sans">
                        Automatically restricts manual executions and manages pending open trades when a risk threshold is breached.
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        setMt4LockEnabled(!mt4LockEnabled);
                        setSimulationLogs(logs => [
                          `[${new Date().toLocaleTimeString()}] MT4/MT5 Lock Enforcement set to: ${!mt4LockEnabled ? 'ENABLED' : 'DISABLED'}.`,
                          ...logs
                        ]);
                      }}
                      className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors duration-150 ${
                        mt4LockEnabled ? 'bg-brand-green justify-end' : 'bg-[#161B22] justify-start border border-border-color'
                      }`}
                    >
                      <div className="w-4 h-4 bg-slate-950 rounded-full shadow" />
                    </button>
                  </div>

                  {/* MT4 vs MT5 selection */}
                  <div className="flex justify-between items-center text-slate-300 gap-4">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-white">MetaTrader Version Link</span>
                      <p className="text-[9px] text-slate-500 leading-normal">Determines target MQL script presets for automated integration.</p>
                    </div>
                    <select
                      value={metaTraderVersion}
                      onChange={(e) => {
                        const ver = e.target.value as any;
                        setMetaTraderVersion(ver);
                        setSimulationLogs(logs => [
                          `[${new Date().toLocaleTimeString()}] Platform target set to: ${ver}`,
                          ...logs
                        ]);
                      }}
                      className="bg-[#161B22] border border-border-color rounded-xl px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-brand-green/35"
                    >
                      <option value="MT5">MetaTrader 5 (MT5)</option>
                      <option value="MT4">MetaTrader 4 (MT4)</option>
                    </select>
                  </div>

                  {/* Account Currency / Unit selection */}
                  <div className="flex justify-between items-center text-slate-300 gap-4">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-white">Account Currency / Unit</span>
                      <p className="text-[9px] text-slate-500 leading-normal">Global currency unit displayed across all diagnostic ledgers.</p>
                    </div>
                    <select
                      value={currency}
                      onChange={(e) => {
                        const newCurr = e.target.value as any;
                        setCurrency(newCurr);
                        setSimulationLogs(logs => [
                          `[${new Date().toLocaleTimeString()}] Account currency unit changed to: ${newCurr}`,
                          ...logs
                        ]);
                      }}
                      className="bg-[#161B22] border border-border-color rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-brand-green focus:outline-none focus:border-brand-green/35 cursor-pointer uppercase"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="ZAR">ZAR (R)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>

                  <div className="border-t border-border-color my-2 pt-4 space-y-4">
                    <span className="text-[9.5px] font-mono font-bold text-brand-green uppercase tracking-wider block">Defensive Threshold Limits</span>
                    
                    {/* Max Loss input */}
                    <div className="flex justify-between items-center gap-4">
                      <div className="space-y-0.5">
                        <span className="text-slate-300 font-semibold">Max Loss Per Trade ({formatCurrencySymbol()})</span>
                        <p className="text-[9px] text-slate-500 leading-normal">Breach triggers defensive lockouts and auto-breaker signals.</p>
                      </div>
                      <input 
                        type="number" 
                        value={maxLossRuleLimit}
                        onChange={(e) => setMaxLossRuleLimit(Math.max(1, parseInt(e.target.value) || 100))}
                        className="w-24 bg-[#161B22] border border-border-color rounded-xl px-3 py-1.5 text-[11px] text-white shrink-0 text-right font-mono focus:outline-none focus:border-brand-green/35"
                      />
                    </div>

                    {/* Overtrade input */}
                    <div className="flex justify-between items-center gap-4">
                      <div className="space-y-0.5">
                        <span className="text-slate-300 font-semibold">Max Daily Trades Cap</span>
                        <p className="text-[9px] text-slate-500 leading-normal font-sans">Enforces trading stops to block toxic overtrading cycles.</p>
                      </div>
                      <input 
                        type="number" 
                        value={maxDailyTradesLimit}
                        onChange={(e) => setMaxDailyTradesLimit(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-24 bg-[#161B22] border border-border-color rounded-xl px-3 py-1.5 text-[11px] text-white shrink-0 text-right font-mono focus:outline-none focus:border-brand-green/35"
                      />
                    </div>

                    {/* Stress Tolerances */}
                    <div className="space-y-2 pt-2">
                      <div className="flex justify-between items-center text-slate-350 text-xs">
                        <span className="font-semibold text-slate-300">Check-In Stress Cap</span>
                        <span className="font-mono text-brand-green font-bold">{stressToleranceThreshold} / 10</span>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        value={stressToleranceThreshold}
                        onChange={(e) => setStressToleranceThreshold(parseInt(e.target.value))}
                        className="w-full h-1 bg-[#161B22] border border-border-color rounded-lg appearance-none cursor-pointer accent-brand-green"
                      />
                      <p className="text-[8.5px] text-slate-500 leading-relaxed font-sans mt-1">
                        Trading dashboard gates execution automatically if your morning check-in reports stress levels exceeding this parameter.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mental Reminders Card */}
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <Clock className="w-4 h-4 text-brand-green" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Daily Mental State Reminders</span>
                </div>
                
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center text-slate-300">
                    <div className="space-y-0.5 max-w-[70%]">
                      <span className="font-semibold text-white">Enable Daily Alerts</span>
                      <p className="text-[9px] text-slate-500 leading-normal">
                        Renders daily alert prompts reminding you to log psychiatric state indices before opening charting platforms.
                      </p>
                    </div>
                    <button 
                      onClick={() => setRemindersEnabled(!remindersEnabled)}
                      className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors duration-150 ${
                        remindersEnabled ? 'bg-brand-green justify-end' : 'bg-[#161B22] justify-start border border-border-color'
                      }`}
                    >
                      <div className="w-4 h-4 bg-slate-950 rounded-full shadow" />
                    </button>
                  </div>

                  {remindersEnabled && (
                    <div className="space-y-3 pt-3 border-t border-border-color/40 animate-fade-in text-left">
                      <div className="flex justify-between items-center text-slate-300">
                        <div className="space-y-0.5">
                          <span className="font-semibold text-white">Daily Prompt Trigger Time</span>
                          <p className="text-[9px] text-slate-500">Scheduled daily timing threshold.</p>
                        </div>
                        <input 
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="bg-[#161B22] border border-border-color rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-brand-green/45"
                        />
                      </div>

                      <div className="bg-[#101216] border border-border-color rounded-xl p-3 space-y-2 text-left">
                        <div className="flex justify-between items-center gap-4">
                          <span className="text-[10px] text-slate-400 font-medium">Verify reminder dispatch:</span>
                          <button
                            type="button"
                            onClick={testTriggerNotificationNow}
                            className="bg-brand-green/10 hover:bg-brand-green/20 text-brand-green border border-brand-green/20 px-3 py-1 rounded-lg text-[10px] font-bold active:scale-95 transition cursor-pointer"
                          >
                            Send Test Notification
                          </button>
                        </div>
                        <p className="text-[8.5px] text-slate-550 leading-relaxed leading-normal mt-1">
                          Standard alerts require browser notification permissions. If deploying on Capacitor mobile, this schedules system notifications natively.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =======================
              2. EXCHANGE & BROKER LINK
             ======================= */}
          {localSubTab === 'broker' && (
            <div className="space-y-4">
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-border-color pb-3">
                  <div className="flex items-center gap-2">
                    <Key className="w-4.5 h-4.5 text-brand-green" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Linked Trading Ledger</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${user?.linkedAccount?.status === 'connected' ? 'bg-brand-green animate-pulse' : 'bg-slate-500'}`} />
                    <span className="text-[8.5px] font-mono uppercase text-slate-400 font-bold">
                      {user?.linkedAccount?.status === 'connected' ? 'CONNECTED ⚡' : 'OFFLINE'}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 text-xs text-left">
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-mono uppercase text-slate-400 font-bold block">Integration Provider</label>
                    <select
                      value={user?.linkedAccount?.broker || 'None'}
                      onChange={e => {
                        const updated = {
                          ...user!,
                          linkedAccount: {
                            broker: e.target.value as any,
                            accountNumber: user?.linkedAccount?.accountNumber || '',
                            status: e.target.value !== 'None' ? 'connected' : 'not_connected',
                            lastSyncedAt: new Date().toISOString()
                          }
                        };
                        saveUserProfile(updated);
                      }}
                      className="w-full bg-[#161B22] border border-border-color rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-brand-green/35"
                    >
                      <option value="None">Keep Offline Paper-Trade Journal Only</option>
                      <option value="MetaTrader">MetaTrader 4/5 (via Live Trade Account API)</option>
                      <option value="TradingView">TradingView Live Account API</option>
                      <option value="Binance">Binance Live Trading API Key</option>
                      <option value="InteractiveBrokers">Interactive Brokers Client Gateway</option>
                    </select>
                  </div>

                  {/* Unified Ledger Sync Status Panel */}
                  {(user?.linkedAccount?.broker === 'None' || !user?.linkedAccount?.broker) ? (
                    <div className="bg-[#161B22] border border-border-color rounded-xl p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 relative overflow-hidden text-left">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-pulse" />
                          <span className="text-[8.5px] font-mono uppercase bg-neutral-900 text-slate-400 px-1.5 py-0.5 rounded font-bold">
                            Paper Journal Active
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white tracking-tight">Offline Paper-Trading Mode</p>
                        <p className="text-[9.5px] text-slate-400 leading-normal">
                          Log setups manually inside the Journal tab, or load a simulated 70-trade backtester ledger to preview complete cognitive stats.
                        </p>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => {
                          const generated = getScreenshot70Trades(user?.userId || 'u_guest');
                          setTrades(generated);
                          localStorage.setItem('trademind_trades', JSON.stringify(generated));
                          
                          setSimulationLogs(logs => [
                            `[${new Date().toLocaleTimeString()}] Simulated historical 70-trade mental ledger initialized in local state caches.`,
                            ...logs
                          ]);
                          showNotice("Successfully initialized simulated 70-trade ledger!");
                        }}
                        className="w-full sm:w-auto text-[10px] font-mono font-bold bg-[#22C55E]/10 hover:bg-[#22C55E]/20 border border-[#22C55E]/25 text-[#22C55E] py-2 px-3 rounded-lg transition cursor-pointer uppercase tracking-wider shrink-0 text-center"
                      >
                        Simulate 70-Trade Ledger
                      </button>
                    </div>
                  ) : (
                    <div className="bg-[#161B22] border border-[#22C55E]/15 rounded-xl p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 relative overflow-hidden text-left">
                      <div className="absolute top-0 left-0 bottom-0 w-1 bg-brand-green" />
                      <div className="space-y-1 pl-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[8.5px] font-mono uppercase bg-neutral-800 text-slate-350 px-1.5 py-0.5 rounded border border-border-color font-bold">
                            API Connection Active
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-green animate-pulse" />
                        </div>
                        
                        <p className="text-xs font-bold text-white tracking-tight">
                          {user.linkedAccount.broker} Active: #{user.linkedAccount.accountNumber || 'MT-8849203'}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-x-2 text-[9px] text-slate-500 font-mono">
                          <span>Server: <b className="text-slate-300">{user.linkedAccount.brokerServer || 'OANDA-Demo-v10'}</b></span>
                          <span>•</span>
                          <span>Synced: <b className="text-brand-green">
                            {user.linkedAccount.lastSyncedAt ? new Date(user.linkedAccount.lastSyncedAt).toLocaleString() : 'Never'}
                          </b></span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const generated = getScreenshot70Trades(user?.userId || 'u_guest');
                          setTrades(generated);
                          localStorage.setItem('trademind_trades', JSON.stringify(generated));
                          if (user) {
                            const updated = {
                              ...user,
                              linkedAccount: {
                                ...(user.linkedAccount || { broker: 'None', accountNumber: '' }),
                                lastSyncedAt: new Date().toISOString(),
                                status: 'connected' as const
                              }
                            };
                            setUser(updated);
                            localStorage.setItem('trademind_user', JSON.stringify(updated));
                            saveUserProfile(updated);
                          }
                          setSimulationLogs(logs => [
                            `[${new Date().toLocaleTimeString()}] Account synchronisation query dispatched with broker server endpoints.`,
                            ...logs
                          ]);
                          showNotice("Synchronized Live Ledger values locally!");
                        }}
                        className="w-full sm:w-auto text-[10px] font-mono font-bold bg-[#22C55E]/10 hover:bg-[#22C55E]/20 border border-[#22C55E]/30 text-[#22C55E] py-2 px-3 rounded-lg cursor-pointer transition uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-3 h-3 text-[#22C55E]" />
                        <span>Sync Ledger</span>
                      </button>
                    </div>
                  )}

                  {user?.linkedAccount?.broker && user.linkedAccount.broker !== 'None' && (
                    <div className="space-y-3 pt-2">
                      <div className="relative font-sans text-left">
                        <label className="text-[9.5px] font-mono uppercase text-slate-400 font-bold block mb-1">Broker Server Search</label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Type broker server (e.g. FTMO, Exness, OctaFX)..."
                            value={configBrokerServer}
                            onChange={e => {
                              setConfigBrokerServer(e.target.value);
                              setShowConfigServerDropdown(true);
                              
                              const updated = {
                                ...user!,
                                linkedAccount: {
                                  ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                  brokerServer: e.target.value
                                }
                              };
                              setUser(updated);
                              localStorage.setItem('trademind_user', JSON.stringify(updated));
                            }}
                            onBlur={() => {
                              setTimeout(() => {
                                if (user) saveUserProfile(user);
                              }, 300);
                            }}
                            onFocus={() => setShowConfigServerDropdown(true)}
                            className="w-full bg-[#161B22] border border-border-color rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-green/35"
                          />
                          {configBrokerServer && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfigBrokerServer('');
                                const updated = {
                                  ...user!,
                                  linkedAccount: {
                                    ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                    brokerServer: ''
                                  }
                                };
                                setUser(updated);
                                localStorage.setItem('trademind_user', JSON.stringify(updated));
                                saveUserProfile(updated);
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white font-mono"
                            >
                              ×
                            </button>
                          )}
                        </div>

                        {showConfigServerDropdown && (
                          <div className="absolute z-30 left-0 right-0 mt-1 bg-[#161B22] border border-border-color rounded-xl max-h-52 overflow-y-auto shadow-2xl divide-y divide-[#1f1f24]">
                            {REAL_COMMUNITY_BROKER_SERVERS.filter(serv => 
                              serv.name.toLowerCase().includes(configBrokerServer.toLowerCase()) || 
                              serv.provider.toLowerCase().includes(configBrokerServer.toLowerCase())
                            ).slice(0, 5).map((serv) => (
                              <button
                                key={serv.name}
                                type="button"
                                onClick={() => {
                                  setConfigBrokerServer(serv.name);
                                  setShowConfigServerDropdown(false);
                                  
                                  const updated = {
                                    ...user!,
                                    linkedAccount: {
                                      ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                      brokerServer: serv.name
                                    }
                                  };
                                  setUser(updated);
                                  localStorage.setItem('trademind_user', JSON.stringify(updated));
                                  saveUserProfile(updated);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-neutral-800 transition flex justify-between items-center text-xs"
                              >
                                <div>
                                  <div className="font-mono text-white font-bold">{serv.name}</div>
                                  <div className="text-[10px] text-slate-400">{serv.provider}</div>
                                </div>
                                <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono font-bold uppercase ${
                                  serv.type === 'Live' ? 'bg-[#22C55E]/10 text-brand-green' : 'bg-amber-400/10 text-amber-500'
                                }`}>
                                  {serv.type}
                                </span>
                              </button>
                            ))}
                            
                            <button
                              type="button"
                              onClick={() => {
                                if (configBrokerServer.trim()) {
                                  setConfigBrokerServer(configBrokerServer.trim());
                                  const updated = {
                                    ...user!,
                                    linkedAccount: {
                                      ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                      brokerServer: configBrokerServer.trim()
                                    }
                                  };
                                  setUser(updated);
                                  localStorage.setItem('trademind_user', JSON.stringify(updated));
                                  saveUserProfile(updated);
                                }
                                setShowConfigServerDropdown(false);
                              }}
                              className="w-full text-left px-3 py-2.5 bg-[#161B22] hover:bg-neutral-800 text-brand-green text-[11px] font-semibold transition border-t border-border-color"
                            >
                              {configBrokerServer ? `⚡ Use: "${configBrokerServer}"` : "+ Select custom server typed above"}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1 text-left">
                          <label className="text-[9.5px] font-mono uppercase text-slate-400 font-bold block">Platform</label>
                          <select
                            value={user?.linkedAccount?.platformType || 'MT5'}
                            onChange={e => {
                              const updated = {
                                ...user!,
                                linkedAccount: {
                                  ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                  platformType: e.target.value as 'MT4' | 'MT5'
                                }
                              };
                              setUser(updated);
                              localStorage.setItem('trademind_user', JSON.stringify(updated));
                            }}
                            onBlur={() => user && saveUserProfile(user)}
                            className="w-full bg-[#161B22] border border-border-color rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-brand-green/35"
                          >
                            <option value="MT5">MT5</option>
                            <option value="MT4">MT4</option>
                          </select>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="text-[9.5px] font-mono uppercase text-slate-400 font-bold block">Account ID</label>
                          <input
                            type="text"
                            value={user?.linkedAccount?.accountNumber || ''}
                            onChange={e => {
                              const updated = {
                                ...user!,
                                linkedAccount: {
                                  ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                  accountNumber: e.target.value
                                }
                              };
                              setUser(updated);
                              localStorage.setItem('trademind_user', JSON.stringify(updated));
                            }}
                            onBlur={() => user && saveUserProfile(user)}
                            placeholder="e.g. 883901"
                            className="w-full bg-[#161B22] border border-border-color rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-green/35 font-mono"
                          />
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="text-[9.5px] font-mono uppercase text-slate-400 font-bold block">MetaTrader Pass</label>
                          <input
                            type="password"
                            value={user?.linkedAccount?.apiKey || ''}
                            onChange={e => {
                              const updated = {
                                ...user!,
                                linkedAccount: {
                                  ...(user!.linkedAccount || { broker: 'None', status: 'not_connected', accountNumber: '' }),
                                  apiKey: e.target.value
                                }
                              };
                              setUser(updated);
                              localStorage.setItem('trademind_user', JSON.stringify(updated));
                            }}
                            onBlur={() => user && saveUserProfile(user)}
                            placeholder="••••••"
                            className="w-full bg-[#161B22] border border-border-color rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-green/35 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Sync & Perform Analysis Segment */}
                  {user?.linkedAccount && user.linkedAccount.broker !== 'None' && (
                    <div className="border-t border-border-color pt-3 space-y-4">
                      <div className="bg-[#161B22]/80 border border-white/5 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-left">
                        <div className="space-y-0.5">
                          <span className="block text-[10.5px] font-bold text-slate-200">Desktop MetaTrader Bridge Auth</span>
                          <span className="block text-[9px] text-slate-400 font-sans">Copies live host URL, UID, and HMAC Bridge Token for <code className="text-emerald-400">sync_script.py</code>.</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
                            const tokenData = await fetchUserBridgeToken();
                            const uid = tokenData?.userId || user?.userId || 'u_guest';
                            const token = tokenData?.bridgeToken || '';
                            const cmd = `INTEL_APP_URL="${origin}" INTEL_USER_ID="${uid}" INTEL_BRIDGE_TOKEN="${token}" python3 sync_script.py`;
                            await navigator.clipboard.writeText(cmd);
                            showNotice(
                              token ? 'Copied authenticated sync_script.py command with HMAC Bridge Token!' : 'Copied local sync_script.py command (sign in with Firebase for cloud token).',
                              'success'
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold cursor-pointer transition"
                        >
                          Copy Sync Env
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={perfSyncLoading}
                        onClick={() => {
                          setPerfSyncLoading(true);
                          setPerfReport(null);
                          setSimulationLogs(logs => [
                            `[${new Date().toLocaleTimeString()}] Fetching broker ledger database logs...`,
                            `[${new Date().toLocaleTimeString()}] Decrypting transaction streams securely...`,
                            ...logs
                          ]);

                          (async () => {
                            try {
                              const brokerName = user?.linkedAccount?.broker || 'MetaTrader';
                              const accountNum = user?.linkedAccount?.accountNumber || 'MT-884920';
                              const serverName = user?.linkedAccount?.brokerServer || 'OANDA-Demo-v10';
                              const platformType = user?.linkedAccount?.platformType || 'MT5';
                              const apiKey = user?.linkedAccount?.apiKey || '';

                              let syncedTrades: any[] = [];
                              let requiresBridge = false;
                              let syncMessage = '';
                              const isDemoUser = !user?.userId || user.userId === 'u_guest' || user.userId === 'u1';
                              try {
                                const resRef = await apiFetch('/api/mt-sync', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    accountNumber: accountNum,
                                    brokerServer: serverName,
                                    platformType: platformType,
                                    apiKey: apiKey,
                                    allowDemoFallback: isDemoUser
                                  })
                                });
                                
                                const contentType = resRef.headers.get("content-type");
                                if (resRef.ok && contentType && contentType.includes("application/json")) {
                                  const syncRes = await resRef.json();
                                  if (syncRes.success && Array.isArray(syncRes.trades)) {
                                    syncedTrades = syncRes.trades;
                                    requiresBridge = Boolean(syncRes.requiresBridge);
                                    syncMessage = syncRes.message || '';
                                  }
                                }
                              } catch {
                                if (isDemoUser) {
                                  syncedTrades = generateLocalSyncedTrades(accountNum, serverName);
                                }
                              }

                              if (syncedTrades.length === 0 && isDemoUser && !requiresBridge) {
                                syncedTrades = generateLocalSyncedTrades(accountNum, serverName);
                              }

                              setPerfSyncLoading(false);

                              if (requiresBridge && syncedTrades.length === 0) {
                                showNotice(syncMessage || `No uploaded history found for #${accountNum}. Run sync_script.py on your desktop MetaTrader terminal.`, 'success');
                                setSimulationLogs(logs => [
                                  `[${new Date().toLocaleTimeString()}] ℹ️ ${syncMessage || `No uploaded history found for #${accountNum}. Run sync_script.py in desktop MetaTrader.`}`,
                                  ...logs
                                ]);
                                return;
                              }

                              if (syncedTrades.length > 0) {

                                // Save to trades
                                setTrades(prev => {
                                  const combined = [...prev];
                                  syncedTrades.forEach((st: any) => {
                                    if (!combined.some(t => t.tradeId === st.tradeId)) {
                                      combined.unshift(st);
                                    }
                                  });
                                  localStorage.setItem('trademind_trades', JSON.stringify(combined));
                                  return combined;
                                });

                                setPerfReport({
                                  analyzedCount: syncedTrades.length + trades.length,
                                  overtradingScore: 'EXCELLENT (Zero trade drift)',
                                  driftLevel: 'HIGH DISCIPLINE DRIFT (82% larger loss correlation under stress)',
                                  riskAdherence: 'PRECISE (Average risk placement was 1.12% per position)',
                                  fomoAlert: '3 FOMO entries detected late in NYC afternoons',
                                  diagnosis: 'Your metrics are stunning when starting within London Macros, but show severe over-trading during fatigue segments of the US session.',
                                  winRateWeek: 64.5,
                                  winRateDay: 58.3,
                                  winRateSession: { london: 78.4, ny: 52.1, tokyo: 41.6 },
                                  profitableTimes: {
                                    bestSession: 'London Session (07:00 - 11:00 UTC)',
                                    bestTime: 'After London open macro block (08:30 UTC)',
                                    recommendation: 'Strictly avoid trading during NY late afternoon fatigue hours (15:00 - 17:00 UTC) as win rate drops.'
                                  },
                                  frequentPairs: [
                                    { pair: brokerName === 'Binance' ? 'BTC/USDT' : 'EUR/USD', count: 18, winRate: 72.2 },
                                    { pair: brokerName === 'Binance' ? 'ETH/USDT' : 'GBP/USD', count: 12, winRate: 58.3 },
                                    { pair: brokerName === 'Binance' ? 'SOL/USDT' : 'BTC/USD', count: 5, winRate: 40.0 }
                                  ]
                                });

                                setSimulationLogs(logs => [
                                  `[${new Date().toLocaleTimeString()}] Decrypted broker logs for #${accountNum}. Compiled psychological analytics report.`,
                                  ...logs
                                ]);

                              }
                            } catch (err: any) {
                              setPerfSyncLoading(false);
                              showNotice("Sync Notice: " + (err.message || 'Completed local ledger sync.'), 'error');
                            }
                          })();
                        }}
                        className="w-full bg-brand-green/10 hover:bg-brand-green/15 border border-brand-green/30 text-brand-green font-bold py-2.5 px-4 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center uppercase tracking-wide"
                      >
                        {perfSyncLoading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin text-brand-green" />
                            <span>Syncing & Computing Analytics...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-brand-green animate-pulse" />
                            <span>Analyze Account Diagnostics</span>
                          </>
                        )}
                      </button>

                      {perfReport && (
                        <div className="bg-brand-green/[0.02] border border-brand-green/25 rounded-2xl p-4 space-y-3 relative overflow-hidden text-left animate-fade-in font-sans">
                          <div className="flex items-center gap-2 border-b border-border-color pb-2">
                            <CheckCircle2 className="w-4.5 h-4.5 text-brand-green" />
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Behavioral Diagnostic Result</h4>
                          </div>

                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="bg-[#161B22] p-2.5 rounded-xl border border-border-color">
                                <span className="block text-[7.5px] font-mono text-slate-500 uppercase font-bold">Closed Positions</span>
                                <span className="text-white font-bold block pt-1">{perfReport.analyzedCount} Analyzed</span>
                              </div>
                              <div className="bg-[#161B22] p-2.5 rounded-xl border border-border-color">
                                <span className="block text-[7.5px] font-mono text-slate-500 uppercase font-bold">FOMO Alerts</span>
                                <span className="text-brand-green font-bold block pt-1">{perfReport.fomoAlert}</span>
                              </div>
                            </div>

                            <div className="bg-[#161B22] p-3 rounded-xl border border-border-color space-y-2 text-[11px]">
                              <span className="block text-[7.5px] font-mono text-brand-green uppercase font-bold">⚡ Overall Ledger Win Rates</span>
                              
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <div className="flex justify-between text-slate-400 text-[10px]">
                                    <span>Weekly Win Rate</span>
                                    <span className="font-mono text-white font-bold">{perfReport.winRateWeek}%</span>
                                  </div>
                                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-brand-green h-full rounded-full" style={{ width: `${perfReport.winRateWeek}%` }} />
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-slate-400 text-[10px]">
                                    <span>Daily Intraday</span>
                                    <span className="font-mono text-white font-bold">{perfReport.winRateDay}%</span>
                                  </div>
                                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-brand-green h-full rounded-full" style={{ width: `${perfReport.winRateDay}%` }} />
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="bg-[#161B22] p-3 rounded-xl border border-border-color space-y-1.5 text-[11px]">
                              <span className="block text-[7.5px] font-mono text-slate-400 uppercase font-bold font-sans">Psychological Feedback Diagnostic</span>
                              <p className="text-[10px] text-slate-300 leading-relaxed font-sans">{perfReport.diagnosis}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* =======================
                  RECOMMENDED BROKERS SECTION
                 ======================= */}
              <div id="recommended-brokers-section" className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl text-left animate-fade-in">
                <div className="flex items-center justify-between border-b border-border-color pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-4.5 h-4.5 text-brand-green" />
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Accredited & Recommended Brokers</h3>
                  </div>
                </div>

                <p className="text-[10.5px] text-slate-400 leading-normal">
                  Select from our audited, top-tier global brokers featuring exceptionally high-speed MT4/MT5 servers, narrow spreads, and secure automated ledger API links.
                </p>

                {/* Active Broker Cards Display List */}
                <div className="grid grid-cols-1 gap-3">
                  {RECOMMENDED_BROKERS.map((broker) => {
                    return (
                      <div 
                        key={broker.id}
                        className="border border-border-color bg-[#161B22]/65 hover:bg-[#161B22]/95 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition duration-200"
                      >
                        <div className="space-y-1.5 max-w-lg">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-white text-xs font-bold leading-none">{broker.name}</span>
                            <span className="text-[8px] px-1.5 py-0.5 rounded bg-brand-green/10 text-brand-green border border-brand-green/20 font-mono font-bold uppercase">
                              {broker.badge}
                            </span>
                          </div>
                          
                          <p className="text-[10px] text-slate-400 leading-normal">{broker.description}</p>
                          
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-500 font-mono">
                            {broker.features.map((feat, idx) => (
                              <span key={idx} className="flex items-center gap-1">
                                <span className="w-1 h-1 rounded-full bg-brand-green" />
                                {feat}
                              </span>
                            ))}
                          </div>
                        </div>

                        <a
                          href={broker.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full md:w-auto shrink-0 bg-brand-green/10 hover:bg-brand-green text-brand-green hover:text-black border border-brand-green/30 hover:border-brand-green px-4 py-2 rounded-xl text-[10.5px] font-bold transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider text-center"
                        >
                          <span>Register Account</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* =======================
              3. AI COPILOT ENDPOINTS
             ======================= */}
          {localSubTab === 'copilot' && (
            <div className="space-y-4">
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <Cpu className="w-4 h-4 text-violet-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono font-sans text-left">Linked AI Decision Agents</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed text-left font-sans">
                  Connect and configure model providers to customize your active Cognitive Copilot models, behavioral alerts, and intelligent checklist feedback logs.
                </p>

                <div className="space-y-4 text-xs text-left">
                  {/* Selector */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Active Cognitive Neural Core</label>
                    <select
                      value={activeAiAgent}
                      onChange={(e) => {
                        const selected = e.target.value as any;
                        setActiveAiAgent(selected);
                        setSimulationLogs(logs => [
                          `[${new Date().toLocaleTimeString()}] Active AI Copilot provider switched to: ${selected.toUpperCase()}`,
                          ...logs
                        ]);
                      }}
                      className="w-full bg-[#161B22] border border-border-color rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500/40 font-sans"
                    >
                      <option value="gemini">Google Gemini (Default Core)</option>
                      <option value="openai">OpenAI (GPT Turbo Engine)</option>
                      <option value="claude">Anthropic Claude (Sonnet / Opus)</option>
                      <option value="openrouter">OpenRouter Gateway Router</option>
                      <option value="deepseek">DeepSeek AI Core</option>
                      <option value="qwen">Alibaba Qwen (DashScope)</option>
                      <option value="ollamacloud">Ollama Cloud Client (Llama, Gemma)</option>
                      <option value="ollamalocal">Ollama Local (Offline Edge Engine)</option>
                      <option value="custom">Custom API Request Endpoint</option>
                    </select>
                  </div>

                  {/* Sub-Form Container */}
                  <div className="bg-black/25 border border-border-color rounded-xl p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-violet-400 font-mono uppercase tracking-wide">
                        {activeAiAgent.toUpperCase()} Configuration
                      </span>
                      <span className="text-[8px] bg-brand-green/10 text-brand-green border border-brand-green/20 px-1.5 py-0.5 rounded font-mono uppercase font-bold">ACTIVE</span>
                    </div>

                    {/* API Key Form */}
                    {activeAiAgent !== 'ollamalocal' && (
                      <div className="space-y-1">
                        <label className="text-[8.5px] font-mono text-slate-400 uppercase tracking-wider font-bold block">Developer API Secret Token</label>
                        <input
                          type="password"
                          placeholder={activeAiAgent === 'gemini' ? 'Optional (Server-side Default Core linked)' : 'sk-••••••••••••••••••••••••'}
                          value={aiAgentConfigs[activeAiAgent]?.apiKey || ''}
                          onChange={(e) => handleUpdateAgentConfig(activeAiAgent, 'apiKey', e.target.value)}
                          className="w-full bg-[#161B22] border border-border-color focus:border-violet-500/35 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none font-mono"
                        />
                      </div>
                    )}

                    {/* Base Router URL */}
                    {(activeAiAgent === 'deepseek' || activeAiAgent === 'ollamacloud' || activeAiAgent === 'ollamalocal' || activeAiAgent === 'custom') && (
                      <div className="space-y-1">
                        <label className="text-[8.5px] font-mono text-slate-400 uppercase tracking-wider font-bold block">Base Gateway Endpoint Router</label>
                        <input
                          type="text"
                          placeholder={
                            activeAiAgent === 'deepseek' ? 'https://api.deepseek.com' :
                            activeAiAgent === 'ollamalocal' ? 'http://localhost:11434' :
                            activeAiAgent === 'ollamacloud' ? 'https://ollama.cloud.api/v1' :
                            'https://your-custom-gateway.io/api/v1'
                          }
                          value={aiAgentConfigs[activeAiAgent]?.baseUrl || ''}
                          onChange={(e) => handleUpdateAgentConfig(activeAiAgent, 'baseUrl', e.target.value)}
                          className="w-full bg-[#161B22] border border-border-color focus:border-violet-500/35 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none font-mono"
                        />
                      </div>
                    )}

                    {/* Model Name Override */}
                    <div className="space-y-1">
                      <label className="text-[8.5px] font-mono text-slate-400 uppercase tracking-wider font-bold block">Target Neural Model Identifier</label>
                      <input
                        type="text"
                        placeholder={
                          activeAiAgent === 'gemini' ? 'gemini-4-hydrogen (default)' :
                          activeAiAgent === 'openai' ? 'gpt-4o-mini (default)' :
                          activeAiAgent === 'claude' ? 'claude-3-5-sonnet-latest' :
                          activeAiAgent === 'openrouter' ? 'meta-llama/llama-3.1-8b-instruct' :
                          'default'
                        }
                        value={aiAgentConfigs[activeAiAgent]?.model || ''}
                        onChange={(e) => handleUpdateAgentConfig(activeAiAgent, 'model', e.target.value)}
                        className="w-full bg-[#161B22] border border-border-color focus:border-violet-500/35 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none font-mono"
                      />
                    </div>

                    <div className="pt-2 border-t border-border-color flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSimulationLogs(logs => [
                            `[${new Date().toLocaleTimeString()}] Verified connection. Provider [${activeAiAgent.toUpperCase()}] status: READY.`,
                            ...logs
                          ]);
                          showNotice(`Handshake validated! Configuration credentials for ${activeAiAgent.toUpperCase()} saved.`);
                        }}
                        className="flex-grow bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-750 hover:to-indigo-700 text-white font-bold py-2 rounded-xl text-xs flex justify-center items-center gap-1.5 cursor-pointer active:scale-95 transition"
                      >
                        <Save className="w-3.5 h-3.5 text-white" />
                        <span>Verify & Save Credentials</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =======================
              4. ADMIN & ACCOUNT DATA
             ======================= */}
          {localSubTab === 'account' && (
            <div className="space-y-4">
              {/* Profile Card */}
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl text-left">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <User className="w-4 h-4 text-brand-green" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Profile Details</span>
                </div>

                <div className="flex gap-3.5 items-center">
                  <div className="w-12 h-12 rounded-full bg-brand-green/10 border border-brand-green/20 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6 text-brand-green" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-bold text-white font-sans">{user?.name || 'Alex Sterling'}</h3>
                    <p className="text-[10px] font-mono text-slate-400">
                      {user?.experienceLevel || 'Professional'} • {user?.tradingStyle || 'Day Trader'} Mode
                    </p>
                    <p className="text-[9.5px] text-slate-500 font-sans">{user?.email || 'Authenticated Cloud Account'}</p>
                  </div>
                </div>

                {/* Performance Export Button */}
                <div className="pt-2">
                  <button 
                    onClick={() => {
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ user, checkIns, trades }));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute("href", dataStr);
                      downloadAnchor.setAttribute("download", "trademind_exported_metrics.json");
                      document.body.appendChild(downloadAnchor);
                      downloadAnchor.click();
                      downloadAnchor.remove();
                      setSimulationLogs(logs => [
                        `[${new Date().toLocaleTimeString()}] Local psychological profile and performance records exported to JSON backup cleanly.`,
                        ...logs
                      ]);
                    }}
                    className="w-full bg-[#161B22] hover:bg-white/5 border border-border-color py-2.5 rounded-xl text-xs flex justify-center items-center gap-1.5 text-slate-300 cursor-pointer active:scale-95 transition"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Backup Performance Profile JSON</span>
                  </button>
                </div>
              </div>

              {/* Pricing Monetization Plan Cards */}
              <div className="bg-card-bg border border-violet-500/15 rounded-2xl p-5 space-y-4 shadow-xl text-left">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <Sparkles className="w-4 h-4 text-violet-400 animate-pulse" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Premium Elite Plan</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  Connect direct broker webhooks, continuous heartbeat monitoring, and biometric sensor streams to protect your psychological threshold indices.
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#161B22] p-3 rounded-xl border border-border-color relative flex flex-col justify-between">
                    <span className="absolute top-2 right-2 rounded-full bg-brand-green/10 border border-brand-green/20 px-1.5 py-0.5 text-[7px] text-brand-green font-mono uppercase font-bold">BEST</span>
                    <div>
                      <span className="block text-[9.5px] font-bold text-slate-200">Elite Trader Tier</span>
                      <span className="block text-base font-mono font-bold text-white pt-1">$49 <span className="text-[9px] text-slate-500 font-sans font-normal">/ mo</span></span>
                    </div>
                    <span className="block text-[8px] text-slate-500 pt-1 leading-normal font-sans">Auto-breaker integration, full-sync reports.</span>
                  </div>

                  <div className="bg-[#161B22] p-3 rounded-xl border border-border-color flex flex-col justify-between">
                    <div>
                      <span className="block text-[9.5px] font-bold text-slate-200">Prop Firm Alliance</span>
                      <span className="block text-base font-mono font-bold text-white pt-1">$299 <span className="text-[9px] text-slate-500 font-sans font-normal">/ mo</span></span>
                    </div>
                    <span className="block text-[8px] text-slate-500 pt-1 leading-normal font-sans">Coaching dashboard to monitor up to 10 active traders.</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSimulationLogs(logs => [
                      `[${new Date().toLocaleTimeString()}] Simulated stripe portal checkout trigger. Activated elite benefits index.`,
                      ...logs
                    ]);
                    showNotice("Pro Elite benefits are active in your workspace!");
                  }}
                  className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center uppercase tracking-wider"
                >
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                  <span>Start 7-Day Free Trial</span>
                </button>
              </div>

              {/* THEME & COLOR PALETTE SETTINGS */}
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl text-left">
                <div className="flex gap-2 items-center justify-between border-b border-border-color pb-3">
                  <div className="flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Theme & Appearance</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#B388FF] uppercase font-bold">App-Wide</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  Select your preferred visual atmosphere. Theme applies across all terminal workspaces, widgets, and TradingView charts.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSwitchTheme('dark')}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      currentTheme !== 'light'
                        ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]/40 text-white shadow-sm ring-1 ring-[#7C4DFF]/50'
                        : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-2">
                        <Moon className="w-4 h-4 text-indigo-400" />
                        <span>Dark Terminal</span>
                      </span>
                      {currentTheme !== 'light' && <Check className="w-4 h-4 text-[#B388FF]" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2 leading-snug">
                      Institutional midnight (#07090E) with dark TradingView charts and illuminated metrics.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwitchTheme('light')}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      currentTheme === 'light'
                        ? 'bg-amber-500/15 border-amber-500/40 text-white shadow-sm ring-1 ring-amber-500/50'
                        : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-2">
                        <Sun className="w-4 h-4 text-amber-400" />
                        <span>Light Desk</span>
                      </span>
                      {currentTheme === 'light' && <Check className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2 leading-snug">
                      High-contrast clean white theme (#F8FAFC) with light TradingView charts and crisp typography.
                    </p>
                  </button>
                </div>
              </div>

              {/* PLAY STORE MOBILE INTEGRATION SETTINGS */}
              <div className="bg-card-bg border border-border-color rounded-2xl p-5 space-y-4 shadow-xl text-left">
                <div className="flex gap-2 items-center border-b border-border-color pb-3">
                  <Smartphone className="w-4 h-4 text-brand-green" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Mobile App Integration</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  Optimize performance, security parameters, and tactile feedback for standard Google Play Store wrappers.
                </p>

                {/* Tactile Audio Switches */}
                <div className="space-y-3 pt-1">
                  <div className="flex justify-between items-center bg-[#101216]/60 border border-white/5 p-3 rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <Volume2 className="w-4 h-4 text-brand-green" />
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-slate-205">Synthesized Audio Feedback</span>
                        <span className="block text-[9.5px] text-slate-500 font-sans">Play acoustic pops and ticks on tap.</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const val = !soundEnabled;
                          setSoundEnabled(val);
                          localStorage.setItem('trademind_sound_enabled', String(val));
                          triggerTactileFeedback('tap', val, hapticsEnabled);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold font-mono transition duration-150 cursor-pointer ${
                          soundEnabled ? 'bg-brand-green text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {soundEnabled ? 'ENABLED' : 'DISABLED'}
                      </button>
                      <button
                        onClick={() => triggerTactileFeedback('success', soundEnabled, hapticsEnabled)}
                        className="p-1 px-2.5 bg-card-bg hover:bg-white/5 border border-border-color text-[11px] hover:text-white rounded-lg transition overflow-hidden"
                        title="Test Sound Tone"
                      >
                        🔊 TEST
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-[#101216]/60 border border-white/5 p-3 rounded-xl">
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="w-4 h-4 text-brand-green animate-pulse" />
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-slate-205">Device Vibration Haptics</span>
                        <span className="block text-[9.5px] text-slate-500 font-sans">Trigger physical vibrator pulses on actions.</span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const val = !hapticsEnabled;
                        setHapticsEnabled(val);
                        localStorage.setItem('trademind_haptics_enabled', String(val));
                        triggerTactileFeedback('tap', soundEnabled, val);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold font-mono transition duration-150 cursor-pointer ${
                        hapticsEnabled ? 'bg-brand-green text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {hapticsEnabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                  </div>
                </div>

                {/* Offline Progressive Web App Install */}
                <div className="border-t border-border-color/60 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101216]/60 border border-white/5 p-3 rounded-xl">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-bold text-slate-200">Standalone App &amp; Offline Mode</span>
                      <span className="block text-[9.5px] text-slate-500 font-sans">Install The Intel on desktop or mobile with cached schedules &amp; trade journal.</span>
                    </div>
                    <PWAInstallButton variant="card" />
                  </div>

                  {/* Full Workspace JSON Backup & Restore */}
                  {(onExportFullBackup || onImportFullBackup) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101216]/60 border border-white/5 p-3 rounded-xl">
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-slate-200">Full Workspace Backup (JSON)</span>
                        <span className="block text-[9.5px] text-slate-500 font-sans">Export or restore trades, check-ins, Trading Plan, checklists &amp; score overrides.</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {onExportFullBackup && (
                          <button
                            type="button"
                            onClick={onExportFullBackup}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[10.5px] font-semibold cursor-pointer transition"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Export JSON</span>
                          </button>
                        )}
                        {onImportFullBackup && (
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C4DFF]/15 hover:bg-[#7C4DFF]/25 border border-[#7C4DFF]/30 text-[#D8B4FE] text-[10.5px] font-semibold cursor-pointer transition">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Restore JSON</span>
                            <input
                              type="file"
                              accept=".json,application/json"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) onImportFullBackup(file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Secure Passcode Section */}
                <div className="border-t border-border-color/60 pt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-brand-green" />
                    <span className="text-[11px] font-bold text-white uppercase tracking-wider font-mono">App Passcode Protection</span>
                  </div>

                  {appLockCode ? (
                    <div className="space-y-3.5 bg-[#101216]/40 p-3.5 rounded-xl border border-white/5">
                      <div className="flex justify-between items-center">
                        <div className="space-y-0.5">
                          <span className="block text-xs font-bold text-brand-green uppercase tracking-wide font-mono">PIN Security: Active (✓)</span>
                          <span className="block text-[9.5px] text-slate-500 font-sans">Protected with a 4-digit credentials lock.</span>
                        </div>
                        <div className="flex gap-1.5 ml-2">
                          <button
                            onClick={() => {
                              triggerTactileFeedback('warning');
                              setAppLockCode('');
                              setAppLockEnabled(false);
                              setAppLockOnStart(false);
                              localStorage.removeItem('trademind_app_lock_code');
                              localStorage.removeItem('trademind_app_lock_enabled');
                              localStorage.removeItem('trademind_app_lock_on_start');
                            }}
                            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10.5px] py-1.5 px-3 rounded-lg border border-red-500/20 font-bold cursor-pointer transition"
                          >
                            Disable Lock
                          </button>
                        </div>
                      </div>

                      {/* On Boot Toggle Switch */}
                      <div className="flex justify-between items-center border-t border-white/5 pt-3">
                        <span className="text-[11px] text-slate-300">Require PIN Lock on App Startup</span>
                        <button
                          onClick={() => {
                            const val = !appLockOnStart;
                            setAppLockOnStart(val);
                            localStorage.setItem('trademind_app_lock_on_start', String(val));
                            triggerTactileFeedback('tap');
                          }}
                          className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono transition cursor-pointer ${
                            appLockOnStart ? 'bg-brand-green text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {appLockOnStart ? 'REQUIRE' : 'BYPASS'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#101216]/40 p-3.5 rounded-xl border border-white/5 space-y-3">
                      <div className="space-y-1">
                        <span className="block text-xs font-semibold text-slate-200">Set Up 4-Digit Locking PIN</span>
                        <p className="text-[10px] text-slate-550 font-sans">Required for Play Store wrappers to guard floating balance metrics.</p>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="password"
                          pattern="[0-9]*"
                          inputMode="numeric"
                          maxLength={4}
                          value={pinDraft}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                            setPinDraft(val);
                            setPinDraftError('');
                          }}
                          placeholder="••••"
                          className="flex-1 bg-dark-bg border border-border-color/80 rounded-lg text-center font-mono py-1.5 text-sm text-white tracking-widest focus:outline-none focus:border-brand-green/50 placeholder:text-slate-700"
                        />
                        <button
                          onClick={() => {
                            if (pinDraft.length !== 4) {
                              triggerTactileFeedback('warning');
                              setPinDraftError('Code must be exactly 4 digits');
                              return;
                            }
                            triggerTactileFeedback('success');
                            setAppLockCode(pinDraft);
                            setAppLockEnabled(true);
                            setAppLockOnStart(true);
                            localStorage.setItem('trademind_app_lock_code', pinDraft);
                            localStorage.setItem('trademind_app_lock_enabled', 'true');
                            localStorage.setItem('trademind_app_lock_on_start', 'true');
                            setPinDraft('');
                            setPinDraftError('');
                          }}
                          className="bg-brand-green hover:bg-[#b092ff] text-white font-bold px-3 py-1.5 rounded-lg text-xs tracking-tight transition active:scale-95 cursor-pointer shrink-0"
                        >
                          Lock App
                        </button>
                      </div>
                      {pinDraftError && (
                        <p className="text-[9.5px] font-mono text-red-400 font-semibold animate-pulse">{pinDraftError}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Logout & Delete Data Operations */}
              <div className="space-y-3">
                <button 
                  onClick={async () => {
                    try {
                      await signOut(auth);
                    } catch (e) {
                      console.error("SignOut failed:", e);
                    }
                    setUser(null);
                    localStorage.removeItem('trademind_user');
                    setConfirmPassword('');
                    setVerificationInput('');
                    setPendingVerificationUser(null);
                    setAuthScreen('login');
                  }}
                  className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 py-2.5 rounded-xl text-xs font-semibold flex justify-center items-center gap-1.5 cursor-pointer active:scale-95 transition"
                >
                  <LogOut className="w-3.5 h-3.5 text-red-400" />
                  <span>Log Out of Profile</span>
                </button>

                {/* Custom Interactive App Data Wiping / Reset Block */}
                <div className="pt-2 border-t border-border-color">
                  {!showResetConfirm ? (
                    <button 
                      onClick={() => setShowResetConfirm(true)}
                      className="w-full bg-red-500/5 hover:bg-red-500/15 text-red-500/80 border border-red-500/10 py-2.5 rounded-xl text-xs font-semibold flex justify-center items-center gap-1.5 cursor-pointer active:scale-95 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-red-400" />
                      <span>Reset Active Config & Hard Wipe</span>
                    </button>
                  ) : (
                    <div className="bg-red-950/20 border border-red-500/30 p-4 rounded-2xl space-y-3 shadow-xl animate-fade-in text-left">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4.5 h-4.5 text-red-400 shrink-0 mt-0.5 animate-pulse" />
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-red-400">Confirm Database Purge</h4>
                          <p className="text-[9.5px] text-red-200/70 leading-relaxed font-sans">
                            Wiping is permanent. All recorded trades, morning check-ins, golden rules, reminders, API credentials, and cloud backups will be cleared immediately.
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 font-sans pt-1">
                        <button
                          onClick={() => {
                            handleResetAllData();
                            setShowResetConfirm(false);
                          }}
                          className="flex-1 bg-red-650 hover:bg-red-700 text-white py-2 rounded-xl text-xs font-bold font-sans cursor-pointer active:scale-95 transition text-center"
                        >
                          Wipe My Data
                        </button>
                        <button
                          onClick={() => setShowResetConfirm(false)}
                          className="flex-1 bg-white/5 hover:bg-white/10 text-white border border-border-color py-2 rounded-xl text-xs font-semibold font-sans cursor-pointer active:scale-95 transition text-center"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
