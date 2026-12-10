import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  ArrowRight,
  Clock,
  Search,
  Layers,
  Shield,
  Zap,
  Target,
  BarChart3,
  BookOpen,
  Compass,
  X,
  Filter,
  CalendarDays,
  Loader2,
  Sparkles,
  Volume2,
  VolumeX,
  Database,
  Lock,
  Settings,
  Landmark,
  Rss,
  Bell,
  BellOff
} from 'lucide-react';
import {
  INITIAL_MACRO_EVENTS,
  MACRO_REGIMES,
  MacroNewsEvent,
  MacroScoreBreakdown,
  computeEventMacroAnalysis,
  MacroRegimeId,
  sanitizeMacroEventRecord,
  applyBlsRecordsToEvents,
  formatScheduledTitleWithDate
} from '../data/macroProtocolData';
import { MacroProtocolWorkbench } from './macro/MacroProtocolWorkbench';
import { apiFetch } from '../lib/api';
import { getInitialSynthesizedLiveFeed } from '../lib/fallbacks';
import { TradeIdeaGlanceCard } from './TradeIdeaGlanceCard';
import { SessionCheatSheetModal } from './SessionCheatSheetModal';
import { DisplayPreferences } from './DisplaySettingsModal';
import { MacroAiDispatchModal } from './MacroAiDispatchModal';
import { MacroAiPlaybookCard } from './macro/MacroAiPlaybookCard';
import { MacroAiRegimeSynthesisCard } from './macro/MacroAiRegimeSynthesisCard';
import { MacroAiTradeAuditorModal } from './macro/MacroAiTradeAuditorModal';
import { MacroAiMarkdownViewer } from './macro/MacroAiMarkdownViewer';
import { BlsRssFeedModal } from './macro/BlsRssFeedModal';
import { MajorEconomicIndicatorsWidget } from './macro/MajorEconomicIndicatorsWidget';
import { BlsIndicatorRecord } from '../lib/blsRssService';
import { requestMacroAiIntel } from '../lib/macroAiService';
import { CollapsiblePanel } from './CollapsiblePanel';
import { MacroCalendarBoard, CurrencyFilter } from './macro/MacroCalendarBoard';
import { MacroEventModal } from './macro/MacroEventModal';
import { publishSharedMacroState, resolveUnifiedAssetDirection } from '../lib/macroBiasStore';
import { getLiveMarketQuote } from '../lib/marketPriceService';
import {
  loadLocalMacroState,
  loadCloudMacroState,
  saveUserMacroState
} from '../lib/cloudSyncService';
import {
  getNextCriticalCountdown,
  requestPreEventNotificationPermission,
  dispatchPreEventNotification
} from '../lib/eventAlertScheduler';

function getTodayDateStr(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateStrToMidnight(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length === 3) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const dt = new Date(y, m, d);
    return isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(dateStr);
  return isNaN(dt.getTime()) ? null : dt;
}

function isDateInCurrentWeek(dateStr: string): boolean {
  const targetDate = parseDateStrToMidnight(dateStr);
  if (!targetDate) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const dayOfWeek = today.getDay();
  const diffToMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return targetDate >= monday && targetDate <= sunday;
}

function isDateInNextWeek(dateStr: string): boolean {
  const targetDate = parseDateStrToMidnight(dateStr);
  if (!targetDate) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const dayOfWeek = today.getDay();
  const diffToMonday = (dayOfWeek + 6) % 7;
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() - diffToMonday + 7);
  nextMonday.setHours(0, 0, 0, 0);

  const nextSunday = new Date(nextMonday);
  nextSunday.setDate(nextMonday.getDate() + 6);
  nextSunday.setHours(23, 59, 59, 999);

  return targetDate >= nextMonday && targetDate <= nextSunday;
}

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const dt = parseDateStrToMidnight(dateStr);
  if (!dt) return dateStr;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function getCurrentWeekRangeLabel(): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = today.getDay();
  const diffToMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const mStart = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const mEnd = sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${mStart} – ${mEnd}`;
}

function getNextWeekRangeLabel(): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = today.getDay();
  const diffToMonday = (dayOfWeek + 6) % 7;
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() - diffToMonday + 7);
  const nextSunday = new Date(nextMonday);
  nextSunday.setDate(nextMonday.getDate() + 6);

  const mStart = nextMonday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const mEnd = nextSunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${mStart} – ${mEnd}`;
}

interface MacroNewsEventDashboardProps {
  onLogMacroTrade: (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => void;
  onTriggerTerminalLock?: (minutes: number, reason: string) => void;
  displayPreferences?: DisplayPreferences;
  onUpdateDisplayPreferences?: (updates: Partial<DisplayPreferences>) => void;
}

export const MacroNewsEventDashboard: React.FC<MacroNewsEventDashboardProps> = ({
  onLogMacroTrade,
  onTriggerTerminalLock,
  displayPreferences,
  onUpdateDisplayPreferences
}) => {
  const [showFullTickerLocal, setShowFullTickerLocal] = useState<boolean>(false);
  const [events, setEvents] = useState<MacroNewsEvent[]>(() => {
    const todayStr = getTodayDateStr();
    try {
      localStorage.removeItem('psychetrade_macro_events_v2');
      localStorage.removeItem('psychetrade_macro_events_v4_live');
      const saved = localStorage.getItem('psychetrade_macro_events_v5_live');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingIds = new Set(parsed.map((e: any) => e.id));
          const missing = INITIAL_MACRO_EVENTS.filter((e) => !existingIds.has(e.id));
          return [...parsed, ...missing].map((e) => sanitizeMacroEventRecord(e, todayStr));
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_MACRO_EVENTS.map((e) => sanitizeMacroEventRecord(e, todayStr));
  });
  const [selectedEventId, setSelectedEventId] = useState<string>(INITIAL_MACRO_EVENTS[0].id);
  const [calendarViewMode, setCalendarViewMode] = useState<'CORE_19_PHASE' | 'FULL_LIVE_FEED'>(() => {
    try {
      const savedMode = localStorage.getItem('trademind_calendar_view_mode');
      if (savedMode === 'CORE_19_PHASE' || savedMode === 'FULL_LIVE_FEED') return savedMode;
    } catch {
      // ignore storage errors
    }
    return 'FULL_LIVE_FEED';
  });
  useEffect(() => {
    try {
      localStorage.setItem('trademind_calendar_view_mode', calendarViewMode);
    } catch {
      // ignore storage errors
    }
  }, [calendarViewMode]);

  const [activeSubTab, setActiveSubTab] = useState<
    'snapshot' | 'protocol' | 'regimes' | 'checklists' | 'suggestions'
  >('snapshot');
  const [macroActiveTab, setMacroActiveTab] = useState<
    'radar' | 'pulse' | 'protocol' | 'regimes' | 'desk' | 'config'
  >('radar');
  const [deskSubTab, setDeskSubTab] = useState<'checklists' | 'suggestions' | 'brief'>('checklists');

  // Persist events whenever updated automatically or manually
  useEffect(() => {
    try {
      localStorage.setItem('psychetrade_macro_events_v5_live', JSON.stringify(events));
    } catch {
      // ignore quota errors
    }
  }, [events]);

  // Live G10 Feed from official TradingView / FairEconomy / BLS / BEA / Fed / ECB / BOE / BOJ calendar
  const [liveWeeklyFeed, setLiveWeeklyFeed] = useState<
    Array<{
      id: string;
      matchedCoreId: string | null;
      currency?: 'USD' | 'EUR' | 'GBP' | 'JPY';
      title: string;
      period?: string;
      sourceAgency?: string;
      category?: string;
      impact: string;
      dateIso: string;
      releaseDate: string;
      releaseTime: string;
      status: 'RELEASED' | 'UPCOMING';
      actualNum: number | null;
      forecastNum: number | null;
      previousNum: number | null;
      unit?: string;
      rawActual: string | null;
      rawForecast: string | null;
      rawPrevious: string | null;
      companionComponents?: Array<{
        id: string;
        name: string;
        actual: number;
        forecast: number;
        previous: number;
        unit: string;
        weight: 'CRITICAL' | 'HIGH' | 'MEDIUM';
        higherIsHawkish: boolean;
        interpretationNote: string;
      }>;
    }>
  >(() => {
    try {
      const cached = localStorage.getItem('psychetrade_live_weekly_feed_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return getInitialSynthesizedLiveFeed();
  });

  // Live Web Search Grounding Sync state
  const [isWebSyncing, setIsWebSyncing] = useState<boolean>(false);
  const [webSyncNotice, setWebSyncNotice] = useState<string | null>(null);
  const [webSyncSources, setWebSyncSources] = useState<Array<{ uri: string; title?: string }>>([]);

  // Calendar filtering states
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>('ALL');
  const [calendarFilter, setCalendarFilter] = useState<'ALL' | 'RELEASED' | 'UPCOMING' | 'CRITICAL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [themeFilter, setThemeFilter] = useState<'ALL' | 'INFLATION' | 'LABOR' | 'GROWTH'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [datePreset, setDatePreset] = useState<'ALL' | 'TODAY' | 'THIS_WEEK' | 'NEXT_WEEK' | 'CUSTOM'>('ALL');
  const [customDate, setCustomDate] = useState<string>('');

  // Simple vs Pro View Mode & Playbook states
  const [isSimpleMode, setIsSimpleMode] = useState<boolean>(() => {
    return localStorage.getItem('trademind_view_mode') !== 'pro';
  });
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState<boolean>(false);
  const [isAiDispatchModalOpen, setIsAiDispatchModalOpen] = useState<boolean>(false);
  const [isBlsModalOpen, setIsBlsModalOpen] = useState<boolean>(false);
  const [aiAuditIdea, setAiAuditIdea] = useState<any | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState<boolean>(false);

  const isFocusMode = displayPreferences ? displayPreferences.isFocusMode : isSimpleMode;
  const showMarketTicker = displayPreferences ? displayPreferences.showMarketTicker : (showFullTickerLocal || !isFocusMode);
  const onlyHighImpact = displayPreferences ? displayPreferences.onlyHighImpactEvents : false;

  const toggleViewMode = () => {
    if (onUpdateDisplayPreferences) {
      onUpdateDisplayPreferences({ isFocusMode: !isFocusMode });
    } else {
      setIsSimpleMode((prev) => {
        const next = !prev;
        localStorage.setItem('trademind_view_mode', next ? 'simple' : 'pro');
        return next;
      });
    }
  };

  const handleApplyBlsIndicator = (mappedCoreId: string, value: number, rawText: string) => {
    const todayStr = getTodayDateStr();
    setEvents((prev) => {
      const updated = applyBlsRecordsToEvents(prev, [{ mappedCoreId, valueNum: value }], todayStr);
      return updated.map((ev) => {
        const evDate = (ev.date || '').slice(0, 10);
        if (
          ev.id === mappedCoreId &&
          !ev.id.endsWith('_upcoming') &&
          ev.status !== 'UPCOMING' &&
          (!evDate || evDate <= todayStr)
        ) {
          return {
            ...ev,
            actual: value,
            status: 'RELEASED'
          };
        }
        return ev;
      });
    });
    setWebSyncNotice(`Applied official BLS RSS print for ${mappedCoreId}: ${rawText}`);
    setTimeout(() => setWebSyncNotice(''), 4500);
  };

  const handleApplyAllBlsIndicators = (records: BlsIndicatorRecord[], silent = false) => {
    const todayStr = getTodayDateStr();
    setEvents((prev) => applyBlsRecordsToEvents(prev, records, todayStr));
    if (!silent) {
      setWebSyncNotice('Successfully synced released BLS indicators to terminal models!');
      setTimeout(() => setWebSyncNotice(''), 4500);
    }
  };

  // What-If Live Release Simulator override & cloud-persisted custom score matrix
  const [simulatedActual, setSimulatedActual] = useState<number | null>(null);
  const [customScoresByEvent, setCustomScoresByEvent] = useState<Record<string, Partial<MacroScoreBreakdown>>>(
    () => loadLocalMacroState().customScoresByEvent || {}
  );
  const [preEventAlertsEnabled, setPreEventAlertsEnabled] = useState<boolean>(
    () => loadLocalMacroState().preEventAlertsEnabled
  );
  const [autoLockBeforeCritical, setAutoLockBeforeCritical] = useState<boolean>(
    () => loadLocalMacroState().autoLockBeforeCritical
  );
  const [countdownNowMs, setCountdownNowMs] = useState<number>(() => Date.now());
  const firedAlertsRef = React.useRef<Set<string>>(new Set());
  const firedLocksRef = React.useRef<Set<string>>(new Set());

  const customScores = useMemo(
    () => customScoresByEvent[selectedEventId] || {},
    [customScoresByEvent, selectedEventId]
  );

  const setCustomScores: React.Dispatch<React.SetStateAction<Partial<MacroScoreBreakdown>>> = (updater) => {
    setCustomScoresByEvent((prev) => {
      const current = prev[selectedEventId] || {};
      const nextVal = typeof updater === 'function' ? updater(current) : updater;
      const nextMap = { ...prev, [selectedEventId]: nextVal };
      void saveUserMacroState({ customScoresByEvent: nextMap });
      return nextMap;
    });
  };

  // Auto-Fetch Live Telemetry States
  const [autoPollEnabled, setAutoPollEnabled] = useState<boolean>(true);
  const [isFetchingFeed, setIsFetchingFeed] = useState<boolean>(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<string>('Just now');
  const [feedSource, setFeedSource] = useState<string>('Institutional Macro Telemetry Stream');
  const [liveTelemetry, setLiveTelemetry] = useState<{
    us2y: { before: number; after: number; changeBps: number };
    us10y: { before: number; after: number; changeBps: number };
    realYield10y: { before: number; after: number; changeBps: number };
    yieldCurve2s10s: { before: number; after: number; changeBps: number; state: string };
    dxy: { before: number; after: number; changePct: number };
    gold: { before: number; after: number; changePct: number };
    nasdaq: { before: number; after: number; changePct: number };
    us30: { before: number; after: number; changePct: number };
    fedWatch: {
      currentTargetRange: string;
      nextMeetingDate: string;
      prob25bpCut: number;
      probHold: number;
      impliedTerminalRate: number;
      qtStatus: string;
    };
    activeRegime: MacroRegimeId;
  }>({
    us2y: { before: 4.84, after: 4.79, changeBps: -5 },
    us10y: { before: 5.24, after: 5.27, changeBps: 3 },
    realYield10y: { before: 2.95, after: 2.91, changeBps: -4 },
    yieldCurve2s10s: { before: 40, after: 48, changeBps: 8, state: 'Steepening' },
    dxy: { before: 101.93, after: 102.29, changePct: 0.35 },
    gold: { before: 4162.3, after: 4136.7, changePct: -0.62 },
    nasdaq: { before: 28566.75, after: 27115.5, changePct: -5.08 },
    us30: { before: 53503, after: 52162, changePct: -2.51 },
    fedWatch: {
      currentTargetRange: '3.75% - 4.00%',
      nextMeetingDate: '2026-12-09',
      prob25bpCut: 44,
      probHold: 56,
      impliedTerminalRate: 3.75,
      qtStatus: 'Fed Funds Upper Target 4.00% (FRED DFEDTARU)'
    },
    activeRegime: 'REFLATION'
  });

  // Institutional AI / Strategist Desk Brief state
  const [deskBrief, setDeskBrief] = useState<string>('');
  const [deskBriefError, setDeskBriefError] = useState<string | null>(null);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState<boolean>(false);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0],
    [events, selectedEventId]
  );

  // Hydrate persisted macro scores & alert settings from Firestore on mount
  useEffect(() => {
    let active = true;
    loadCloudMacroState().then((cloudState) => {
      if (!active) return;
      if (cloudState.customScoresByEvent && Object.keys(cloudState.customScoresByEvent).length > 0) {
        setCustomScoresByEvent(cloudState.customScoresByEvent);
      }
      setPreEventAlertsEnabled(Boolean(cloudState.preEventAlertsEnabled));
      setAutoLockBeforeCritical(Boolean(cloudState.autoLockBeforeCritical));
    });
    return () => {
      active = false;
    };
  }, []);

  // Reset simulatedActual when switching events (scores remain persisted per event!)
  useEffect(() => {
    setSimulatedActual(null);
    setDeskBrief('');
    setDeskBriefError(null);
  }, [selectedEventId]);

  const nextCatalystCountdown = useMemo(
    () => getNextCriticalCountdown(events, countdownNowMs, 15),
    [events, countdownNowMs]
  );

  // 1-second timer for pre-event countdown, Web/Native alerts (15m), & optional auto-lock (5m)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setCountdownNowMs(now);
      const next = getNextCriticalCountdown(events, now, 15);
      if (!next) return;

      if (preEventAlertsEnabled && next.isWithinAlertWindow && !firedAlertsRef.current.has(next.event.id)) {
        firedAlertsRef.current.add(next.event.id);
        void dispatchPreEventNotification(
          `Macro Catalyst in ${next.formattedCountdown}: ${next.event.shortName}`,
          `${next.event.country} ${next.event.importance} release scheduled at ${next.event.releaseTime}. Prepare invalidation levels & stand down 5m prior.`
        );
      }

      if (
        autoLockBeforeCritical &&
        next.event.importance === 'Critical' &&
        next.isWithinLockWindow &&
        !firedLocksRef.current.has(next.event.id)
      ) {
        firedLocksRef.current.add(next.event.id);
        onTriggerTerminalLock?.(
          10,
          `Automated Pre-News Guard: ${next.event.shortName} releases in under 5 minutes.`
        );
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [events, preEventAlertsEnabled, autoLockBeforeCritical, onTriggerTerminalLock]);

  // Compute full 19-Phase & Snapshot Analysis
  const analysis = useMemo(
    () => computeEventMacroAnalysis(selectedEvent, simulatedActual, customScores),
    [selectedEvent, simulatedActual, customScores]
  );

  // Broadcast live macro telemetry + active event biases across all workspaces (Charts, Guard & Journal)
  useEffect(() => {
    const btcChangePct = getLiveMarketQuote('BTCUSD').changePct;
    publishSharedMacroState({
      activeRegime: liveTelemetry.activeRegime,
      realYieldBps: liveTelemetry.realYield10y.changeBps,
      dxyPct: liveTelemetry.dxy.changePct,
      us2yChangeBps: liveTelemetry.us2y.changeBps,
      us2yRate: liveTelemetry.us2y.after,
      us10yRate: liveTelemetry.us10y.after,
      dxyPrice: liveTelemetry.dxy.after,
      goldPrice: liveTelemetry.gold.after,
      goldPct: liveTelemetry.gold.changePct,
      nasdaqPct: liveTelemetry.nasdaq.changePct,
      us30Pct: liveTelemetry.us30.changePct,
      btcPct: btcChangePct,
      fedProbCut: liveTelemetry.fedWatch.prob25bpCut,
      selectedEventId: selectedEvent.id,
      selectedEventTitle: selectedEvent.shortName || selectedEvent.title,
      selectedEventStatus: selectedEvent.status,
      selectedEventSignal: analysis.underlyingSignal,
      selectedEventRecommendedAction: analysis.recommendedAction,
      selectedEventScore: analysis.totalScore,
      assetBiases: analysis.assetBiases,
      lastUpdated: lastFetchedAt
    });
  }, [liveTelemetry, selectedEvent, analysis, lastFetchedAt]);

  const safeCrossMarket = useMemo(() => {
    return {
      us2y: selectedEvent?.crossMarket?.us2y || { before: 4.84, after: 4.79 },
      us10y: selectedEvent?.crossMarket?.us10y || { before: 5.24, after: 5.27 },
      realYield10y: selectedEvent?.crossMarket?.realYield10y || { before: 2.95, after: 2.91 },
      dxy: selectedEvent?.crossMarket?.dxy || { before: 101.93, after: 102.29 },
      gold: selectedEvent?.crossMarket?.gold || { before: 4162.3, after: 4136.7 },
      nasdaq: selectedEvent?.crossMarket?.nasdaq || { before: 28566.75, after: 27115.5 },
      us30: selectedEvent?.crossMarket?.us30 || { before: 53503, after: 52162 }
    };
  }, [selectedEvent]);

  // Genuinely upcoming high-impact economic releases (filtered against current date: 2026-10-15)
  const upcomingHighImpactEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const effectiveToday = today > '2026-10-15' ? today : '2026-10-15';

    // Prioritize upcoming events whose date is today or in the future
    const upcoming = events.filter((ev) => ev.status === 'UPCOMING' && ev.date >= effectiveToday);
    if (upcoming.length > 0) {
      return [...upcoming].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    }
    // Fallback: any upcoming events
    const anyUpcoming = events.filter((ev) => ev.status === 'UPCOMING');
    if (anyUpcoming.length > 0) {
      return [...anyUpcoming].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    }
    return events.slice(0, 3);
  }, [events]);

  // Automatic Data Fetcher Function (Cross-Market Quotes + Live Weekly Calendar Progression + Full-Field Hydration)
  const fetchMacroTelemetry = async (force = false) => {
    try {
      setIsFetchingFeed(true);
      const cacheBuster = `_t=${Date.now()}`;
      const path = force
        ? `/api/macro-terminal-feed?force=true&${cacheBuster}`
        : `/api/macro-terminal-feed?${cacheBuster}`;
      const res = await apiFetch(path, {
        cache: 'no-store'
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok) {
        if (force || liveWeeklyFeed.length === 0) {
          setWebSyncNotice(`Live calendar endpoint returned HTTP ${res.status}; ensure backend API routes are active.`);
        }
        return;
      }
      if (!ct.includes('application/json')) {
        if (force || liveWeeklyFeed.length === 0) {
          setWebSyncNotice('Backend JSON endpoint unavailable on this host; configure your API backend URL or server deployment.');
        }
        return;
      }
      const data = await res.json();
      if (data && data.success && data.crossMarketQuotes) {
        const q = data.crossMarketQuotes;
        setLiveTelemetry({
          us2y: q.us2y,
          us10y: q.us10y,
          realYield10y: q.realYield10y,
          yieldCurve2s10s: q.yieldCurve2s10s,
          dxy: q.dxy,
          gold: q.gold,
          nasdaq: q.nasdaq,
          us30: q.us30,
          fedWatch: data.fedWatch || liveTelemetry.fedWatch,
          activeRegime: (data.regimeDetection?.activeRegime as MacroRegimeId) || 'REFLATION'
        });
        setFeedSource(data.source || 'Live Exchange + Treasury Feed');
        const syncedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastFetchedAt(syncedTime);

        const updatesList = Array.isArray(data.liveCalendarUpdates) ? data.liveCalendarUpdates : [];
        if (updatesList.length > 0) {
          setLiveWeeklyFeed(updatesList);
          try {
            localStorage.setItem('psychetrade_live_weekly_feed_v1', JSON.stringify(updatesList));
          } catch {
            // ignore storage quota overflow on smaller devices
          }

          if (force) {
            const statusLabel = data.calendarStatus === 'CACHED_BACKUP' ? ' (cached backup)' : '';
            setWebSyncNotice(`Synced ${updatesList.length} live G10 releases & Treasury telemetry at ${syncedTime}${statusLabel}.`);
          }

          const hydrationMap = data.coreHydrationMap || {};
          const fedCutProb = data.fedWatch?.prob25bpCut;
          const todayStr = getTodayDateStr();

          setEvents((prevEvents) =>
            prevEvents.map((ev) => {
              const liveMatch =
                hydrationMap[ev.id] ||
                updatesList.find((u: any) => u.matchedCoreId === ev.id);

              const syncedCrossMarket = {
                ...ev.crossMarket,
                us2y: { before: q.us2y.before, after: q.us2y.after },
                us10y: { before: q.us10y.before, after: q.us10y.after },
                realYield10y: { before: q.realYield10y.before, after: q.realYield10y.after },
                dxy: { before: q.dxy.before, after: q.dxy.after },
                gold: { before: q.gold.before, after: q.gold.after },
                nasdaq: { before: q.nasdaq.before, after: q.nasdaq.after },
                us30: { before: q.us30.before, after: q.us30.after }
              };

              if (!liveMatch) {
                return sanitizeMacroEventRecord({ ...ev, crossMarket: syncedCrossMarket }, todayStr);
              }

              const nextDate = liveMatch.releaseDate || ev.date;
              const isFutureRelease = Boolean(nextDate && nextDate.slice(0, 10) > todayStr);
              const isMatchUpcoming = liveMatch.status === 'UPCOMING' || isFutureRelease || ev.id.endsWith('_upcoming');

              const updatedActual =
                liveMatch.actualNum !== null && !isFutureRelease
                  ? liveMatch.actualNum
                  : isMatchUpcoming
                  ? null
                  : ev.actual;
              const updatedForecast =
                liveMatch.forecastNum !== null ? liveMatch.forecastNum : ev.forecast;
              const updatedPrevious =
                liveMatch.previousNum !== null ? liveMatch.previousNum : ev.previous;
              const updatedStatus: 'RELEASED' | 'UPCOMING' =
                updatedActual !== null && !isFutureRelease ? 'RELEASED' : 'UPCOMING';
              const updatedPeriod = liveMatch.period || ev.period;

              // Hydrate sub-components when live companion data is available, otherwise reset stale actuals on upcoming events
              let nextComponents = ev.components;
              if (Array.isArray(liveMatch.companionComponents) && liveMatch.companionComponents.length > 0 && !isMatchUpcoming) {
                const existingIds = new Set(ev.components.map((c) => c.id));
                const mergedExisting = ev.components.map((comp) => {
                  const compNameLower = comp.name.toLowerCase();
                  const liveComp = liveMatch.companionComponents.find(
                    (lc: any) =>
                      lc.id === comp.id ||
                      compNameLower.includes(String(lc.name || '').toLowerCase().slice(0, 12))
                  );
                  return liveComp
                    ? {
                        ...comp,
                        actual: liveComp.actual ?? comp.actual,
                        forecast: liveComp.forecast ?? comp.forecast,
                        previous: liveComp.previous ?? comp.previous
                      }
                    : comp;
                });
                const novelComps = liveMatch.companionComponents.filter((lc: any) => !existingIds.has(lc.id));
                nextComponents = [...mergedExisting, ...novelComps.slice(0, 3)];
              } else if (isMatchUpcoming && ev.components.length > 0) {
                nextComponents = ev.components.map((comp, idx) =>
                  idx === 0
                    ? { ...comp, actual: updatedForecast, forecast: updatedForecast, previous: updatedPrevious }
                    : { ...comp, actual: comp.forecast }
                );
              } else if (updatedActual !== null && ev.components.length > 0) {
                nextComponents = ev.components.map((comp, idx) =>
                  idx === 0 ? { ...comp, actual: updatedActual, forecast: updatedForecast, previous: updatedPrevious } : comp
                );
              }

              // Update historicalPrints & 3-month trend when a new actual prints
              let nextHistoricalPrints = ev.historicalPrints;
              let nextTrend = ev.threeMonthTrend;
              if (updatedActual !== null && updatedStatus === 'RELEASED') {
                const label = updatedPeriod || liveMatch.releaseDate || 'Latest';
                const alreadyHasLabel = ev.historicalPrints.some((hp) => hp.label === label);
                nextHistoricalPrints = alreadyHasLabel
                  ? ev.historicalPrints.map((hp) =>
                      hp.label === label ? { ...hp, actual: updatedActual, forecast: updatedForecast } : hp
                    )
                  : [...ev.historicalPrints.slice(-5), { label, actual: updatedActual, forecast: updatedForecast }];

                if (nextHistoricalPrints.length >= 2) {
                  const last = nextHistoricalPrints[nextHistoricalPrints.length - 1].actual;
                  const prevPrint = nextHistoricalPrints[nextHistoricalPrints.length - 2].actual;
                  if (last > prevPrint * 1.02) nextTrend = 'ACCELERATING';
                  else if (last < prevPrint * 0.98) nextTrend = 'COOLING';
                  else nextTrend = 'STABLE';
                }
              }

              return sanitizeMacroEventRecord(
                {
                  ...ev,
                  title: formatScheduledTitleWithDate(ev.title, nextDate, updatedPeriod),
                  shortName: formatScheduledTitleWithDate(ev.shortName, nextDate, updatedPeriod),
                  date: nextDate,
                  releaseTime: liveMatch.releaseTime || ev.releaseTime,
                  period: updatedPeriod,
                  sourceAgency: liveMatch.sourceAgency || ev.sourceAgency,
                  status: updatedStatus,
                  actual: updatedActual,
                  forecast: updatedForecast,
                  previous: updatedPrevious,
                  whisperNumber:
                    liveMatch.forecastNum !== null
                      ? Number((liveMatch.forecastNum + (ev.whisperNumber - ev.forecast)).toFixed(2))
                      : ev.whisperNumber,
                  threeMonthTrend: nextTrend,
                  historicalPrints: nextHistoricalPrints,
                  components: nextComponents,
                  marketPositioning:
                    typeof fedCutProb === 'number'
                      ? { ...ev.marketPositioning, fedCutProbAfter: fedCutProb }
                      : ev.marketPositioning,
                  crossMarket: syncedCrossMarket
                },
                todayStr
              );
            })
          );
        } else if (force || liveWeeklyFeed.length === 0) {
          setWebSyncNotice('Upstream calendar providers returned 0 new events; keeping baseline releases.');
        }
      }
    } catch {
      if (force || liveWeeklyFeed.length === 0) {
        setWebSyncNotice('Unable to reach live calendar API from this device; check backend connectivity.');
      }
    } finally {
      setIsFetchingFeed(false);
    }
  };

  // Dynamically open ANY event from the Full Live Economic Calendar matching its exact date & release status
  const handleSelectLiveFeedItem = (item: (typeof liveWeeklyFeed)[number]) => {
    const todayStr = getTodayDateStr();
    const itemDate = (item.releaseDate || (item.dateIso ? item.dateIso.slice(0, 10) : '')).slice(0, 10);
    const matchedCore = item.matchedCoreId
      ? events.find((e) => e.id === item.matchedCoreId)
      : undefined;

    // Only reuse core event directly if both the date and release status match this specific calendar item
    if (
      matchedCore &&
      (matchedCore.date || '').slice(0, 10) === itemDate &&
      matchedCore.status === item.status
    ) {
      setSelectedEventId(matchedCore.id);
      return;
    }

    const customId = `custom_${item.id}`;
    const forecastVal =
      item.forecastNum !== null
        ? item.forecastNum
        : item.previousNum !== null
        ? item.previousNum
        : item.actualNum !== null
        ? item.actualNum
        : 0;
    const prevVal = item.previousNum !== null ? item.previousNum : forecastVal;
    const unitVal = item.unit || matchedCore?.unit || '';
    const tLower = item.title.toLowerCase();
    const higherIsHawkish =
      matchedCore?.higherIsHawkish ??
      (!tLower.includes('unemployment') && !tLower.includes('claims'));
    const isFutureOrUpcoming = item.status === 'UPCOMING' || (itemDate && itemDate > todayStr);
    const resolvedActual = isFutureOrUpcoming && item.actualNum === null ? null : item.actualNum;
    const resolvedStatus: 'RELEASED' | 'UPCOMING' =
      resolvedActual !== null && !isFutureOrUpcoming ? 'RELEASED' : 'UPCOMING';

    const cleanComponents: MacroNewsEvent['components'] =
      item.companionComponents && item.companionComponents.length > 0
        ? item.companionComponents.map((comp) =>
            resolvedStatus === 'UPCOMING' ? { ...comp, actual: comp.forecast } : comp
          )
        : matchedCore && matchedCore.components.length > 0
        ? matchedCore.components.map((comp, idx) =>
            idx === 0
              ? {
                  ...comp,
                  actual: resolvedActual ?? forecastVal,
                  forecast: forecastVal,
                  previous: prevVal,
                  unit: unitVal || comp.unit
                }
              : {
                  ...comp,
                  actual: resolvedStatus === 'UPCOMING' ? comp.forecast : comp.actual
                }
          )
        : [
            {
              id: `${customId}_headline`,
              name: `${item.title} Headline Print`,
              actual: resolvedActual ?? forecastVal,
              forecast: forecastVal,
              previous: prevVal,
              unit: unitVal,
              weight: 'CRITICAL',
              higherIsHawkish,
              interpretationNote: `Official ${item.sourceAgency || 'G10'} release tracked from live calendar feed (${itemDate}).`
            }
          ];

    const periodLabel = item.period ? ` (${item.period})` : '';
    const synthesized: MacroNewsEvent = sanitizeMacroEventRecord(
      {
        id: customId,
        code: matchedCore?.code || 'CUSTOM',
        title: `${item.title}${periodLabel} — ${item.currency || 'USD'} Release`,
        shortName: `${item.title}${periodLabel}`,
        date: itemDate || item.releaseDate,
        releaseTime: item.releaseTime,
        country: (item.currency as MacroNewsEvent['country']) || matchedCore?.country || 'USD',
        importance: item.impact === 'CRITICAL' ? 'Critical' : 'High',
        category:
          matchedCore?.category ||
          (tLower.includes('price') || tLower.includes('inflation') || tLower.includes('cpi') || tLower.includes('ppi') || tLower.includes('pce')
            ? 'Inflation'
            : tLower.includes('job') || tLower.includes('payroll') || tLower.includes('employment') || tLower.includes('claims')
            ? 'Employment'
            : tLower.includes('fed') || tLower.includes('fomc') || tLower.includes('rate')
            ? 'Monetary Policy'
            : tLower.includes('gdp')
            ? 'Economic Growth'
            : tLower.includes('ism') || tLower.includes('manufacturing') || tLower.includes('factory') || tLower.includes('industrial')
            ? 'Manufacturing'
            : 'Consumer Activity'),
        status: resolvedStatus,
        actual: resolvedActual,
        forecast: forecastVal,
        whisperNumber: forecastVal,
        previous: prevVal,
        unit: unitVal,
        period: item.period,
        sourceAgency: item.sourceAgency || matchedCore?.sourceAgency || 'U.S. Statistical Agency',
        isLiveSynced: true,
        higherIsHawkish,
        threeMonthTrend: matchedCore?.threeMonthTrend || 'STABLE',
        historicalPrints: [
          { label: 'Prior', actual: prevVal, forecast: prevVal },
          ...(resolvedActual !== null
            ? [{ label: item.period || itemDate || 'Current', actual: resolvedActual, forecast: forecastVal }]
            : [])
        ],
        marketPositioning: {
          skewDescription: `Live ${item.currency || 'USD'} release from ${item.sourceAgency || 'official calendar'}: ${item.title} (${itemDate} at ${item.releaseTime}).`,
          crowdedSide: 'BALANCED',
          convictionPercent: 55,
          fedCutProbBefore: liveTelemetry.fedWatch.prob25bpCut,
          fedCutProbAfter: liveTelemetry.fedWatch.prob25bpCut
        },
        components: cleanComponents,
        crossMarket: {
          us2y: { before: liveTelemetry.us2y.before, after: liveTelemetry.us2y.after },
          us10y: { before: liveTelemetry.us10y.before, after: liveTelemetry.us10y.after },
          realYield10y: { before: liveTelemetry.realYield10y.before, after: liveTelemetry.realYield10y.after },
          dxy: { before: liveTelemetry.dxy.before, after: liveTelemetry.dxy.after },
          gold: { before: liveTelemetry.gold.before, after: liveTelemetry.gold.after },
          nasdaq: { before: liveTelemetry.nasdaq.before, after: liveTelemetry.nasdaq.after },
          us30: { before: liveTelemetry.us30.before, after: liveTelemetry.us30.after }
        }
      },
      todayStr
    );

    setEvents((prev) => {
      const exists = prev.some((e) => e.id === customId);
      return exists ? prev.map((e) => (e.id === customId ? synthesized : e)) : [synthesized, ...prev];
    });
    setSelectedEventId(customId);
  };

  // Reset calendar to clean official baseline & re-fetch live feed
  const handleResetToOfficialFeed = () => {
    const todayStr = getTodayDateStr();
    localStorage.removeItem('psychetrade_macro_events_v4_live');
    localStorage.removeItem('psychetrade_macro_events_v5_live');
    localStorage.removeItem('psychetrade_live_weekly_feed_v1');
    setEvents(INITIAL_MACRO_EVENTS.map((e) => sanitizeMacroEventRecord(e, todayStr)));
    setSelectedEventId(INITIAL_MACRO_EVENTS[0].id);
    setSimulatedActual(null);
    fetchMacroTelemetry(true);
    setWebSyncNotice('Reset & force-synced calendar with official BLS, BEA, Federal Reserve, and ISM release data.');
  };

  // Live Web Grounding Sync for Official BLS / BEA / Fed Release Numbers & Sub-Components
  const handleSyncOfficialWebPrint = async () => {
    try {
      setIsWebSyncing(true);
      setWebSyncNotice(null);
      const res = await apiFetch('/api/macro-live-web-sync', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        body: JSON.stringify({
          indicatorId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          unit: selectedEvent.unit
        })
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setWebSyncNotice(`Official print sync unavailable on this host (HTTP ${res.status}).`);
        return;
      }
      const result = await res.json();
      if (!res.ok) {
        setWebSyncNotice(result?.error || `Official print sync returned HTTP ${res.status}.`);
        return;
      }
      if (Array.isArray(result.sources)) {
        setWebSyncSources(result.sources);
      }
      if (result.success && result.data) {
        const d = result.data;
        setEvents((prev) =>
          prev.map((ev) => {
            if (ev.id !== selectedEvent.id) return ev;
            return {
              ...ev,
              date: d.releaseDate || ev.date,
              releaseTime: d.releaseTime || ev.releaseTime,
              period: d.period || ev.period,
              sourceAgency: d.sourceAgency || ev.sourceAgency,
              status: d.status === 'UPCOMING' ? 'UPCOMING' : d.status === 'RELEASED' ? 'RELEASED' : ev.status,
              actual: typeof d.actual === 'number' ? d.actual : ev.actual,
              forecast: typeof d.forecast === 'number' ? d.forecast : ev.forecast,
              previous: typeof d.previous === 'number' ? d.previous : ev.previous,
              whisperNumber: typeof d.whisper === 'number' ? d.whisper : ev.whisperNumber,
              components:
                Array.isArray(d.components) && d.components.length > 0
                  ? d.components
                  : ev.components
            };
          })
        );
        setSimulatedActual(null);
        setWebSyncNotice(
          d.headlineSummary ||
            `Synced official ${selectedEvent.shortName} release from live BLS/BEA/Fed calendar & web grounding.`
        );
      } else if (result.notice || result.groundingError) {
        setWebSyncNotice(result.groundingError || result.notice);
      }
    } catch (err: any) {
      setWebSyncNotice(err?.message || 'Unable to reach official print sync service.');
    } finally {
      setIsWebSyncing(false);
    }
  };

  // Commit Simulated / Live Print directly as Official Print in Personal Calendar
  const handleCommitOfficialPrint = () => {
    const printToCommit = simulatedActual !== null ? simulatedActual : analysis.effectiveActual;
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === selectedEvent.id
          ? {
              ...ev,
              status: 'RELEASED',
              actual: printToCommit
            }
          : ev
      )
    );
    setSimulatedActual(null);
    setWebSyncNotice(
      `Locked ${printToCommit}${selectedEvent.unit} as official RELEASED print for ${selectedEvent.shortName}.`
    );
  };

  useEffect(() => {
    fetchMacroTelemetry(false);
    const onGlobalRefresh = () => {
      fetchMacroTelemetry(true);
    };
    window.addEventListener('the-intel-refresh-all', onGlobalRefresh);
    return () => window.removeEventListener('the-intel-refresh-all', onGlobalRefresh);
  }, []);

  useEffect(() => {
    if (!autoPollEnabled) return;
    const timer = setInterval(() => {
      fetchMacroTelemetry(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [autoPollEnabled]);

  const handleGenerateDeskBrief = async () => {
    setIsGeneratingBrief(true);
    setDeskBrief('');
    setDeskBriefError(null);
    try {
      const res = await requestMacroAiIntel('event_playbook', {
        eventTitle: selectedEvent.title,
        category: selectedEvent.category,
        status: selectedEvent.status,
        actual: analysis.effectiveActual,
        forecast: selectedEvent.forecast,
        previous: selectedEvent.previous,
        unit: selectedEvent.unit,
        companionComponents: (selectedEvent as { companionComponents?: MacroNewsEvent['components'] }).companionComponents || selectedEvent.components,
        activeRegime: liveTelemetry.activeRegime,
        yield2Y: liveTelemetry.us2y?.after ?? 4.28,
        yield10Y: liveTelemetry.us10y?.after ?? 4.45
      });

      if (res.success && res.intel) {
        setDeskBrief(res.intel);
      } else {
        setDeskBriefError(res.error || 'Live AI desk briefing could not be generated. Please check backend connection and GEMINI_API_KEY configuration.');
      }
    } catch (err: any) {
      setDeskBriefError(err?.message || 'Unable to generate live macro desk brief.');
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const todayStr = getTodayDateStr();
    return events.filter((ev) => {
      if (currencyFilter !== 'ALL' && ev.country !== currencyFilter) return false;
      if (calendarFilter === 'RELEASED' && ev.status !== 'RELEASED') return false;
      if (calendarFilter === 'UPCOMING' && ev.status !== 'UPCOMING') return false;
      if (calendarFilter === 'CRITICAL' && ev.importance !== 'Critical') return false;
      if (categoryFilter !== 'ALL' && ev.category !== categoryFilter) return false;

      // Thematic Grouping Filter
      if (themeFilter === 'INFLATION') {
        const isInflation = ev.category === 'Inflation' || ev.code === 'CPI' || ev.code === 'PCE' || ev.code === 'PPI' || ev.code === 'FOMC';
        if (!isInflation) return false;
      } else if (themeFilter === 'LABOR') {
        const isLabor = ev.category === 'Employment' || ev.code === 'NFP' || ev.code === 'ADP' || ev.code === 'CLAIMS' || ev.code === 'JOLTS';
        if (!isLabor) return false;
      } else if (themeFilter === 'GROWTH') {
        const isGrowth = ev.category === 'Economic Growth' || ev.category === 'Consumer Activity' || ev.category === 'Manufacturing' || ev.code === 'GDP' || ev.code === 'RETAIL' || ev.code === 'ISM_MFG' || ev.code === 'ISM_SVC' || ev.code === 'MICHIGAN';
        if (!isGrowth) return false;
      }

      if (
        searchQuery.trim() &&
        !ev.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !ev.shortName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !ev.code.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Date Filtering
      const evDate = (ev.date || '').slice(0, 10);
      if (customDate) {
        if (evDate !== customDate) return false;
      } else if (datePreset === 'TODAY') {
        if (evDate !== todayStr) return false;
      } else if (datePreset === 'THIS_WEEK') {
        if (!isDateInCurrentWeek(evDate)) return false;
      } else if (datePreset === 'NEXT_WEEK') {
        if (!isDateInNextWeek(evDate)) return false;
      }

      return true;
    });
  }, [events, currencyFilter, calendarFilter, categoryFilter, themeFilter, searchQuery, datePreset, customDate]);

  const filteredLiveWeeklyFeed = useMemo(() => {
    const todayStr = getTodayDateStr();
    return liveWeeklyFeed.filter((item) => {
      if (currencyFilter !== 'ALL' && (item.currency || 'USD') !== currencyFilter) return false;
      if (calendarFilter === 'RELEASED' && item.status !== 'RELEASED') return false;
      if (calendarFilter === 'UPCOMING' && item.status !== 'UPCOMING') return false;
      if (calendarFilter === 'CRITICAL' && item.impact !== 'CRITICAL') return false;

      // Thematic Grouping Filter
      const titleLower = (item.title || '').toLowerCase();
      if (themeFilter === 'INFLATION') {
        if (!titleLower.includes('cpi') && !titleLower.includes('pce') && !titleLower.includes('inflation') && !titleLower.includes('ppi') && !titleLower.includes('fomc') && !titleLower.includes('fed')) return false;
      } else if (themeFilter === 'LABOR') {
        if (!titleLower.includes('payroll') && !titleLower.includes('unemployment') && !titleLower.includes('claims') && !titleLower.includes('job') && !titleLower.includes('adp') && !titleLower.includes('wage')) return false;
      } else if (themeFilter === 'GROWTH') {
        if (!titleLower.includes('gdp') && !titleLower.includes('retail') && !titleLower.includes('pmi') && !titleLower.includes('ism') && !titleLower.includes('michigan') && !titleLower.includes('sales')) return false;
      }

      if (
        searchQuery.trim() &&
        !item.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(item.sourceAgency || '').toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }

      // Date Filtering
      const itemDate = (item.releaseDate || (item.dateIso ? item.dateIso.slice(0, 10) : '')).slice(0, 10);
      if (customDate) {
        if (itemDate !== customDate) return false;
      } else if (datePreset === 'TODAY') {
        if (itemDate !== todayStr) return false;
      } else if (datePreset === 'THIS_WEEK') {
        if (!isDateInCurrentWeek(itemDate)) return false;
      } else if (datePreset === 'NEXT_WEEK') {
        if (!isDateInNextWeek(itemDate)) return false;
      }

      return true;
    });
  }, [liveWeeklyFeed, currencyFilter, calendarFilter, themeFilter, searchQuery, datePreset, customDate]);

  const availableDates = useMemo(() => {
    const datesMap = new Map<string, number>();
    // Aggregate dates across both core catalysts and live calendar feed for quick jumping
    events.forEach((e) => {
      const d = (e.date || '').slice(0, 10);
      if (d) datesMap.set(d, (datesMap.get(d) || 0) + 1);
    });
    liveWeeklyFeed.forEach((item) => {
      const d = (item.releaseDate || (item.dateIso ? item.dateIso.slice(0, 10) : '')).slice(0, 10);
      if (d) datesMap.set(d, (datesMap.get(d) || 0) + 1);
    });
    return Array.from(datesMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count, label: formatDateDisplay(date) }));
  }, [events, liveWeeklyFeed]);

  const displayedCount = calendarViewMode === 'CORE_19_PHASE' ? filteredEvents.length : filteredLiveWeeklyFeed.length;

  const activeRegimeInfo =
    MACRO_REGIMES[analysis.impliedRegime] ||
    MACRO_REGIMES[liveTelemetry.activeRegime] ||
    MACRO_REGIMES.GOLDILOCKS;

  const playTestAudioChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      console.error('Audio chime failed:', e);
    }
  };

  return (
    <div className="space-y-4 text-left select-none pb-24">
      {/* ===================================================================== */}
      {/* TAB 1: RADAR — ECONOMIC CALENDAR & HIGH-IMPACT CATALYSTS              */}
      {/* ===================================================================== */}
      {macroActiveTab === 'radar' && (
        <div className="space-y-4">
          {/* Next Critical Catalyst Countdown + Pre-Event Guard Bar */}
          {nextCatalystCountdown && (
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center justify-between sm:justify-start gap-2 text-xs min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Clock className={`w-3.5 h-3.5 shrink-0 ${nextCatalystCountdown.isWithinLockWindow ? 'text-red-400' : 'text-amber-400'}`} />
                  <span className="text-slate-400 shrink-0">Next:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEventId(nextCatalystCountdown.event.id);
                      setIsEventModalOpen(true);
                    }}
                    className="font-semibold text-white hover:text-[#B388FF] transition cursor-pointer truncate"
                  >
                    {nextCatalystCountdown.event.country} · {nextCatalystCountdown.event.shortName}
                  </button>
                </div>
                <span className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded border shrink-0 ${
                  nextCatalystCountdown.isWithinLockWindow
                    ? 'bg-red-500/15 text-red-300 border-red-500/30'
                    : nextCatalystCountdown.isWithinAlertWindow
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-black/40 text-emerald-300 border-white/10'
                }`}>
                  T-{nextCatalystCountdown.formattedCountdown}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const nextEnabled = !preEventAlertsEnabled;
                    if (nextEnabled) {
                      await requestPreEventNotificationPermission();
                    }
                    setPreEventAlertsEnabled(nextEnabled);
                    void saveUserMacroState({ preEventAlertsEnabled: nextEnabled });
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                    preEventAlertsEnabled
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {preEventAlertsEnabled ? <Bell className="w-3 h-3 shrink-0" /> : <BellOff className="w-3 h-3 shrink-0" />}
                  <span>{preEventAlertsEnabled ? '15m Alerts On' : '15m Alerts'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextLock = !autoLockBeforeCritical;
                    setAutoLockBeforeCritical(nextLock);
                    void saveUserMacroState({ autoLockBeforeCritical: nextLock });
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                    autoLockBeforeCritical
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white'
                  }`}
                  title="Automatically lock execution for 10m if T-5m before a Critical release"
                >
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>{autoLockBeforeCritical ? '5m Auto-Lock On' : '5m Auto-Lock'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick Compact Market Pulse Banner (Toggled via Config) */}
          {showMarketTicker && (
            <div className="bg-gradient-to-b from-[#0E131F]/90 to-[#0B0F19]/90 backdrop-blur-xl border border-white/[0.06] rounded-2xl p-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <span className="col-span-2 sm:col-span-1 inline-flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0">
                  Live Market Pulse
                </span>
                <span className="text-white font-mono font-bold tabular-nums">Gold ${liveTelemetry.gold.after.toFixed(1)}</span>
                <span className="text-white/20 hidden sm:inline">·</span>
                <span className="text-white font-mono font-bold tabular-nums">DXY {liveTelemetry.dxy.after.toFixed(2)}</span>
                <span className="text-white/20 hidden sm:inline">·</span>
                <span className="text-white font-mono font-bold tabular-nums">10Y {liveTelemetry.us10y.after.toFixed(2)}%</span>
                <span className="text-white/20 hidden sm:inline">·</span>
                <span className="text-emerald-400 font-mono font-bold tabular-nums">Fed Cut {liveTelemetry.fedWatch.prob25bpCut}%</span>
                <span className="text-white/20 hidden md:inline">·</span>
                <span className="text-slate-400 hidden md:inline">Regime: <strong className="text-white">{activeRegimeInfo.name}</strong></span>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0 border-t border-white/[0.06] sm:border-t-0">
                <button
                  type="button"
                  onClick={() => setIsAiDispatchModalOpen(true)}
                  className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-gradient-to-r from-[#7C4DFF]/25 to-[#00E676]/20 hover:from-[#7C4DFF]/35 hover:to-[#00E676]/30 border border-[#7C4DFF]/40 text-[11px] font-bold text-white transition cursor-pointer flex items-center gap-1 shadow-sm active:scale-95 whitespace-nowrap"
                  title="Open Executive AI Macro Dispatch"
                >
                  <Sparkles className="w-3 h-3 text-[#B388FF]" />
                  <span>AI Daily Dispatch</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMacroActiveTab('pulse');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-[11px] font-semibold text-[#B388FF] hover:text-white transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>8-Asset Pulse →</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fetchMacroTelemetry(true)}
                    disabled={isFetchingFeed}
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition cursor-pointer"
                    title="Refresh Live Telemetry"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#B388FF] ${isFetchingFeed ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* 🗓️ HERO ECONOMIC NEWS CALENDAR (Calendar Grid + List View, Click Event -> Modal Breakdown) */}
          <MacroCalendarBoard
            events={events}
            liveWeeklyFeed={liveWeeklyFeed}
            filteredEvents={filteredEvents}
            filteredLiveWeeklyFeed={filteredLiveWeeklyFeed}
            selectedEventId={selectedEventId}
            simulatedActual={simulatedActual}
            calendarViewMode={calendarViewMode}
            setCalendarViewMode={setCalendarViewMode}
            currencyFilter={currencyFilter}
            setCurrencyFilter={setCurrencyFilter}
            calendarFilter={calendarFilter}
            setCalendarFilter={setCalendarFilter}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            datePreset={datePreset}
            setDatePreset={setDatePreset}
            customDate={customDate}
            setCustomDate={setCustomDate}
            upcomingHighImpactEvents={upcomingHighImpactEvents}
            isFetchingFeed={isFetchingFeed}
            onOpenCoreEvent={(eventId) => {
              setSelectedEventId(eventId);
              setIsEventModalOpen(true);
            }}
            onOpenLiveFeedItem={(item) => {
              handleSelectLiveFeedItem(item);
              setIsEventModalOpen(true);
            }}
            onQuickLogEvent={(item) => {
              if (item.eventId) setSelectedEventId(item.eventId);
              if (onLogMacroTrade) {
                const matchedEv = item.eventId ? events.find((e) => e.id === item.eventId) : undefined;
                const evAnalysis = matchedEv ? computeEventMacroAnalysis(matchedEv) : null;
                const goldVerdict = resolveUnifiedAssetDirection('XAUUSD', {
                  activeRegime: liveTelemetry.activeRegime,
                  realYieldBps: liveTelemetry.realYield10y.changeBps,
                  us2yChangeBps: liveTelemetry.us2y.changeBps,
                  dxyPct: liveTelemetry.dxy.changePct,
                  goldPct: liveTelemetry.gold.changePct,
                  nasdaqPct: liveTelemetry.nasdaq.changePct,
                  us30Pct: liveTelemetry.us30.changePct,
                  btcPct: getLiveMarketQuote('BTCUSD').changePct,
                  eventGoldBias: evAnalysis?.assetBiases.gold,
                  eventUsdBias: evAnalysis?.assetBiases.usd,
                  eventNasdaqBias: evAnalysis?.assetBiases.nasdaq,
                  eventUs30Bias: evAnalysis?.assetBiases.us30,
                  eventTitle: item.title
                });

                let logAsset = 'Gold (XAUUSD)';
                let logDirection: 'Buy' | 'Sell' = goldVerdict.direction === 'Buy' ? 'Buy' : 'Sell';

                if (evAnalysis) {
                  if (evAnalysis.assetBiases.gold === 'Bullish') {
                    logAsset = 'Gold (XAUUSD)';
                    logDirection = 'Buy';
                  } else if (evAnalysis.assetBiases.gold === 'Bearish') {
                    logAsset = 'Gold (XAUUSD)';
                    logDirection = 'Sell';
                  } else if (evAnalysis.assetBiases.usd === 'Bullish') {
                    logAsset = 'DXY Index';
                    logDirection = 'Buy';
                  } else if (evAnalysis.assetBiases.usd === 'Bearish') {
                    logAsset = 'DXY Index';
                    logDirection = 'Sell';
                  }
                } else if (goldVerdict.direction === 'Wait') {
                  logAsset = item.higherIsHawkish ? 'DXY Index' : 'Gold (XAUUSD)';
                  logDirection = item.higherIsHawkish ? 'Buy' : 'Sell';
                }

                onLogMacroTrade({
                  asset: logAsset,
                  direction: logDirection,
                  riskReward: '1:2',
                  notes: `Macro setup (${logDirection} ${logAsset}) aligned with ${item.title} (${item.releaseTime}) · Regime: ${liveTelemetry.activeRegime}${evAnalysis ? ` · Signal: ${evAnalysis.underlyingSignal}` : ''}.`
                });
              }
            }}
            onSyncFeed={() => {
              handleResetToOfficialFeed();
            }}
            onResetFilters={() => {
              setCurrencyFilter('ALL');
              setCustomDate('');
              setDatePreset('ALL');
              setSearchQuery('');
              setCalendarFilter('ALL');
              setCategoryFilter('ALL');
              setThemeFilter('ALL');
            }}
            onOpenBlsModal={() => setIsBlsModalOpen(true)}
            onOpenCheatSheet={() => setIsCheatSheetOpen(true)}
            onOpenAiDispatch={() => setIsAiDispatchModalOpen(true)}
          />

          {/* 🏛️ MAJOR ECONOMIC INDICATORS (OFFICIAL BLS RSS FEED — COLLAPSIBLE PANEL) */}
          <MajorEconomicIndicatorsWidget
            defaultExpanded={false}
            onSelectEvent={(eventId) => {
              setSelectedEventId(eventId);
              setIsEventModalOpen(true);
            }}
            onApplyIndicatorToEvent={handleApplyBlsIndicator}
            onApplyAllIndicators={handleApplyAllBlsIndicators}
            onOpenFeedModal={() => setIsBlsModalOpen(true)}
          />

          {/* ⚡ TODAY'S HIGH-CONVICTION TRADE IDEA AT A GLANCE (COLLAPSIBLE) */}
          <TradeIdeaGlanceCard
            defaultCollapsed={true}
            isSimpleMode={isSimpleMode}
            onToggleMode={toggleViewMode}
            onOpenCheatSheet={() => setIsCheatSheetOpen(true)}
            liveContext={{
              activeRegime: liveTelemetry.activeRegime,
              realYieldBps: liveTelemetry.realYield10y.changeBps,
              dxyPct: liveTelemetry.dxy.changePct,
              us2yChangeBps: liveTelemetry.us2y.changeBps,
              us2yRate: liveTelemetry.us2y.after,
              us10yRate: liveTelemetry.us10y.after,
              dxyPrice: liveTelemetry.dxy.after,
              goldPct: liveTelemetry.gold.changePct,
              nasdaqPct: liveTelemetry.nasdaq.changePct,
              us30Pct: liveTelemetry.us30.changePct,
              btcPct: getLiveMarketQuote('BTCUSD').changePct,
              fedProbCut: liveTelemetry.fedWatch.prob25bpCut,
              eventGoldBias: analysis.assetBiases.gold,
              eventUsdBias: analysis.assetBiases.usd,
              eventNasdaqBias: analysis.assetBiases.nasdaq,
              eventUs30Bias: analysis.assetBiases.us30,
              eventTitle: selectedEvent.shortName || selectedEvent.title,
              lastUpdated: lastFetchedAt
            }}
            onLogTrade={(setup) => {
              if (onLogMacroTrade) {
                onLogMacroTrade({
                  asset: setup.asset,
                  direction: setup.direction,
                  notes: setup.notes,
                  riskReward: setup.riskReward || '1:2.5'
                });
              }
            }}
            onSwitchToPro={() => {
              if (isSimpleMode) toggleViewMode();
            }}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: PULSE — 8-ASSET BENCHMARK TELEMETRY, FEDWATCH & YIELD DYNAMICS */}
      {/* ===================================================================== */}
      {macroActiveTab === 'pulse' && (
        <div className="space-y-4 animate-fade-in font-sans">
          {/* Pulse Header & Auto-Sync Bar */}
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  Live Stream
                </span>
                <span className="text-xs text-slate-400 font-medium">Synced {lastFetchedAt}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight mt-1 flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                Cross-Market Telemetry Pulse
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                8-Asset institutional benchmark, 10Y TIPS real yields, and CME FedWatch implied probabilities
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchMacroTelemetry(true)}
                disabled={isFetchingFeed}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#B388FF] ${isFetchingFeed ? 'animate-spin' : ''}`} />
                <span>{isFetchingFeed ? 'Syncing...' : '↻ Refresh Telemetry'}</span>
              </button>
            </div>
          </div>

          {/* AI YIELD CURVE & REGIME SYNTHESIS (GEMINI 3.8 FLASH) */}
          <MacroAiRegimeSynthesisCard
            activeRegime={liveTelemetry.activeRegime}
            yield2Y={liveTelemetry.us2y?.after ?? 4.28}
            yield10Y={liveTelemetry.us10y?.after ?? 4.45}
            dxy={liveTelemetry.dxy?.after ?? 101.45}
            goldPrice={liveTelemetry.gold?.after ?? 4132.3}
            nasdaqPrice={liveTelemetry.nasdaq?.after ?? 27115.5}
            dowPrice={liveTelemetry.us30?.after ?? 52162.0}
            sentimentIndex="Neutral"
          />

          {/* 8-Asset Live Benchmark Grid */}
          <div className="bg-gradient-to-b from-[#0E131F]/90 to-[#0B0F19]/90 border border-white/10 rounded-2xl p-4 space-y-4 shadow-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#B388FF]" />
                Primary Institutional Asset Monitors (8 Nodes)
              </span>
              <span className="text-[11px] text-slate-400 font-mono">Live Exchange Feeds</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {[
                {
                  label: 'US 2Y Yield',
                  sub: 'Fed Policy Path',
                  val: `${liveTelemetry.us2y.after.toFixed(2)}%`,
                  delta: `${liveTelemetry.us2y.changeBps >= 0 ? '+' : ''}${liveTelemetry.us2y.changeBps} bps`,
                  up: liveTelemetry.us2y.changeBps >= 0
                },
                {
                  label: 'US 10Y Yield',
                  sub: 'Growth/Inflation',
                  val: `${liveTelemetry.us10y.after.toFixed(2)}%`,
                  delta: `${liveTelemetry.us10y.changeBps >= 0 ? '+' : ''}${liveTelemetry.us10y.changeBps} bps`,
                  up: liveTelemetry.us10y.changeBps >= 0
                },
                {
                  label: '10Y Real (TIPS)',
                  sub: 'Gold Bridge (-0.8)',
                  val: `${liveTelemetry.realYield10y.after.toFixed(2)}%`,
                  delta: `${liveTelemetry.realYield10y.changeBps >= 0 ? '+' : ''}${liveTelemetry.realYield10y.changeBps} bps`,
                  up: liveTelemetry.realYield10y.changeBps >= 0
                },
                {
                  label: '2s10s Curve',
                  sub: liveTelemetry.yieldCurve2s10s.state,
                  val: `+${liveTelemetry.yieldCurve2s10s.after} bps`,
                  delta: `${liveTelemetry.yieldCurve2s10s.changeBps >= 0 ? '+' : ''}${liveTelemetry.yieldCurve2s10s.changeBps} bps`,
                  up: liveTelemetry.yieldCurve2s10s.changeBps >= 0
                },
                {
                  label: 'DXY Index',
                  sub: 'USD Confirmation',
                  val: liveTelemetry.dxy.after.toFixed(2),
                  delta: `${liveTelemetry.dxy.changePct >= 0 ? '+' : ''}${liveTelemetry.dxy.changePct}%`,
                  up: liveTelemetry.dxy.changePct >= 0
                },
                {
                  label: 'Gold (XAUUSD)',
                  sub: 'Real Yield Inverse',
                  val: `$${liveTelemetry.gold.after.toFixed(1)}`,
                  delta: `${liveTelemetry.gold.changePct >= 0 ? '+' : ''}${liveTelemetry.gold.changePct}%`,
                  up: liveTelemetry.gold.changePct >= 0
                },
                {
                  label: 'Nasdaq (US100)',
                  sub: 'Duration Equities',
                  val: liveTelemetry.nasdaq.after.toLocaleString(),
                  delta: `${liveTelemetry.nasdaq.changePct >= 0 ? '+' : ''}${liveTelemetry.nasdaq.changePct}%`,
                  up: liveTelemetry.nasdaq.changePct >= 0
                },
                {
                  label: 'US30 (Dow)',
                  sub: 'Cyclical Growth',
                  val: liveTelemetry.us30.after.toLocaleString(),
                  delta: `${liveTelemetry.us30.changePct >= 0 ? '+' : ''}${liveTelemetry.us30.changePct}%`,
                  up: liveTelemetry.us30.changePct >= 0
                }
              ].map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 flex flex-col justify-between hover:border-white/20 transition">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-300 truncate">{item.label}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-1">
                    <span className="text-sm font-mono font-bold text-white tabular-nums">{item.val}</span>
                    <span
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        item.up ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {item.delta}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 truncate mt-1">{item.sub}</span>
                </div>
              ))}
            </div>

            {/* Active Regime & FedWatch Implied Probability Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider block">
                  Active Macroeconomic Regime
                </span>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{activeRegimeInfo.name}</h4>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Regime Confirmed
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{activeRegimeInfo.description}</p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                  <span className="text-emerald-400">✓ Best: {activeRegimeInfo.bestFor.join(', ')}</span>
                  <span className="text-white/20">·</span>
                  <span className="text-red-400">✗ Avoid: {activeRegimeInfo.avoid.join(', ')}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider block">
                  CME FedWatch Rate Probabilities
                </span>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/5">
                    <span className="text-[10px] text-slate-400 block">Target Range</span>
                    <span className="text-xs font-bold text-white">{liveTelemetry.fedWatch.currentTargetRange}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[10px] text-emerald-300 block">25bp Cut</span>
                    <span className="text-xs font-bold text-emerald-400">{liveTelemetry.fedWatch.prob25bpCut}%</span>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <span className="text-[10px] text-amber-300 block">Hold Probability</span>
                    <span className="text-xs font-bold text-amber-400">{liveTelemetry.fedWatch.probHold}%</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono block text-center">
                  Next Meeting: {liveTelemetry.fedWatch.nextMeetingDate} • Implied Target: {liveTelemetry.fedWatch.impliedTerminalRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Intermarket Dynamics Cards */}
          <CollapsiblePanel
            title="Intermarket Dynamics & Cross-Asset Macro Bridges"
            subtitle="4 Core Institutional Transmission Rules"
            summary={`TIPS vs Gold (-0.8) · US 2Y Policy Anchor · 2s10s Curve (+${liveTelemetry.yieldCurve2s10s.after} bps) · DXY Siphon`}
            defaultOpen={false}
            icon={<Compass className="w-4 h-4 text-[#B388FF]" />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#B388FF]" />
                  <h4 className="text-xs font-bold text-white">1. Real Yields vs. Gold (-0.8 Correlation)</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Gold has zero yield. When 10Y TIPS real yields drop, the opportunity cost of holding non-yielding Gold plunges, driving powerful bullish rallies. When real yields spike higher, Gold suffers sharp liquidations.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-bold text-white">2. US 2Y Treasury: Monetary Policy Anchor</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The 2-Year Treasury yield is the purest market proxy for where the Federal Reserve will set rates over the next 24 months. If tier-1 news prints hot, the 2Y jumps instantly, repricing rate cuts out of the curve.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <h4 className="text-xs font-bold text-white">3. 2s10s Yield Curve Dynamics</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Current curve is at <strong className="text-white">+{liveTelemetry.yieldCurve2s10s.after} bps</strong> ({liveTelemetry.yieldCurve2s10s.state}). Bull steepeners fuel broad equity liquidity and risk-on expansion.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <h4 className="text-xs font-bold text-white">4. US Dollar (DXY) Global Siphon</h4>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  When US yields rise relative to Europe and Japan, cross-border capital flows into USD to capture carry, pushing DXY up and creating headwinds for commodities and risk assets globally.
                </p>
              </div>
            </div>
          </CollapsiblePanel>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: PROTOCOL — 19-PHASE TRANSMISSION & WHAT-IF SIMULATOR           */}
      {/* ===================================================================== */}
      {macroActiveTab === 'protocol' && (
        <div className="space-y-4 animate-fade-in font-sans">
          {/* Event Selector Chips Bar */}
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-3.5 space-y-2 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-[#B388FF]">
                Select Macro Catalyst:
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Active: <strong className="text-white">{selectedEvent.shortName}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
              {events.map((ev) => {
                const isSelected = ev.id === selectedEvent.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(ev.id);
                      setSimulatedActual(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                      isSelected
                        ? 'bg-[#7C4DFF] text-white border-[#7C4DFF] shadow-sm'
                        : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border-white/5'
                    }`}
                  >
                    <span>{ev.shortName}</span>
                    <span className="text-[10px] ml-1.5 opacity-70 font-mono">
                      {ev.actual !== null ? `${ev.actual}${ev.unit}` : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deep Macro Protocol Interactive Checklist (Phases 1-19) */}
          <MacroProtocolWorkbench
            activeSubTab="protocol"
            selectedEvent={selectedEvent}
            analysis={analysis}
            customScores={customScores}
            setCustomScores={setCustomScores}
            onLogMacroTrade={onLogMacroTrade}
            onTriggerTerminalLock={onTriggerTerminalLock}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: REGIMES — MACRO REGIMES MATRIX & CONFLICT SCENARIOS            */}
      {/* ===================================================================== */}
      {macroActiveTab === 'regimes' && (
        <div className="space-y-4 animate-fade-in font-sans">
          {/* AI MACRO REGIME & ASSET CORRELATION SYNTHESIS (GEMINI 3.8 FLASH) */}
          <MacroAiRegimeSynthesisCard
            activeRegime={liveTelemetry.activeRegime}
            yield2Y={liveTelemetry.us2y?.after ?? 4.28}
            yield10Y={liveTelemetry.us10y?.after ?? 4.45}
            dxy={liveTelemetry.dxy?.after ?? 101.45}
            goldPrice={liveTelemetry.gold?.after ?? 4132.3}
            nasdaqPrice={liveTelemetry.nasdaq?.after ?? 27115.5}
            dowPrice={liveTelemetry.us30?.after ?? 52162.0}
            sentimentIndex="Neutral"
          />

          <MacroProtocolWorkbench
            activeSubTab="regimes"
            selectedEvent={selectedEvent}
            analysis={analysis}
            customScores={customScores}
            setCustomScores={setCustomScores}
            onLogMacroTrade={onLogMacroTrade}
            onTriggerTerminalLock={onTriggerTerminalLock}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: DESK — 5M EXECUTION GUARD, PRO EDGE & AI DESK BRIEF           */}
      {/* ===================================================================== */}
      {macroActiveTab === 'desk' && (
        <div className="space-y-4 animate-fade-in font-sans">
          {/* Desk Sub-Segment Navigation */}
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-1.5 flex items-center gap-1 shadow-md">
            {[
              { id: 'checklists', label: '🛡️ 5m Execution Guard', desc: 'Pre & Post News Readiness' },
              { id: 'suggestions', label: '⚡ Pro Edge Suggestions', desc: 'Tactical Asymmetric Setups' },
              { id: 'brief', label: '✨ Institutional AI Brief', desc: 'Strategist Desk Synthesis' }
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setDeskSubTab(sub.id as any)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer flex flex-col items-center justify-center ${
                  deskSubTab === sub.id
                    ? 'bg-[#7C4DFF] text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{sub.label}</span>
                <span className={`text-[10px] hidden sm:block ${deskSubTab === sub.id ? 'text-white/80' : 'text-slate-500'}`}>
                  {sub.desc}
                </span>
              </button>
            ))}
          </div>

          {deskSubTab === 'checklists' && (
            <MacroProtocolWorkbench
              activeSubTab="checklists"
              selectedEvent={selectedEvent}
              analysis={analysis}
              customScores={customScores}
              setCustomScores={setCustomScores}
              onLogMacroTrade={onLogMacroTrade}
              onTriggerTerminalLock={onTriggerTerminalLock}
            />
          )}

          {deskSubTab === 'suggestions' && (
            <MacroProtocolWorkbench
              activeSubTab="suggestions"
              selectedEvent={selectedEvent}
              analysis={analysis}
              customScores={customScores}
              setCustomScores={setCustomScores}
              onLogMacroTrade={onLogMacroTrade}
              onTriggerTerminalLock={onTriggerTerminalLock}
            />
          )}

          {deskSubTab === 'brief' && (
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-[#B388FF] bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#B388FF]" />
                      Strategist Synthesis
                    </span>
                    <span className="text-xs text-slate-400 font-medium">14 Institutional Questions</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-1">
                    Institutional Macro Desk Brief: {selectedEvent.shortName}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateDeskBrief}
                  disabled={isGeneratingBrief}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C4DFF] to-[#6c3ce8] hover:from-[#6c3ce8] hover:to-[#5a2ed0] text-white text-xs font-semibold shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isGeneratingBrief ? 'animate-spin' : ''}`} />
                  <span>{isGeneratingBrief ? 'Synthesizing Desk Brief...' : 'Generate Live Briefing'}</span>
                </button>
              </div>

              {isGeneratingBrief && (
                <div className="p-4 rounded-xl bg-[#7C4DFF]/10 border border-[#7C4DFF]/25 text-xs text-slate-300 space-y-2">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin text-[#B388FF]" />
                    <span>Analyzing real yields, dollar index, and institutional transmission chain...</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-400">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      BLS/BEA delta audited
                    </span>
                    <span className="flex items-center gap-1 text-sky-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                      Yield curve delta calculated
                    </span>
                    <span className="flex items-center gap-1 text-purple-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                      Compiling institutional briefing...
                    </span>
                  </div>
                </div>
              )}

              {deskBriefError && !isGeneratingBrief && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-3">
                  <span>{deskBriefError}</span>
                  <button
                    type="button"
                    onClick={handleGenerateDeskBrief}
                    className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 font-semibold shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {deskBrief && !isGeneratingBrief && (
                <div className="p-4 rounded-xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/40 text-xs text-slate-100 leading-relaxed space-y-3 shadow-md animate-in fade-in duration-300">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[#B388FF] font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#B388FF]" />
                      Institutional Desk Synthesis: {selectedEvent.shortName || selectedEvent.title}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                        ✓ Generated Live
                      </span>
                      <button
                        type="button"
                        onClick={handleGenerateDeskBrief}
                        className="text-[10px] text-slate-400 hover:text-white underline cursor-pointer"
                      >
                        Regenerate
                      </button>
                    </div>
                  </div>
                  <MacroAiMarkdownViewer content={deskBrief} />
                </div>
              )}

              {/* 14 Macro Questions */}
              <CollapsiblePanel
                title="Institutional Macro Audit (14 Questions)"
                subtitle="Complete Macro Audit Checklist"
                summary={`${analysis.fourteenQuestions.length} answers synthesized for ${selectedEvent.shortName}`}
                defaultOpen={false}
                icon={<Shield className="w-4 h-4 text-emerald-400" />}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {analysis.fourteenQuestions.map((item) => (
                    <div
                      key={item.step}
                      className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5 hover:border-white/15 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{item.question}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </CollapsiblePanel>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: CONFIG — MACRO TERMINAL CONFIGURATION & SETTINGS PAGE          */}
      {/* ===================================================================== */}
      {macroActiveTab === 'config' && (
        <div className="space-y-4 animate-fade-in font-sans">
          {/* Header */}
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-md">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-[#B388FF] bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                <Settings className="w-3 h-3 text-[#B388FF]" />
                Terminal Preferences
              </span>
              <span className="text-xs text-slate-400 font-medium">Session Settings</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight mt-1 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#B388FF]" />
              Macro Terminal Configuration
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize visual density, background polling sync, acoustic cues, and tier-1 volatility locks
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CARD 1: Visual Density & Display Mode */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#B388FF]" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    1. Display & Visual Density
                  </h3>
                </div>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  isFocusMode
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-[#7C4DFF]/15 text-[#D8B4FE] border-[#7C4DFF]/30'
                }`}>
                  {isFocusMode ? '🍃 Focus View' : '📊 Pro Terminal'}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                {/* Mode Selector */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Workspace Mode</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Focus View reduces clutter to essential catalysts. Pro Terminal exposes all 8-asset tables & forensic depth.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleViewMode}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                      isFocusMode
                        ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30'
                        : 'bg-[#7C4DFF] text-white hover:bg-[#6c3ce8]'
                    }`}
                  >
                    {isFocusMode ? 'Switch to Pro' : 'Switch to Focus'}
                  </button>
                </div>

                {/* Show 8-Asset Ticker on Radar */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Market Pulse Ticker on Radar</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Display live Gold, DXY, and 10Y Yield ticker strip on the economic calendar page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateDisplayPreferences) {
                        onUpdateDisplayPreferences({ showMarketTicker: !showMarketTicker });
                      } else {
                        setShowFullTickerLocal(!showFullTickerLocal);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      showMarketTicker
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-slate-400 border border-white/10'
                    }`}
                  >
                    {showMarketTicker ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Filter high-impact only */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">High-Impact Catalysts Filter</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Filter calendar by default to tier-1 high-volatility events only.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateDisplayPreferences) {
                        onUpdateDisplayPreferences({ onlyHighImpactEvents: !onlyHighImpact });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      onlyHighImpact
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-slate-400 border border-white/10'
                    }`}
                  >
                    {onlyHighImpact ? 'FILTERED' : 'ALL EVENTS'}
                  </button>
                </div>
              </div>
            </div>

            {/* CARD 2: Live Data Streams & Telemetry */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    2. Telemetry & Live Data Feeds
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  Last sync: {lastFetchedAt}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                {/* 15s Auto Polling */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">15-Second Background Auto-Sync</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Automatically queries live Treasury yields, DXY, and Gold prices every 15 seconds.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoPollEnabled((p) => !p)}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      autoPollEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-slate-400 border border-white/10'
                    }`}
                  >
                    {autoPollEnabled ? 'ACTIVE' : 'PAUSED'}
                  </button>
                </div>

                {/* Force Manual Refresh */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Force Refresh All Feeds</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Instantly query official BLS, BEA, Fed, and exchange feeds.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchMacroTelemetry(true)}
                    disabled={isFetchingFeed}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-semibold text-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#B388FF] ${isFetchingFeed ? 'animate-spin' : ''}`} />
                    <span>{isFetchingFeed ? 'Syncing...' : 'Refresh Now'}</span>
                  </button>
                </div>

                {/* Reset to Official Baseline */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Reset to Official Baseline</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Purges custom What-If simulator numbers and restores official government prints.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetToOfficialFeed}
                    className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-semibold text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    Reset Baseline
                  </button>
                </div>
              </div>
            </div>

            {/* CARD 3: Audio & Tactical Sound FX */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    3. Tactical Sound FX
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {displayPreferences?.soundEnabled !== false ? '🔊 Enabled' : '🔇 Muted'}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Terminal Sound Effects</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Plays acoustic confirmation cues on news surprises, trade logs, and risk alerts.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const current = displayPreferences?.soundEnabled !== false;
                      if (onUpdateDisplayPreferences) {
                        onUpdateDisplayPreferences({ soundEnabled: !current });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition cursor-pointer ${
                      displayPreferences?.soundEnabled !== false
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-slate-400 border border-white/10'
                    }`}
                  >
                    {displayPreferences?.soundEnabled !== false ? 'ENABLED' : 'MUTED'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">Test Audio Synthesis</span>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Synthesizes a 880Hz → 1320Hz glass acoustic chime using Web Audio API.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={playTestAudioChime}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-semibold text-xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                    <span>Test Chime</span>
                  </button>
                </div>
              </div>
            </div>

            {/* CARD 4: Risk & News Volatility Safeguards */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    4. News Volatility Safeguards
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                  Volatility Guard
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-2">
                  <span className="font-bold text-white block">Pre-News Terminal Volatility Lock</span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Triggering a volatility lock enforces the golden rule: «Do not enter within 5 minutes before or after tier-1 economic prints» to prevent spread widening and liquidity sweep stop-outs.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (onTriggerTerminalLock) {
                          onTriggerTerminalLock(15, 'Pre-News Volatility Guard (15m Lock)');
                        }
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-semibold text-xs transition cursor-pointer text-center"
                    >
                      🔒 15m News Lock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onTriggerTerminalLock) {
                          onTriggerTerminalLock(30, 'Tier-1 Major Volatility Guard (30m Lock)');
                        }
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-semibold text-xs transition cursor-pointer text-center"
                    >
                      🛑 30m Major Lock
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 5: Connected Data Sources & Health */}
            <div className="md:col-span-2 bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    5. Institutional Data Sources & Connectivity
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-emerald-400">All Nodes Active</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs font-mono">
                {[
                  { name: 'FRED API', role: 'Treasury & TIPS Data', status: 'Connected' },
                  { name: 'BLS Engine', role: 'CPI, PPI, NFP Prints', status: 'Connected' },
                  { name: 'BEA Stream', role: 'PCE, GDP Revisions', status: 'Connected' },
                  { name: 'CME FedWatch', role: 'FOMC Implied Rates', status: 'Connected' },
                  { name: 'TradingView', role: 'Global Economic Feed', status: 'Connected' }
                ].map((s, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-bold">{s.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-sans block">{s.role}</span>
                    <span className="text-[9.5px] text-emerald-400 font-bold block pt-0.5">● {s.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FLOATING BOTTOM NAVIGATION BAR (UNIFIED ERGONOMIC 6-TAB MATRIX)       */}
      {/* Matching Guard & Journal's mobile-navigation-bar                      */}
      {/* ===================================================================== */}
      <div
        id="macro-navigation-bar"
        className="fixed bottom-0 left-0 w-full bg-[#0B0E14]/90 backdrop-blur-xl border-t border-white/[0.07] py-1.5 px-2 z-20 shadow-[0_-8px_30px_rgba(0,0,0,0.6)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-6 gap-1 items-center">
          {[
            { tabId: 'radar', icon: Calendar, label: 'Radar' },
            { tabId: 'pulse', icon: Activity, label: 'Pulse' },
            { tabId: 'protocol', icon: Layers, label: 'Protocol' },
            { tabId: 'regimes', icon: Compass, label: 'Regimes' },
            { tabId: 'desk', icon: Shield, label: 'Desk' },
            { tabId: 'config', icon: Sliders, label: 'Config' }
          ].map((item) => {
            const isActive = macroActiveTab === item.tabId;
            return (
              <button
                key={item.tabId}
                type="button"
                onClick={() => {
                  setMacroActiveTab(item.tabId as any);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-200 cursor-pointer select-none ${
                  isActive
                    ? 'text-white bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                }`}
              >
                <item.icon
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isActive ? 'stroke-[2.25] text-[#B388FF] scale-105' : 'stroke-[1.75]'
                  }`}
                />
                <span
                  className={`text-[9.5px] mt-1 tracking-tight leading-none ${
                    isActive ? 'font-bold text-white' : 'font-medium text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute -top-1.5 w-5 h-0.5 rounded-full bg-gradient-to-r from-[#7C4DFF] to-[#00E676]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session Cheat Sheet Playbook Slide-over / Modal */}
      <SessionCheatSheetModal
        isOpen={isCheatSheetOpen}
        onClose={() => setIsCheatSheetOpen(false)}
        onTriggerCooldown={() => {
          if (onTriggerTerminalLock) onTriggerTerminalLock(15, '15m Cooldown from Cheat Sheet');
        }}
      />

      {/* AI Daily Executive Macro Dispatch Modal */}
      <MacroAiDispatchModal
        isOpen={isAiDispatchModalOpen}
        onClose={() => setIsAiDispatchModalOpen(false)}
        activeRegime={liveTelemetry.activeRegime}
        yield2Y={liveTelemetry.us2y?.after ?? 4.79}
        yield10Y={liveTelemetry.us10y?.after ?? 5.27}
        dxyPrice={liveTelemetry.dxy?.after ?? 102.29}
        dxyChangePct={liveTelemetry.dxy?.changePct ?? 0.35}
        goldPrice={liveTelemetry.gold?.after ?? 4136.7}
        goldChangePct={liveTelemetry.gold?.changePct ?? -0.62}
        nasdaqPrice={liveTelemetry.nasdaq?.after ?? 27115.5}
        nasdaqChangePct={liveTelemetry.nasdaq?.changePct ?? -5.08}
        dowPrice={liveTelemetry.us30?.after ?? 52162}
        dowChangePct={liveTelemetry.us30?.changePct ?? -2.51}
        highImpactEventsToday={upcomingHighImpactEvents}
      />

      {/* AI Macro Trade Idea Auditor Modal */}
      {aiAuditIdea && (
        <MacroAiTradeAuditorModal
          isOpen={Boolean(aiAuditIdea)}
          onClose={() => setAiAuditIdea(null)}
          tradeIdea={aiAuditIdea}
          currentYield2Y={liveTelemetry.us2y?.after ?? 4.28}
          currentYield10Y={liveTelemetry.us10y?.after ?? 4.45}
          dxyPrice={liveTelemetry.dxy?.after ?? 101.45}
        />
      )}

      {/* Official BLS RSS Stream Modal */}
      <BlsRssFeedModal
        isOpen={isBlsModalOpen}
        onClose={() => setIsBlsModalOpen(false)}
        onApplyIndicatorToEvent={handleApplyBlsIndicator}
        onApplyAllIndicators={handleApplyAllBlsIndicators}
      />

      {/* Interactive Event Breakdown Popup Modal (Opened by clicking any calendar event) */}
      <MacroEventModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        event={selectedEvent}
        analysis={analysis}
        safeCrossMarket={safeCrossMarket}
        simulatedActual={simulatedActual}
        setSimulatedActual={setSimulatedActual}
        onSyncOfficialWebPrint={handleSyncOfficialWebPrint}
        isWebSyncing={isWebSyncing}
        onCommitOfficialPrint={handleCommitOfficialPrint}
        webSyncNotice={webSyncNotice}
        webSyncSources={webSyncSources}
        yield2Y={liveTelemetry.us2y?.after ?? 4.28}
        yield10Y={liveTelemetry.us10y?.after ?? 4.45}
        activeRegime={liveTelemetry.activeRegime}
        deskBrief={deskBrief}
        isGeneratingBrief={isGeneratingBrief}
        onGenerateDeskBrief={handleGenerateDeskBrief}
        onOpenFullWorkbench={() => {
          setIsEventModalOpen(false);
          setMacroActiveTab('protocol');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogMacroTrade={onLogMacroTrade}
      />
    </div>
  );
};
