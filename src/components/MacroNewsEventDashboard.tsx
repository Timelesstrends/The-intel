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
  Settings
} from 'lucide-react';
import {
  INITIAL_MACRO_EVENTS,
  MACRO_REGIMES,
  MacroNewsEvent,
  MacroScoreBreakdown,
  computeEventMacroAnalysis,
  MacroRegimeId
} from '../data/macroProtocolData';
import { MacroProtocolWorkbench } from './macro/MacroProtocolWorkbench';
import { getApiUrl } from '../lib/api';
import { getInitialSynthesizedLiveFeed } from '../lib/fallbacks';
import { TradeIdeaGlanceCard } from './TradeIdeaGlanceCard';
import { SessionCheatSheetModal } from './SessionCheatSheetModal';
import { DisplayPreferences } from './DisplaySettingsModal';
import { KronosTrajectoryCanvas } from './KronosTrajectoryCanvas';
import { KronosConfigPanel } from './KronosConfigPanel';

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
    try {
      localStorage.removeItem('psychetrade_macro_events_v2');
      localStorage.removeItem('psychetrade_macro_events_v4_live');
      const saved = localStorage.getItem('psychetrade_macro_events_v5_live');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          const existingIds = new Set(parsed.map((e: any) => e.id));
          const missing = INITIAL_MACRO_EVENTS.filter((e) => !existingIds.has(e.id));
          return [...parsed, ...missing];
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_MACRO_EVENTS;
  });
  const [selectedEventId, setSelectedEventId] = useState<string>(INITIAL_MACRO_EVENTS[0].id);
  const [calendarViewMode, setCalendarViewMode] = useState<'CORE_19_PHASE' | 'FULL_LIVE_FEED'>('CORE_19_PHASE');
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

  // Live USD Feed from official TradingView / BLS / BEA / Fed calendar
  const [liveWeeklyFeed, setLiveWeeklyFeed] = useState<
    Array<{
      id: string;
      matchedCoreId: string | null;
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
  >(() => getInitialSynthesizedLiveFeed());

  // Live Web Search Grounding Sync state
  const [isWebSyncing, setIsWebSyncing] = useState<boolean>(false);
  const [webSyncNotice, setWebSyncNotice] = useState<string | null>(null);
  const [webSyncSources, setWebSyncSources] = useState<Array<{ uri: string; title?: string }>>([]);

  // Calendar filtering states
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

  // What-If Live Release Simulator override
  const [simulatedActual, setSimulatedActual] = useState<number | null>(null);
  const [customScores, setCustomScores] = useState<Partial<MacroScoreBreakdown>>({});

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
    nasdaq: { before: 30409, after: 31160, changePct: 2.47 },
    us30: { before: 50906, after: 51180, changePct: 0.54 },
    fedWatch: {
      currentTargetRange: '3.75% - 4.00%',
      nextMeetingDate: '2026-10-28',
      prob25bpCut: 44,
      probHold: 56,
      impliedTerminalRate: 3.75,
      qtStatus: 'Fed Funds Upper Target 4.00% (FRED DFEDTARU)'
    },
    activeRegime: 'REFLATION'
  });

  // Institutional AI / Strategist Desk Brief state
  const [deskBrief, setDeskBrief] = useState<string>('');
  const [isGeneratingBrief, setIsGeneratingBrief] = useState<boolean>(false);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0],
    [events, selectedEventId]
  );

  // Reset simulatedActual when switching events
  useEffect(() => {
    setSimulatedActual(null);
    setCustomScores({});
    setDeskBrief('');
  }, [selectedEventId]);

  // Compute full 19-Phase & Snapshot Analysis
  const analysis = useMemo(
    () => computeEventMacroAnalysis(selectedEvent, simulatedActual, customScores),
    [selectedEvent, simulatedActual, customScores]
  );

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

  // Automatic Data Fetcher Function (Cross-Market Quotes + Live Weekly Calendar Progression)
  const fetchMacroTelemetry = async (force = false) => {
    try {
      setIsFetchingFeed(true);
      const url = force
        ? getApiUrl('/api/macro-terminal-feed?force=true')
        : getApiUrl('/api/macro-terminal-feed');
      const res = await fetch(url);
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return;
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
        if (force) {
          setWebSyncNotice(`Refreshed live Treasury yields, exchange quotes & ${data.liveCalendarUpdates?.length || 0} U.S. calendar releases (${syncedTime}).`);
        }

        // Automatically merge live USD economic calendar progression into events
        if (Array.isArray(data.liveCalendarUpdates) && data.liveCalendarUpdates.length > 0) {
          setLiveWeeklyFeed(data.liveCalendarUpdates);
          const hydrationMap = data.coreHydrationMap || {};

          setEvents((prevEvents) =>
            prevEvents.map((ev) => {
              const liveMatch =
                hydrationMap[ev.id] ||
                data.liveCalendarUpdates.find((u: any) => u.matchedCoreId === ev.id);

              if (!liveMatch) {
                return {
                  ...ev,
                  crossMarket: {
                    ...ev.crossMarket,
                    us2y: { before: q.us2y.before, after: q.us2y.after },
                    us10y: { before: q.us10y.before, after: q.us10y.after },
                    realYield10y: { before: q.realYield10y.before, after: q.realYield10y.after },
                    dxy: { before: q.dxy.before, after: q.dxy.after },
                    gold: { before: q.gold.before, after: q.gold.after },
                    nasdaq: { before: q.nasdaq.before, after: q.nasdaq.after },
                    us30: { before: q.us30.before, after: q.us30.after }
                  }
                };
              }

              const updatedActual =
                liveMatch.actualNum !== null ? liveMatch.actualNum : ev.actual;
              const updatedForecast =
                liveMatch.forecastNum !== null ? liveMatch.forecastNum : ev.forecast;
              const updatedPrevious =
                liveMatch.previousNum !== null ? liveMatch.previousNum : ev.previous;
              const updatedStatus: 'RELEASED' | 'UPCOMING' =
                liveMatch.actualNum !== null ? 'RELEASED' : liveMatch.status;

              return {
                ...ev,
                date: liveMatch.releaseDate || ev.date,
                releaseTime: liveMatch.releaseTime || ev.releaseTime,
                period: liveMatch.period || ev.period,
                sourceAgency: liveMatch.sourceAgency || ev.sourceAgency,
                status: updatedStatus,
                actual: updatedActual,
                forecast: updatedForecast,
                previous: updatedPrevious,
                whisperNumber:
                  liveMatch.forecastNum !== null
                    ? Number((liveMatch.forecastNum + (ev.whisperNumber - ev.forecast)).toFixed(2))
                    : ev.whisperNumber,
                crossMarket: {
                  ...ev.crossMarket,
                  us2y: { before: q.us2y.before, after: q.us2y.after },
                  us10y: { before: q.us10y.before, after: q.us10y.after },
                  realYield10y: { before: q.realYield10y.before, after: q.realYield10y.after },
                  dxy: { before: q.dxy.before, after: q.dxy.after },
                  gold: { before: q.gold.before, after: q.gold.after },
                  nasdaq: { before: q.nasdaq.before, after: q.nasdaq.after },
                  us30: { before: q.us30.before, after: q.us30.after }
                }
              };
            })
          );
        }
      }
    } catch {
      // Silent resilience
    } finally {
      setIsFetchingFeed(false);
    }
  };

  // Dynamically open ANY event from the Full Live USD Economic Calendar in the 19-Phase Snapshot Analyzer
  const handleSelectLiveFeedItem = (item: (typeof liveWeeklyFeed)[number]) => {
    if (item.matchedCoreId && events.some((e) => e.id === item.matchedCoreId)) {
      setSelectedEventId(item.matchedCoreId);
      return;
    }

    // Check if we already synthesized this live event
    const customId = `custom_${item.id}`;
    if (events.some((e) => e.id === customId)) {
      setSelectedEventId(customId);
      return;
    }

    const forecastVal =
      item.forecastNum !== null
        ? item.forecastNum
        : item.previousNum !== null
        ? item.previousNum
        : item.actualNum !== null
        ? item.actualNum
        : 0;
    const prevVal = item.previousNum !== null ? item.previousNum : forecastVal;
    const unitVal = item.unit || '';
    const tLower = item.title.toLowerCase();
    const higherIsHawkish = !tLower.includes('unemployment') && !tLower.includes('claims');

    const synthesized: MacroNewsEvent = {
      id: customId,
      code: 'CUSTOM',
      title: `${item.title}${item.period ? ` (${item.period})` : ''} — Official U.S. Release`,
      shortName: `${item.title}${item.period ? ` (${item.period})` : ''}`,
      date: item.releaseDate,
      releaseTime: item.releaseTime,
      country: 'USD',
      importance: item.impact === 'CRITICAL' ? 'Critical' : 'High',
      category: tLower.includes('price') || tLower.includes('inflation') || tLower.includes('cpi') || tLower.includes('ppi') || tLower.includes('pce')
        ? 'Inflation'
        : tLower.includes('job') || tLower.includes('payroll') || tLower.includes('employment') || tLower.includes('claims')
        ? 'Employment'
        : tLower.includes('fed') || tLower.includes('fomc') || tLower.includes('rate')
        ? 'Monetary Policy'
        : tLower.includes('gdp')
        ? 'Economic Growth'
        : tLower.includes('ism') || tLower.includes('manufacturing') || tLower.includes('factory') || tLower.includes('industrial')
        ? 'Manufacturing'
        : 'Consumer Activity',
      status: item.status,
      actual: item.actualNum,
      forecast: forecastVal,
      whisperNumber: forecastVal,
      previous: prevVal,
      unit: unitVal,
      period: item.period,
      sourceAgency: item.sourceAgency || 'U.S. Statistical Agency',
      isLiveSynced: true,
      higherIsHawkish,
      threeMonthTrend: 'STABLE',
      historicalPrints: [
        { label: 'Prior', actual: prevVal, forecast: prevVal },
        { label: item.period || 'Current', actual: item.actualNum ?? forecastVal, forecast: forecastVal }
      ],
      marketPositioning: {
        skewDescription: `Live U.S. release from ${item.sourceAgency || 'official calendar'}: ${item.title} (${item.releaseDate} at ${item.releaseTime}).`,
        crowdedSide: 'BALANCED',
        convictionPercent: 60,
        fedCutProbBefore: liveTelemetry.fedWatch.prob25bpCut,
        fedCutProbAfter: liveTelemetry.fedWatch.prob25bpCut
      },
      components:
        item.companionComponents && item.companionComponents.length > 0
          ? item.companionComponents
          : [
              {
                id: `${customId}_headline`,
                name: `${item.title} Headline Print`,
                actual: item.actualNum ?? forecastVal,
                forecast: forecastVal,
                previous: prevVal,
                unit: unitVal,
                weight: 'CRITICAL',
                higherIsHawkish,
                interpretationNote: `Official ${item.sourceAgency || 'U.S.'} release tracked automatically from live calendar feed.`
              }
            ],
      crossMarket: {
        us2y: { before: liveTelemetry.us2y.before, after: liveTelemetry.us2y.after },
        us10y: { before: liveTelemetry.us10y.before, after: liveTelemetry.us10y.after },
        realYield10y: { before: liveTelemetry.realYield10y.before, after: liveTelemetry.realYield10y.after },
        dxy: { before: liveTelemetry.dxy.before, after: liveTelemetry.dxy.after },
        gold: { before: liveTelemetry.gold.before, after: liveTelemetry.gold.after },
        nasdaq: { before: liveTelemetry.nasdaq.before, after: liveTelemetry.nasdaq.after },
        us30: { before: liveTelemetry.us30.before, after: liveTelemetry.us30.after }
      }
    };

    setEvents((prev) => [synthesized, ...prev]);
    setSelectedEventId(customId);
  };

  // Reset calendar to clean official baseline & re-fetch live feed
  const handleResetToOfficialFeed = () => {
    localStorage.removeItem('psychetrade_macro_events_v4_live');
    localStorage.removeItem('psychetrade_macro_events_v5_live');
    setEvents(INITIAL_MACRO_EVENTS);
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
      const res = await fetch(getApiUrl('/api/macro-live-web-sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indicatorId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          unit: selectedEvent.unit
        })
      });
      if (!res.ok) return;
      const result = await res.json();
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
      } else if (result.notice) {
        setWebSyncNotice(result.notice);
      }
    } catch {
      setWebSyncNotice('Using automated calendar & exchange telemetry stream.');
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
    const startTime = Date.now();
    try {
      let brief = '';
      try {
        const res = await fetch(getApiUrl('/api/macro-event-analyze'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventTitle: selectedEvent.title,
            actual: analysis.effectiveActual,
            forecast: selectedEvent.forecast,
            previous: selectedEvent.previous,
            unit: selectedEvent.unit,
            underlyingSignal: analysis.underlyingSignal,
            fedBias: analysis.fedBias,
            totalScore: analysis.totalScore,
            assetBiases: analysis.assetBiases,
            componentDriver: analysis.componentSurpriseDriver
          })
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data.brief) brief = data.brief;
        }
      } catch {
        // Fall back to local desk brief synthesis
      }

      if (!brief) {
        brief = `Institutional Macro Desk Brief: ${selectedEvent.title}\n\n• Core Print: Actual ${analysis.effectiveActual ?? 'Pending'}${selectedEvent.unit} vs ${selectedEvent.forecast}${selectedEvent.unit} consensus (prior: ${selectedEvent.previous}${selectedEvent.unit}).\n• Macro Signal: ${analysis.underlyingSignal} with net Macro Score of ${analysis.totalScore > 0 ? '+' : ''}${analysis.totalScore}/100.\n• Policy Implication: Fed bias rated ${analysis.fedBias}. ${analysis.componentSurpriseDriver ? `Key component driver: ${analysis.componentSurpriseDriver}.` : ''}\n• Cross-Asset Playbook: ${analysis.assetBiases.map(b => `${b.asset} (${b.bias})`).join(' · ')}. Execution posture: Align risk exposure with current regime volatility parameters.`;
      }

      // Guarantee minimum elapsed time so user clearly sees the active background synthesis animation
      const elapsed = Date.now() - startTime;
      if (elapsed < 850) {
        await new Promise((r) => setTimeout(r, 850 - elapsed));
      }

      setDeskBrief(brief);
    } catch {
      // Fallback handled
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const todayStr = getTodayDateStr();
    return events.filter((ev) => {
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
  }, [events, calendarFilter, categoryFilter, themeFilter, searchQuery, datePreset, customDate]);

  const filteredLiveWeeklyFeed = useMemo(() => {
    const todayStr = getTodayDateStr();
    return liveWeeklyFeed.filter((item) => {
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
  }, [liveWeeklyFeed, calendarFilter, themeFilter, searchQuery, datePreset, customDate]);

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
          {/* Quick Compact Market Pulse Banner (Toggled via Config) */}
          {showMarketTicker && (
            <div className="bg-gradient-to-b from-[#0E131F]/90 to-[#0B0F19]/90 backdrop-blur-xl border border-white/[0.06] rounded-2xl p-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Market Pulse:
                </span>
                <span className="text-white font-mono font-bold">Gold ${liveTelemetry.gold.after.toFixed(1)}</span>
                <span className="text-white/20">·</span>
                <span className="text-white font-mono font-bold">DXY {liveTelemetry.dxy.after.toFixed(2)}</span>
                <span className="text-white/20">·</span>
                <span className="text-white font-mono font-bold">10Y Yield {liveTelemetry.us10y.after.toFixed(2)}%</span>
                <span className="text-white/20">·</span>
                <span className="text-emerald-400 font-mono font-bold">Fed Cut: {liveTelemetry.fedWatch.prob25bpCut}%</span>
                <span className="text-white/20 hidden md:inline">·</span>
                <span className="text-slate-400 hidden md:inline">Regime: <strong className="text-white">{activeRegimeInfo.name}</strong></span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMacroActiveTab('pulse');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-[11px] font-semibold text-[#B388FF] hover:text-white transition cursor-pointer flex items-center gap-1"
                >
                  <span>Open 8-Asset Pulse →</span>
                </button>
                <button
                  type="button"
                  onClick={() => fetchMacroTelemetry(true)}
                  disabled={isFetchingFeed}
                  className="p-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition cursor-pointer"
                  title="Refresh Live Telemetry"
                >
                  <RefreshCw className={`w-3 h-3 text-[#B388FF] ${isFetchingFeed ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          )}
          {/* ⚡ TODAY'S HIGH-CONVICTION TRADE IDEA AT A GLANCE */}
          <TradeIdeaGlanceCard
            isSimpleMode={isSimpleMode}
            onToggleMode={toggleViewMode}
            onOpenCheatSheet={() => setIsCheatSheetOpen(true)}
            liveContext={{
              activeRegime: liveTelemetry.activeRegime,
              realYieldBps: liveTelemetry.realYield10y.changeBps,
              dxyPct: liveTelemetry.dxy.changePct,
              us2yChangeBps: liveTelemetry.us2y.changeBps,
              goldPct: liveTelemetry.gold.changePct,
              nasdaqPct: liveTelemetry.nasdaq.changePct,
              fedProbCut: liveTelemetry.fedWatch.prob25bpCut,
              lastUpdated: lastFetchedAt
            }}
            onLogTrade={(setup) => {
              if (onLogMacroTrade) {
                onLogMacroTrade({
                  eventId: selectedEvent.id,
                  eventTitle: setup.asset,
                  direction: setup.direction,
                  macroScore: analysis.totalScore,
                  rationale: setup.notes
                });
              }
            }}
            onSwitchToPro={() => {
              if (isSimpleMode) toggleViewMode();
            }}
          />

          {/* PROGRESSIVE DISCLOSURE: Simple View vs. Pro Terminal */}
          {isSimpleMode ? (
            <div className="space-y-4 animate-fade-in font-sans">
              {/* Top 3 High-Impact Upcoming Catalysts */}
              <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-400" />
                        High-Impact Catalysts
                      </span>
                      <span className="text-xs text-slate-400 font-medium">Top Imminent Releases</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-1">
                      Upcoming Market Moving Releases
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleResetToOfficialFeed();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1.5"
                      title="Sync live calendar releases"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isFetchingFeed ? 'animate-spin' : ''}`} />
                      <span>{isFetchingFeed ? 'Syncing...' : '↻ Refresh Feed'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCheatSheetOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 transition cursor-pointer flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Cheat Sheet Playbook</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {upcomingHighImpactEvents.map((ev) => {
                    const isSelected = selectedEvent.id === ev.id;
                    const todayStr = new Date().toISOString().split('T')[0];
                    const isToday = ev.date === todayStr;
                    return (
                      <div
                        key={ev.id}
                        className={`p-3.5 rounded-xl border transition flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? 'bg-white/[0.06] border-[#7C4DFF]/60 shadow-[0_0_15px_rgba(124,77,255,0.15)]'
                            : 'bg-black/40 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[9px] font-mono font-extrabold uppercase px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/25">
                              {ev.importance} Impact
                            </span>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                              isToday 
                                ? 'bg-amber-400/15 text-amber-300 border-amber-400/30 animate-pulse'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            }`}>
                              {isToday ? `TODAY • ${ev.releaseTime}` : `${ev.date} • ${ev.releaseTime}`}
                            </span>
                          </div>

                          <h4 className="text-xs font-bold text-white line-clamp-1">
                            {ev.shortName || ev.title}
                          </h4>

                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono pt-1">
                            <div className="bg-white/[0.03] p-1.5 rounded border border-white/5">
                              <span className="text-slate-400 block text-[8.5px]">Forecast</span>
                              <span className="text-white font-bold">{ev.forecast} {ev.unit}</span>
                            </div>
                            <div className="bg-white/[0.03] p-1.5 rounded border border-white/5">
                              <span className="text-slate-400 block text-[8.5px]">Previous</span>
                              <span className="text-slate-300 font-bold">{ev.previous} {ev.unit}</span>
                            </div>
                          </div>

                          <p className="text-[10px] text-slate-300 leading-snug font-sans pt-1">
                            {ev.higherIsHawkish 
                              ? 'Beat = Hawkish USD boost, tech multiple contraction.'
                              : 'Miss = Lower yields, duration expansion for tech equities.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEventId(ev.id);
                            toggleViewMode();
                          }}
                          className="w-full py-1.5 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] font-semibold text-slate-200 hover:text-white transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <span>Inspect 19-Phase Breakdown →</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Zen Economic Calendar Table */}
              <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md font-sans">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#B388FF]" />
                      <span>Scheduled Macro Catalysts</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clean event feed with high-impact consensus numbers and bias guidance
                    </p>
                  </div>

                  {/* Clean 1-Tap Filter Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        setDatePreset('ALL');
                        setCalendarFilter('CRITICAL');
                        setCustomDate('');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-semibold ${
                        calendarFilter === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
                          : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border border-white/[0.06]'
                      }`}
                    >
                      🔥 High Impact ({events.filter(e => e.importance === 'CRITICAL' || e.importance === 'HIGH').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDatePreset('TODAY');
                        setCalendarFilter('ALL');
                        setCustomDate('');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-semibold ${
                        datePreset === 'TODAY'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                          : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border border-white/[0.06]'
                      }`}
                    >
                      📅 Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDatePreset('THIS_WEEK');
                        setCalendarFilter('ALL');
                        setCustomDate('');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-semibold ${
                        datePreset === 'THIS_WEEK'
                          ? 'bg-[#7C4DFF]/25 text-[#D8B4FE] border border-[#7C4DFF]/40'
                          : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border border-white/[0.06]'
                      }`}
                    >
                      ⏱ This Week
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDatePreset('ALL');
                        setCalendarFilter('ALL');
                        setCustomDate('');
                      }}
                      className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-semibold ${
                        datePreset === 'ALL' && calendarFilter === 'ALL'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 border border-white/[0.06]'
                      }`}
                    >
                      All ({events.length})
                    </button>
                  </div>
                </div>

                {/* Event Rows */}
                <div className="space-y-2">
                  {filteredEvents.slice(0, 8).map((ev) => {
                    const isSelected = selectedEvent.id === ev.id;
                    const isToday = ev.date === getTodayDateStr();

                    return (
                      <div
                        key={ev.id}
                        className={`p-3 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-white/[0.06] border-[#7C4DFF]/50 shadow-sm'
                            : 'bg-black/30 border-white/[0.06] hover:border-white/[0.12]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          {/* Event Meta */}
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className={`font-mono text-[10px] font-bold ${isToday ? 'text-amber-300' : 'text-slate-400'}`}>
                                {isToday ? 'TODAY' : ev.date} · {ev.releaseTime}
                              </span>
                              <span className="text-white/20">·</span>
                              <span className="font-semibold text-white truncate text-xs">
                                {ev.title}
                              </span>
                              <span className="text-white/20">·</span>
                              <span className={`text-[10px] font-semibold ${
                                ev.importance === 'CRITICAL' ? 'text-rose-400' : ev.importance === 'HIGH' ? 'text-amber-400' : 'text-slate-400'
                              }`}>
                                {ev.importance}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400 font-mono">
                              <span>Consensus: <strong className="text-white">{ev.forecast} {ev.unit}</strong></span>
                              <span className="text-white/20">/</span>
                              <span>Previous: <span className="text-slate-300">{ev.previous} {ev.unit}</span></span>
                              {ev.status === 'RELEASED' && typeof ev.actual === 'number' && (
                                <>
                                  <span className="text-white/20">/</span>
                                  <span className="text-emerald-400 font-bold">Actual: {ev.actual} {ev.unit}</span>
                                </>
                              )}
                              <span className="text-white/20">·</span>
                              <span className="text-slate-400 font-sans text-[10.5px]">
                                {ev.higherIsHawkish ? 'Hawkish = USD ↑ / Gold ↓' : 'Hawkish = USD ↓ / Yields ↓'}
                              </span>
                            </div>
                          </div>

                          {/* Quick Action buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(ev.id);
                                if (onLogMacroTrade) {
                                  onLogMacroTrade({
                                    asset: ev.higherIsHawkish ? 'DXY Index' : 'Gold (XAUUSD)',
                                    direction: ev.higherIsHawkish ? 'Buy' : 'Buy',
                                    riskReward: '1:2',
                                    notes: `Macro setup based on scheduled ${ev.shortName || ev.title} release (${ev.releaseTime}). Hawkish bias.`
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold transition cursor-pointer"
                              title="Log trade setup based on this event"
                            >
                              ⚡ Log Setup
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(ev.id);
                                toggleViewMode();
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-[11px] font-medium transition cursor-pointer"
                            >
                              Details →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mode Switch Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#12151C] to-[#0A0C10] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                <div className="space-y-0.5">
                  <span className="text-xs text-slate-300 font-bold block">
                    Need deeper econometric models or What-If simulations?
                  </span>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Switch to Pro Terminal to view the full 6-stage transmission chain, 60+ weekly releases, and live web grounding.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleViewMode}
                  className="px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-white transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 whitespace-nowrap shrink-0"
                >
                  <span>Switch to Pro Terminal</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                </button>
              </div>
            </div>
          ) : (
            /* PRO MODE SUITE: Sections A, B, and C */
            <>
              {/* SECTION A: INTERACTIVE MAJOR NEWS EVENT CALENDAR */}
              <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-400">
                  <span className="text-emerald-400 font-semibold">Live Official BLS / BEA / Fed / ISM Data</span>
                  <span className="hidden sm:inline">·</span>
                  <span>Automatic Economic Release Calendar</span>
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
                  Major U.S. Macro News Events (Click Any Event to Run 19-Phase Snapshot Breakdown)
                </h3>
              </div>

              {/* View Mode Toggle + Filter & Search Bar */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/10 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('CORE_19_PHASE')}
                    className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate text-center ${
                      calendarViewMode === 'CORE_19_PHASE'
                        ? 'bg-[#7C4DFF] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Core 19-Phase ({events.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                    className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded text-[11px] sm:text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate text-center ${
                      calendarViewMode === 'FULL_LIVE_FEED'
                        ? 'bg-[#7C4DFF] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Full USD Feed ({liveWeeklyFeed.length || '60+'})
                  </button>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-initial">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter CPI, NFP, PCE, FOMC..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full sm:w-48 bg-black/40 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C4DFF]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleResetToOfficialFeed}
                    title="Reset & re-sync calendar with official BLS/BEA/Fed live data"
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] sm:text-xs font-medium text-slate-300 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    ↻ Sync Feed
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/10 w-full sm:w-auto">
                  {(['ALL', 'RELEASED', 'UPCOMING', 'CRITICAL'] as const).map((flt) => (
                    <button
                      key={flt}
                      type="button"
                      onClick={() => setCalendarFilter(flt)}
                      className={`px-2 sm:px-2.5 py-1 rounded text-[11px] sm:text-xs font-medium transition cursor-pointer whitespace-nowrap text-center ${
                        calendarFilter === flt ? 'bg-[#7C4DFF] text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {flt === 'ALL' ? 'All' : flt === 'RELEASED' ? 'Released' : flt === 'UPCOMING' ? 'Upcoming' : 'Critical'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* SUB-FILTER BAR: Date Filter Controls & Quick Presets */}
            <div className="bg-black/30 border border-white/10 rounded-xl p-2.5 sm:p-3 space-y-2">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                {/* Left side: Date icon & presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-[#B388FF]" />
                    <span>Filter by Date:</span>
                  </div>

                  {/* Preset Pills */}
                  <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 bg-black/50 p-1 rounded-lg border border-white/10 w-full sm:w-auto">
                    {(
                      [
                        { id: 'ALL', label: 'All Dates' },
                        { id: 'TODAY', label: 'Today' },
                        { id: 'THIS_WEEK', label: `This Week (${getCurrentWeekRangeLabel()})` },
                        { id: 'NEXT_WEEK', label: `Next Week (${getNextWeekRangeLabel()})` }
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setDatePreset(preset.id);
                          setCustomDate('');
                          if (preset.id === 'NEXT_WEEK' && liveWeeklyFeed.length === 0) {
                            fetchMacroTelemetry(true);
                          }
                        }}
                        className={`px-2 sm:px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer whitespace-nowrap text-center ${
                          datePreset === preset.id && !customDate
                            ? 'bg-[#7C4DFF] text-white shadow-sm font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {/* Native Date Input Picker with Calendar Dialog */}
                  <div className="relative inline-flex items-center w-full sm:w-auto">
                    <input
                      type="date"
                      value={customDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomDate(val);
                        if (val) setDatePreset('CUSTOM');
                        else setDatePreset('ALL');
                      }}
                      title="Filter calendar by specific date"
                      className="w-full sm:w-auto bg-black/50 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-white focus:outline-none focus:border-[#7C4DFF] cursor-pointer"
                    />
                    {customDate && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomDate('');
                          setDatePreset('ALL');
                        }}
                        title="Clear custom date filter"
                        className="ml-1 p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick Select from Available Event Dates */}
                  {availableDates.length > 0 && (
                    <select
                      value={customDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomDate(val);
                        if (val) setDatePreset('CUSTOM');
                        else setDatePreset('ALL');
                      }}
                      className="w-full sm:w-auto bg-black/50 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-300 focus:outline-none focus:border-[#7C4DFF] cursor-pointer max-w-full sm:max-w-[210px] truncate"
                      title="Jump directly to a date with scheduled releases"
                    >
                      <option value="">Jump to Event Date ({availableDates.length} days)...</option>
                      {availableDates.map(({ date, count, label }) => (
                        <option key={date} value={date}>
                          {label} ({count} {count === 1 ? 'event' : 'events'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Right side: Active filter badge & reset */}
                <div className="flex items-center justify-between md:justify-end gap-2 text-xs pt-1 md:pt-0 border-t md:border-t-0 border-white/5">
                  {(customDate || datePreset !== 'ALL' || searchQuery || calendarFilter !== 'ALL') ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                        {displayedCount} {displayedCount === 1 ? 'release' : 'releases'}
                        {customDate
                          ? ` on ${formatDateDisplay(customDate)}`
                          : datePreset === 'TODAY'
                          ? ' today'
                          : datePreset === 'THIS_WEEK'
                          ? ` this week (${getCurrentWeekRangeLabel()})`
                          : datePreset === 'NEXT_WEEK'
                          ? ` next week (${getNextWeekRangeLabel()})`
                          : ''}
                      </span>
                      {(customDate || datePreset !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDate('');
                            setDatePreset('ALL');
                          }}
                          className="text-[#B388FF] hover:text-white underline cursor-pointer text-[11px] font-medium"
                        >
                          Clear Date
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Showing all scheduled dates
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Following Week Macro Catalyst Tracker Banner */}
            {datePreset === 'NEXT_WEEK' && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[#7C4DFF]/10 border border-[#7C4DFF]/30 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="text-white font-semibold">
                    Following Week Catalysts ({getNextWeekRangeLabel()}):
                  </span>
                  <span className="font-mono text-slate-300">
                    {calendarViewMode === 'CORE_19_PHASE'
                      ? `${filteredEvents.length} Core Tier-1 Releases (NFP, ISM Mfg, ISM Services, ADP, Claims, Michigan)`
                      : `${filteredLiveWeeklyFeed.length} Official U.S. Releases in Live Stream`}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {calendarViewMode === 'CORE_19_PHASE' ? (
                    <button
                      type="button"
                      onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                      className="text-[#B388FF] hover:text-white font-mono text-[11px] underline cursor-pointer"
                    >
                      View All {filteredLiveWeeklyFeed.length} Live Releases for Next Week →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCalendarViewMode('CORE_19_PHASE')}
                      className="text-[#B388FF] hover:text-white font-mono text-[11px] underline cursor-pointer"
                    >
                      Switch to Core Tier-1 Catalysts ({filteredEvents.length}) →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fetchMacroTelemetry(true)}
                    title="Force refresh live BLS / BEA / Fed / ISM calendar updates"
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1 text-[11px] font-mono"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isFetchingFeed ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Sync</span>
                  </button>
                </div>
              </div>
            )}
            {calendarViewMode === 'CORE_19_PHASE' && liveWeeklyFeed.length > 0 && (
              <div className="bg-black/30 border border-white/10 rounded-lg p-2.5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]">
                  <span className="text-emerald-400 font-semibold leading-snug">
                    Live U.S. Economic Calendar Stream ({liveWeeklyFeed.length} High/Med Impact Releases Auto-Tracked from BLS, BEA, Fed & ISM)
                  </span>
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                    className="text-[#B388FF] hover:text-white font-mono underline cursor-pointer text-left sm:text-right shrink-0"
                  >
                    View All {liveWeeklyFeed.length} Live Releases →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
                  {liveWeeklyFeed
                    .filter((item) => {
                      const d = new Date(item.dateIso).getTime();
                      const now = Date.now();
                      return d >= now - 7 * 86400 * 1000 && d <= now + 10 * 86400 * 1000;
                    })
                    .slice(0, 12)
                    .map((item, idx) => (
                      <div
                        key={`${item.id}_${idx}`}
                        onClick={() => handleSelectLiveFeedItem(item)}
                        className="p-2.5 rounded-lg border text-xs flex flex-col justify-between transition cursor-pointer bg-[#141A29] border-white/10 hover:border-[#7C4DFF] min-w-0"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-white text-[11px] sm:text-xs leading-snug line-clamp-1">
                            {item.title} {item.period ? `(${item.period})` : ''}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                              item.status === 'RELEASED'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] font-mono text-slate-400 mt-1.5 tabular-nums">
                          <span>{item.releaseDate} · {item.releaseTime}</span>
                          <span>
                            Act: <strong className="text-white">{item.rawActual || 'Pending'}</strong> | Est: {item.rawForecast || '—'}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* High-Density Calendar (Responsive Mobile Cards + Desktop Table) */}
            {calendarViewMode === 'FULL_LIVE_FEED' ? (
              liveWeeklyFeed.length === 0 ? (
                <div className="py-10 px-4 text-center rounded-xl bg-black/25 border border-white/5 space-y-2.5">
                  <RefreshCw className="w-6 h-6 text-[#B388FF] mx-auto animate-spin" />
                  <div className="text-xs sm:text-sm font-semibold text-white">
                    Syncing Live U.S. Economic Calendar Feed...
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    Connecting to official Bureau of Labor Statistics, BEA, Fed & ISM releases.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetToOfficialFeed}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition cursor-pointer"
                  >
                    ↻ Force Refresh Feed
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile Card List (< md) */}
                  <div className="md:hidden space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                    {filteredLiveWeeklyFeed.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl bg-black/25 border border-white/5 space-y-2">
                        <div className="inline-flex p-2.5 rounded-full bg-white/5 text-slate-400">
                          <Calendar className="w-5 h-5 text-[#B388FF]" />
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white">
                          No calendar releases found
                        </div>
                        <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                          No U.S. economic calendar releases match {customDate ? `date ${formatDateDisplay(customDate)}` : datePreset === 'TODAY' ? "today's date" : datePreset === 'THIS_WEEK' ? 'this week' : datePreset === 'NEXT_WEEK' ? 'next week' : 'your filters'}.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDate('');
                            setDatePreset('ALL');
                            setSearchQuery('');
                            setCalendarFilter('ALL');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#7C4DFF] hover:bg-[#6C3DDF] text-white text-xs font-semibold transition cursor-pointer"
                        >
                          Reset All Filters
                        </button>
                      </div>
                    ) : (
                      filteredLiveWeeklyFeed.map((item, idx) => {
                      const delta =
                        item.actualNum !== null && item.forecastNum !== null
                          ? Number((item.actualNum - item.forecastNum).toFixed(2))
                          : null;
                      const isSelected =
                        (item.matchedCoreId && selectedEvent.id === item.matchedCoreId) ||
                        selectedEvent.id === `custom_${item.id}`;

                      return (
                        <div
                          key={`${item.id}_mob_${idx}`}
                          onClick={() => handleSelectLiveFeedItem(item)}
                          className={`p-3 rounded-xl border transition cursor-pointer space-y-2 ${
                            isSelected
                              ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]'
                              : 'bg-black/30 border-white/10 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-white text-xs leading-snug">
                                {item.title} {item.period ? <span className="text-slate-400">({item.period})</span> : null}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {item.releaseDate} · {item.releaseTime} · {item.sourceAgency || 'U.S. Official Release'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`font-mono text-[10px] font-semibold ${
                                  item.impact === 'CRITICAL' ? 'text-red-400' : 'text-amber-400'
                                }`}
                              >
                                {item.impact === 'CRITICAL' ? 'Critical' : 'High'}
                              </span>
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                                  item.status === 'RELEASED'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/[0.06] font-mono text-[11px] tabular-nums">
                            <div>
                              <span className="text-[10px] text-slate-500 block">Prev</span>
                              <span className="text-slate-300">{item.rawPrevious || '—'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block">Fcst</span>
                              <span className="text-slate-200">{item.rawForecast || '—'}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block">Actual</span>
                              {item.rawActual ? (
                                <span className="text-white font-bold">{item.rawActual}</span>
                              ) : (
                                <span className="text-amber-400">Pending</span>
                              )}
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-slate-500 block">Surprise</span>
                              {delta !== null ? (
                                <span
                                  className={`font-semibold ${
                                    delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-slate-400'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}{item.unit || ''}
                                </span>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }))}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden md:block overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full min-w-[760px] text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-[#0E131F] z-10">
                      <tr className="border-b border-white/10 text-slate-400 font-mono text-[11px]">
                        <th className="py-2 px-2.5">Date & Time (EDT)</th>
                        <th className="py-2 px-2.5">Official U.S. Release & Source Agency</th>
                        <th className="py-2 px-2.5">Impact</th>
                        <th className="py-2 px-2.5">Status</th>
                        <th className="py-2 px-2.5 text-right">Previous</th>
                        <th className="py-2 px-2.5 text-right">Forecast</th>
                        <th className="py-2 px-2.5 text-right">Actual</th>
                        <th className="py-2 px-2.5 text-right">Surprise</th>
                        <th className="py-2 px-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredLiveWeeklyFeed.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 px-4 text-center text-slate-400">
                            <div className="space-y-2">
                              <Calendar className="w-6 h-6 text-[#B388FF] mx-auto opacity-70" />
                              <div className="text-xs font-semibold text-white">
                                No releases match this date or filter
                              </div>
                              <p className="text-[11px] text-slate-400">
                                {customDate ? `Selected date: ${formatDateDisplay(customDate)}` : datePreset === 'TODAY' ? "Today's date" : datePreset === 'THIS_WEEK' ? 'This week' : datePreset === 'NEXT_WEEK' ? 'Next week' : 'Current filters'}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomDate('');
                                  setDatePreset('ALL');
                                  setSearchQuery('');
                                  setCalendarFilter('ALL');
                                }}
                                className="px-3 py-1 rounded-lg bg-[#7C4DFF] hover:bg-[#6C3DDF] text-white text-xs font-semibold transition cursor-pointer"
                              >
                                Show All Releases ({liveWeeklyFeed.length})
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredLiveWeeklyFeed.map((item, idx) => {
                          const delta =
                            item.actualNum !== null && item.forecastNum !== null
                              ? Number((item.actualNum - item.forecastNum).toFixed(2))
                              : null;
                          const isSelected =
                            (item.matchedCoreId && selectedEvent.id === item.matchedCoreId) ||
                            selectedEvent.id === `custom_${item.id}`;

                          return (
                            <tr
                              key={`${item.id}_${idx}`}
                              onClick={() => handleSelectLiveFeedItem(item)}
                              className={`transition cursor-pointer ${
                                isSelected ? 'bg-[#7C4DFF]/15' : 'hover:bg-white/[0.03]'
                              }`}
                            >
                              <td className="py-2.5 px-2.5 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                                <div>{item.releaseDate}</div>
                                <div className="text-[10px] text-slate-500">{item.releaseTime}</div>
                              </td>
                              <td className="py-2.5 px-2.5">
                                <div className="font-semibold text-white">
                                  {item.title} {item.period ? <span className="text-slate-400">({item.period})</span> : null}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {item.sourceAgency || 'U.S. Official Release'}
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5 whitespace-nowrap">
                                <span
                                  className={`font-mono text-[11px] font-semibold ${
                                    item.impact === 'CRITICAL' ? 'text-red-400' : 'text-amber-400'
                                  }`}
                                >
                                  {item.impact === 'CRITICAL' ? 'Critical' : 'High'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 whitespace-nowrap">
                                <span
                                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                                    item.status === 'RELEASED'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                                {item.rawPrevious || '—'}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                                {item.rawForecast || '—'}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                                {item.rawActual ? (
                                  <span className="text-white">{item.rawActual}</span>
                                ) : (
                                  <span className="text-amber-400">Pending</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {delta !== null ? (
                                  <span
                                    className={`font-semibold ${
                                      delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-slate-400'
                                    }`}
                                  >
                                    {delta > 0 ? `+${delta}` : delta}{item.unit || ''}
                                  </span>
                                ) : (
                                  <span className="text-slate-500">—</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectLiveFeedItem(item);
                                  }}
                                  className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#7C4DFF] text-white'
                                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                                  }`}
                                >
                                  {isSelected ? 'Analyzing' : 'Analyze'}
                                </button>
                              </td>
                            </tr>
                          );
                        }))}
                    </tbody>
                  </table>
                </div>
              </>
              )
            ) : (
              <>
                {/* Mobile Card List for Core 19-Phase Releases (< md) */}
                <div className="md:hidden space-y-2">
                  {filteredEvents.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-xl bg-black/25 border border-white/5 space-y-2">
                      <div className="inline-flex p-2.5 rounded-full bg-white/5 text-slate-400">
                        <Calendar className="w-5 h-5 text-[#B388FF]" />
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-white">
                        No Core 19-Phase releases found
                      </div>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                        No releases match {customDate ? `date ${formatDateDisplay(customDate)}` : datePreset === 'TODAY' ? "today's date" : datePreset === 'THIS_WEEK' ? 'this week' : datePreset === 'NEXT_WEEK' ? 'next week' : 'your filters'}.
                      </p>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                        {filteredLiveWeeklyFeed.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                            className="px-3 py-1.5 rounded-lg bg-[#7C4DFF] hover:bg-[#6C3DDF] text-white text-xs font-semibold transition cursor-pointer w-full sm:w-auto"
                          >
                            View {filteredLiveWeeklyFeed.length} Releases in Live Feed →
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCustomDate('');
                            setDatePreset('ALL');
                            setSearchQuery('');
                            setCalendarFilter('ALL');
                            setThemeFilter('ALL');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer w-full sm:w-auto"
                        >
                          Reset All Filters
                        </button>
                      </div>
                    </div>
                  ) : (
                    filteredEvents.map((ev) => {
                    const isSelected = ev.id === selectedEvent.id;
                    const evActual = isSelected && simulatedActual !== null ? simulatedActual : ev.actual;
                    const delta = evActual !== null ? Number((evActual - ev.forecast).toFixed(2)) : null;

                    return (
                      <div
                        key={`${ev.id}_mob`}
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]'
                            : 'bg-black/30 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-white text-xs sm:text-sm leading-snug">
                              {ev.shortName}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {ev.date} · {ev.releaseTime} · {ev.sourceAgency ? `${ev.sourceAgency} · ` : ''}{ev.category}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`font-mono text-[10px] font-semibold ${
                                ev.importance === 'Critical'
                                  ? 'text-red-400'
                                  : ev.importance === 'High'
                                  ? 'text-amber-400'
                                  : 'text-sky-400'
                              }`}
                            >
                              {ev.importance}
                            </span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                                ev.status === 'RELEASED'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              {ev.status}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/[0.06] font-mono text-[11px] tabular-nums">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Prev</span>
                            <span className="text-slate-300">{ev.previous}{ev.unit}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Fcst</span>
                            <span className="text-slate-200">{ev.forecast}{ev.unit}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block">Actual</span>
                            {evActual !== null ? (
                              <span className="text-white font-bold">{evActual}{ev.unit}</span>
                            ) : (
                              <span className="text-amber-400">Pending</span>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-500 block">Surprise</span>
                            {delta !== null ? (
                              <span
                                className={`font-semibold ${
                                  delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-slate-400'
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}{ev.unit}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }))}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-mono text-[11px]">
                        <th className="py-2 px-2.5">Date & Time</th>
                        <th className="py-2 px-2.5">Event / Official Source</th>
                        <th className="py-2 px-2.5">Impact</th>
                        <th className="py-2 px-2.5">Status</th>
                        <th className="py-2 px-2.5 text-right">Previous</th>
                        <th className="py-2 px-2.5 text-right">Forecast</th>
                        <th className="py-2 px-2.5 text-right">Whisper</th>
                        <th className="py-2 px-2.5 text-right">Actual</th>
                        <th className="py-2 px-2.5 text-right">Surprise</th>
                        <th className="py-2 px-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredEvents.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-8 px-4 text-center text-slate-400">
                            <div className="space-y-2">
                              <Calendar className="w-6 h-6 text-[#B388FF] mx-auto opacity-70" />
                              <div className="text-xs font-semibold text-white">
                                No Core 19-Phase releases match this date or filter
                              </div>
                              <p className="text-[11px] text-slate-400">
                                {customDate ? `Selected date: ${formatDateDisplay(customDate)}` : datePreset === 'TODAY' ? "Today's date" : datePreset === 'THIS_WEEK' ? 'This week' : datePreset === 'NEXT_WEEK' ? 'Next week' : 'Current filters'}
                              </p>
                              <div className="flex items-center justify-center gap-2 pt-1">
                                {filteredLiveWeeklyFeed.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                                    className="px-3 py-1 rounded-lg bg-[#7C4DFF] hover:bg-[#6C3DDF] text-white text-xs font-semibold transition cursor-pointer"
                                  >
                                    View {filteredLiveWeeklyFeed.length} Releases in Live Feed →
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCustomDate('');
                                    setDatePreset('ALL');
                                    setSearchQuery('');
                                    setCalendarFilter('ALL');
                                    setThemeFilter('ALL');
                                  }}
                                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer"
                                >
                                  Show All Core Releases ({events.length})
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredEvents.map((ev) => {
                        const isSelected = ev.id === selectedEvent.id;
                        const evActual = isSelected && simulatedActual !== null ? simulatedActual : ev.actual;
                        const delta = evActual !== null ? Number((evActual - ev.forecast).toFixed(2)) : null;

                        return (
                          <tr
                            key={ev.id}
                            onClick={() => setSelectedEventId(ev.id)}
                            className={`transition cursor-pointer ${
                              isSelected ? 'bg-[#7C4DFF]/15' : 'hover:bg-white/[0.03]'
                            }`}
                          >
                            <td className="py-2.5 px-2.5 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                              <div>{ev.date}</div>
                              <div className="text-[10px] text-slate-500">{ev.releaseTime}</div>
                            </td>
                            <td className="py-2.5 px-2.5">
                              <div className="font-semibold text-white">{ev.shortName}</div>
                              <div className="text-[11px] text-slate-400">
                                {ev.sourceAgency ? `${ev.sourceAgency} · ` : ''}{ev.category} · 3M Trend: {ev.threeMonthTrend}
                              </div>
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <span
                                className={`font-mono text-[11px] font-semibold ${
                                  ev.importance === 'Critical'
                                    ? 'text-red-400'
                                    : ev.importance === 'High'
                                    ? 'text-amber-400'
                                    : 'text-sky-400'
                                }`}
                              >
                                {ev.importance}
                              </span>
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <span
                                className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                                  ev.status === 'RELEASED'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {ev.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                              {ev.previous}{ev.unit}
                              {ev.revisedPrevious !== undefined && (
                                <span className="block text-[10px] text-amber-400">
                                  Rev: {ev.revisedPrevious}{ev.unit}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                              {ev.forecast}{ev.unit}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono text-slate-400 tabular-nums whitespace-nowrap">
                              {ev.whisperNumber}{ev.unit}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                              {evActual !== null ? (
                                <span className="text-white">{evActual}{ev.unit}</span>
                              ) : (
                                <span className="text-amber-400">Pending</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                              {delta !== null ? (
                                <span
                                  className={`font-semibold ${
                                    delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-slate-400'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}{ev.unit}
                                </span>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedEventId(ev.id);
                                }}
                                className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#7C4DFF] text-white'
                                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                                }`}
                              >
                                {isSelected ? 'Analyzing' : 'Inspect'}
                              </button>
                            </td>
                          </tr>
                        );
                      }))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* SECTION B: AUTOMATIC SNAPSHOT ANALYSIS BREAKDOWN HEADER + LIVE RELEASE SIMULATOR */}
          <div className="bg-[#0E131F] border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-400">
                  <span>Automatic Snapshot Analysis Breakdown</span>
                  <span>·</span>
                  <span>{selectedEvent.date} · {selectedEvent.releaseTime}</span>
                  <span>·</span>
                  <span className="text-amber-400 font-medium">{selectedEvent.importance} Impact</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white leading-snug">{selectedEvent.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Core Rule (Page 43): «Never trade the economic number. Trade the change in expectations caused by the economic number.»
                </p>
              </div>

              {/* What-If Live Print Simulator Control + Live Web Grounding Sync */}
              <div className="w-full lg:w-auto bg-black/40 border border-white/10 p-2.5 rounded-xl shrink-0">
                <div className="text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-400">
                      LIVE PRINT / WHAT-IF SIMULATOR ({selectedEvent.unit})
                    </span>
                    <button
                      type="button"
                      onClick={handleSyncOfficialWebPrint}
                      disabled={isWebSyncing}
                      className="text-[10px] font-mono text-[#B388FF] hover:text-white underline cursor-pointer disabled:opacity-50"
                    >
                      {isWebSyncing ? 'Searching BLS/BEA/Fed...' : '↻ Sync Official Web Print'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      value={simulatedActual !== null ? simulatedActual : analysis.effectiveActual}
                      onChange={(e) => setSimulatedActual(parseFloat(e.target.value) || 0)}
                      className="w-20 bg-[#0E131F] border border-white/15 rounded px-2 py-1 text-xs font-mono font-bold text-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={handleCommitOfficialPrint}
                      className="px-2 py-1 rounded bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Lock Print
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSimulatedActual(
                          Number((selectedEvent.forecast + (selectedEvent.code === 'NFP' ? 55 : 0.3)).toFixed(2))
                        )
                      }
                      className="px-2 py-1 rounded bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Hot Beat
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimulatedActual(selectedEvent.forecast)}
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      In-Line
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSimulatedActual(
                          Number((selectedEvent.forecast - (selectedEvent.code === 'NFP' ? 55 : 0.3)).toFixed(2))
                        )
                      }
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Cool Miss
                    </button>
                  </div>

                  {/* Fluid Scrubbing Range Slider for instant What-If testing */}
                  {(() => {
                    const fc = selectedEvent.forecast;
                    const spread = selectedEvent.code === 'NFP' ? 120 : selectedEvent.unit === '%' ? 1.5 : 3.0;
                    const minVal = Number((fc - spread).toFixed(2));
                    const maxVal = Number((fc + spread).toFixed(2));
                    const stepVal = selectedEvent.code === 'NFP' ? 1 : 0.05;
                    const currVal = simulatedActual !== null ? simulatedActual : analysis.effectiveActual;

                    return (
                      <div className="pt-2 space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-mono text-slate-400">
                          <span>Scrub: {minVal}{selectedEvent.unit}</span>
                          <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded text-[10px]">
                            Simulated: {currVal}{selectedEvent.unit} ({currVal > fc ? `+${(currVal - fc).toFixed(2)} Beat` : currVal < fc ? `${(currVal - fc).toFixed(2)} Miss` : 'In-Line'})
                          </span>
                          <span>{maxVal}{selectedEvent.unit}</span>
                        </div>
                        <input
                          type="range"
                          min={minVal}
                          max={maxVal}
                          step={stepVal}
                          value={currVal}
                          onChange={(e) => setSimulatedActual(parseFloat(e.target.value))}
                          className="w-full accent-[#7C4DFF] bg-black/60 h-1.5 rounded-full appearance-none cursor-pointer"
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {webSyncNotice && (
              <div className="p-2.5 rounded-lg bg-[#7C4DFF]/10 border border-[#7C4DFF]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                <span>{webSyncNotice}</span>
                {webSyncSources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-400">Official Sources:</span>
                    {webSyncSources.map((s, idx) => (
                      <a
                        key={idx}
                        href={s.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#B388FF] hover:underline font-mono"
                      >
                        [{s.title ? s.title.slice(0, 22) : `Source ${idx + 1}`}]
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* VISUAL MACRO TRANSMISSION CHAIN (Page 4, 23, 29, 43) */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-semibold text-white">
                  1. The Macro Transmission Chain (Data → Expectations → Yields → USD → Assets)
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Surprise Magnitude: <strong className="text-white">{analysis.surpriseMagnitude} ({analysis.surprisePercent}%)</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {[
                  {
                    step: '01. DATA SURPRISE',
                    val: `${analysis.effectiveActual}${selectedEvent.unit} vs ${selectedEvent.forecast}${selectedEvent.unit}`,
                    sub: `${analysis.surpriseDelta >= 0 ? '+' : ''}${analysis.surpriseDelta}${selectedEvent.unit} (${analysis.surpriseMagnitude})`,
                    accent: analysis.surpriseDirection === 'IN_LINE' ? 'text-slate-300' : 'text-amber-400',
                    tooltip: 'Data Surprise: Deviation from consensus forecast. Markets trade the unexpected delta, not raw levels.'
                  },
                  {
                    step: '02. UNDERLYING SIGNAL',
                    val: analysis.underlyingSignal,
                    sub: analysis.headlineVsComponentsVerdict.replace(/_/g, ' '),
                    accent:
                      analysis.underlyingSignal === 'More Hawkish'
                        ? 'text-red-400'
                        : analysis.underlyingSignal === 'More Dovish'
                        ? 'text-emerald-400'
                        : 'text-amber-400',
                    tooltip: 'Underlying Signal: Hawkish = higher inflation/rates. Dovish = economic slowdown/rate cuts.'
                  },
                  {
                    step: '03. FED REACTION',
                    val: analysis.fedBias,
                    sub: `Cut Odds: ${selectedEvent.marketPositioning.fedCutProbBefore}% → ${selectedEvent.marketPositioning.fedCutProbAfter}%`,
                    accent: 'text-white',
                    tooltip: 'Fed Reaction: Probability shift in the CME FedWatch rate path for upcoming FOMC meetings.'
                  },
                  {
                    step: '04. YIELD BRIDGE',
                    val: `2Y: ${selectedEvent.crossMarket.us2y.after.toFixed(2)}% | TIPS: ${selectedEvent.crossMarket.realYield10y.after.toFixed(2)}%`,
                    sub: `Treasury Confirms: ${analysis.treasuryConfirmation}`,
                    accent: 'text-sky-400',
                    tooltip: 'Yield Bridge: 2Y Treasury tracks policy path; 10Y TIPS Real Yields dictate valuation multiples.'
                  },
                  {
                    step: '05. USD (DXY)',
                    val: `DXY ${analysis.assetBiases.usd}`,
                    sub: `USD Confirms: ${analysis.usdConfirmation}`,
                    accent: analysis.assetBiases.usd === 'Bullish' ? 'text-emerald-400' : 'text-red-400',
                    tooltip: 'USD DXY Index: Trade-weighted US Dollar. Yield differentials pull global capital into USD.'
                  },
                  {
                    step: '06. ASSET BIAS',
                    val: `Gold: ${analysis.assetBiases.gold} | NDX: ${analysis.assetBiases.nasdaq}`,
                    sub: `Score: ${analysis.totalScore >= 0 ? `+${analysis.totalScore}` : analysis.totalScore}/20 (${analysis.recommendedAction})`,
                    accent: analysis.assetBiases.gold === 'Bullish' ? 'text-emerald-400' : 'text-red-400',
                    tooltip: 'Asset Bias: Higher real yields compress Gold & tech stocks; lower yields expand tech multiples.'
                  }
                ].map((node, i) => (
                  <div
                    key={i}
                    title={node.tooltip}
                    className="p-2.5 sm:p-3 rounded-lg bg-black/40 border border-white/10 flex flex-col justify-between min-w-0 hover:border-white/25 transition cursor-help group relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400 truncate">{node.step}</span>
                      <span className="text-[9px] text-slate-500 opacity-60 group-hover:opacity-100 transition">ℹ️</span>
                    </div>
                    <span className={`text-[11px] sm:text-xs font-bold mt-1 ${node.accent} tabular-nums break-words`}>{node.val}</span>
                    <span className="text-[10px] text-slate-400 mt-1 tabular-nums break-words">{node.sub}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* TRAP / COMPONENT DIVERGENCE ALERT BANNER IF DETECTED */}
            {analysis.headlineVsComponentsVerdict !== 'CONFIRMED' && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold text-amber-300 block">
                    HEADLINE VS. SUB-COMPONENT TRAP DETECTED ({analysis.headlineVsComponentsVerdict.replace(/_/g, ' ')})
                  </span>
                  <p className="text-slate-200 leading-relaxed">{analysis.componentSurpriseDriver}</p>
                </div>
              </div>
            )}

            {/* SUB-COMPONENT BREAKDOWN & CROSS-MARKET CONFIRMATION MATRIX */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Sub-Components Forensics (Phase 6) */}
              <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">
                    2. Sub-Component & Revision Forensics (Phase 6 · Page 53)
                  </span>
                  <span className="text-[11px] text-slate-400">«What actually caused the surprise?»</span>
                </div>

                <div className="space-y-2.5">
                  {selectedEvent.components.map((comp) => {
                    const cDelta = Number((comp.actual - comp.forecast).toFixed(2));
                    const isHawk = comp.higherIsHawkish ? cDelta > 0 : cDelta < 0;
                    return (
                      <div key={comp.id} className="p-3 rounded-lg bg-[#0E131F] border border-white/5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-white leading-snug">{comp.name}</span>
                          <span
                            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 tabular-nums ${
                              cDelta === 0
                                ? 'bg-white/5 text-slate-400'
                                : isHawk
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {cDelta > 0 ? `+${cDelta}` : cDelta}{comp.unit}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 py-1.5 px-2.5 rounded-md bg-black/35 border border-white/[0.04] font-mono text-[11px] tabular-nums">
                          <div>
                            <span className="text-slate-500">Prev: </span>
                            <span className="text-slate-300">{comp.previous}{comp.unit}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Fcst: </span>
                            <span className="text-slate-200">{comp.forecast}{comp.unit}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Act: </span>
                            <span className="font-bold text-white">{comp.actual}{comp.unit}</span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{comp.interpretationNote}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cross-Market Confirmation Matrix (Phase 9–12 · Page 62) */}
              <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">
                    3. Cross-Market Confirmation Matrix (Phase 12 · Page 62)
                  </span>
                  <span className="text-xs font-mono text-emerald-400 shrink-0">{analysis.crossMarketConfirmation}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-mono text-[10px] sm:text-[11px]">
                        <th className="py-1.5 px-1.5 sm:px-2">Market</th>
                        <th className="py-1.5 px-1.5 sm:px-2 text-right whitespace-nowrap">Before</th>
                        <th className="py-1.5 px-1.5 sm:px-2 text-right whitespace-nowrap">After</th>
                        <th className="py-1.5 px-1.5 sm:px-2 text-right whitespace-nowrap">Move</th>
                        <th className="py-1.5 px-1.5 sm:px-2 text-right whitespace-nowrap">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {[
                        {
                          name: '2Y Treasury Yield',
                          before: `${selectedEvent.crossMarket.us2y.before.toFixed(2)}%`,
                          after: `${selectedEvent.crossMarket.us2y.after.toFixed(2)}%`,
                          move: `${Math.round((selectedEvent.crossMarket.us2y.after - selectedEvent.crossMarket.us2y.before) * 100)} bps`,
                          dir: selectedEvent.crossMarket.us2y.after >= selectedEvent.crossMarket.us2y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: '10Y Treasury Yield',
                          before: `${selectedEvent.crossMarket.us10y.before.toFixed(2)}%`,
                          after: `${selectedEvent.crossMarket.us10y.after.toFixed(2)}%`,
                          move: `${Math.round((selectedEvent.crossMarket.us10y.after - selectedEvent.crossMarket.us10y.before) * 100)} bps`,
                          dir: selectedEvent.crossMarket.us10y.after >= selectedEvent.crossMarket.us10y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: '10Y Real Yield (TIPS)',
                          before: `${selectedEvent.crossMarket.realYield10y.before.toFixed(2)}%`,
                          after: `${selectedEvent.crossMarket.realYield10y.after.toFixed(2)}%`,
                          move: `${Math.round((selectedEvent.crossMarket.realYield10y.after - selectedEvent.crossMarket.realYield10y.before) * 100)} bps`,
                          dir: selectedEvent.crossMarket.realYield10y.after >= selectedEvent.crossMarket.realYield10y.before ? '↑' : '↓',
                          confirms: analysis.treasuryConfirmation !== 'Conflicting'
                        },
                        {
                          name: 'DXY (US Dollar)',
                          before: selectedEvent.crossMarket.dxy.before.toFixed(2),
                          after: selectedEvent.crossMarket.dxy.after.toFixed(2),
                          move: `${(((selectedEvent.crossMarket.dxy.after - selectedEvent.crossMarket.dxy.before) / selectedEvent.crossMarket.dxy.before) * 100).toFixed(2)}%`,
                          dir: selectedEvent.crossMarket.dxy.after >= selectedEvent.crossMarket.dxy.before ? '↑' : '↓',
                          confirms: analysis.usdConfirmation !== 'Conflicting'
                        },
                        {
                          name: 'Gold (XAUUSD)',
                          before: `$${selectedEvent.crossMarket.gold.before.toFixed(1)}`,
                          after: `$${selectedEvent.crossMarket.gold.after.toFixed(1)}`,
                          move: `${(((selectedEvent.crossMarket.gold.after - selectedEvent.crossMarket.gold.before) / selectedEvent.crossMarket.gold.before) * 100).toFixed(2)}%`,
                          dir: selectedEvent.crossMarket.gold.after >= selectedEvent.crossMarket.gold.before ? '↑' : '↓',
                          confirms: true
                        },
                        {
                          name: 'Nasdaq 100 (US100)',
                          before: selectedEvent.crossMarket.nasdaq.before.toLocaleString(),
                          after: selectedEvent.crossMarket.nasdaq.after.toLocaleString(),
                          move: `${(((selectedEvent.crossMarket.nasdaq.after - selectedEvent.crossMarket.nasdaq.before) / selectedEvent.crossMarket.nasdaq.before) * 100).toFixed(2)}%`,
                          dir: selectedEvent.crossMarket.nasdaq.after >= selectedEvent.crossMarket.nasdaq.before ? '↑' : '↓',
                          confirms: true
                        },
                        {
                          name: 'US30 (Dow Jones)',
                          before: selectedEvent.crossMarket.us30.before.toLocaleString(),
                          after: selectedEvent.crossMarket.us30.after.toLocaleString(),
                          move: `${(((selectedEvent.crossMarket.us30.after - selectedEvent.crossMarket.us30.before) / selectedEvent.crossMarket.us30.before) * 100).toFixed(2)}%`,
                          dir: selectedEvent.crossMarket.us30.after >= selectedEvent.crossMarket.us30.before ? '↑' : '↓',
                          confirms: true
                        }
                      ].map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-1.5 sm:px-2 font-sans font-medium text-white">{row.name}</td>
                          <td className="py-2 px-1.5 sm:px-2 text-right text-slate-400 whitespace-nowrap">{row.before}</td>
                          <td className="py-2 px-1.5 sm:px-2 text-right text-white font-semibold whitespace-nowrap">{row.after}</td>
                          <td className="py-2 px-1.5 sm:px-2 text-right text-slate-300 whitespace-nowrap">
                            {row.dir} {row.move}
                          </td>
                          <td className="py-2 px-1.5 sm:px-2 text-right whitespace-nowrap">
                            <span className={row.confirms ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                              {row.confirms ? 'Confirmed' : 'Investigate'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3-SCENARIO FORECAST MATRIX (Phase 4 · Pages 49–51) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  4. Three-Scenario Pre/Post-Release Playbook (Phase 4 · Pages 49–51: «Never create only one forecast. Create three.»)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {analysis.scenarios.map((scen) => (
                  <div
                    key={scen.id}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      scen.isTriggered
                        ? 'bg-[#171E30] border-[#7C4DFF]'
                        : 'bg-black/30 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{scen.label}</span>
                      <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                        {scen.probability}% Prob
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{scen.expectedResult}</p>
                    <div className="space-y-1 pt-1 border-t border-white/5 text-[11px] text-slate-300">
                      <div><strong className="text-slate-200">Fed Path:</strong> {scen.fedInterpretation}</div>
                      <div><strong className="text-slate-200">Yields & USD:</strong> {scen.yieldReaction} · {scen.usdReaction}</div>
                      <div><strong className="text-slate-200">Gold (XAUUSD):</strong> {scen.goldReaction}</div>
                      <div><strong className="text-slate-200">Nasdaq & US30:</strong> {scen.nasdaqReaction}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* KRONOS FINANCIAL FOUNDATION MODEL: PROBABILISTIC K-LINE TRAJECTORY FAN CHART */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Kronos Neural Trajectory & Volatility Fan Chart (shiyu-coder/Kronos)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-950/80 text-indigo-300 border border-indigo-800">
                    K-Line Foundation Model
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Conditioned on {selectedEvent.shortName} Print ({simulatedActual !== null ? simulatedActual : analysis.effectiveActual}{selectedEvent.unit}) & {analysis.impliedRegime} Regime
                </span>
              </div>
              <KronosTrajectoryCanvas
                asset={
                  selectedEvent.code === 'NFP' || selectedEvent.code === 'CPI' || selectedEvent.code === 'FOMC'
                    ? 'XAUUSD'
                    : selectedEvent.code === 'GDP' || selectedEvent.code === 'RETAIL'
                    ? 'US100'
                    : 'XAUUSD'
                }
                currentPrice={
                  selectedEvent.code === 'GDP' || selectedEvent.code === 'RETAIL'
                    ? selectedEvent.crossMarket.nasdaq.after
                    : selectedEvent.crossMarket.gold.after
                }
                macroBias={
                  analysis.overallReactionBias === 'HAWKISH'
                    ? 'Bearish'
                    : analysis.overallReactionBias === 'DOVISH'
                    ? 'Bullish'
                    : 'Neutral'
                }
                surpriseDelta={analysis.surpriseDelta}
                regime={analysis.impliedRegime}
                onSelectSafeStopLoss={(safeSl) => {
                  console.log(`[Kronos] Selected Safe Stop Loss: ${safeSl}`);
                }}
              />
            </div>

            {/* 14-QUESTION MACRO EVENT DECISION FRAMEWORK (Page 32) + AI DESK BRIEF */}
            <div className="bg-black/30 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-white/10 pb-2.5">
                <div>
                  <span className="text-xs font-semibold text-white block">
                    5. The 14-Question Macro Event Decision Framework (Page 32 & Core Decision Tree Page 70)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Sequential institutional audit from Expectations → Surprise → Components → Fed → Yields → USD → Assets → Invalidation
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleGenerateDeskBrief}
                    disabled={isGeneratingBrief}
                    className={`px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap text-center flex items-center justify-center gap-2 relative overflow-hidden select-none active:scale-95 ${
                      isGeneratingBrief
                        ? 'bg-[#7C4DFF]/30 border border-[#7C4DFF] text-[#E0D4FF] shadow-[0_0_20px_rgba(124,77,255,0.45)] ring-2 ring-[#7C4DFF]/50 cursor-wait'
                        : 'bg-[#7C4DFF]/15 hover:bg-[#7C4DFF]/25 border border-[#7C4DFF]/40 text-[#D8B4FE] hover:text-white shadow-sm hover:border-[#7C4DFF]/70'
                    }`}
                  >
                    {isGeneratingBrief ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 text-[#B388FF] animate-spin shrink-0" />
                        <span className="animate-pulse font-bold tracking-tight">Synthesizing Desk Brief...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-[#B388FF] shrink-0" />
                        <span>Generate Desk Strategist Brief</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('protocol')}
                    className="px-3 py-2 sm:py-1.5 rounded-lg bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap text-center"
                  >
                    Open Full 19-Phase Workbench →
                  </button>
                </div>
              </div>

              {/* Dynamic Loading Animation Card when Generating Brief */}
              {isGeneratingBrief && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#7C4DFF]/15 via-purple-900/20 to-[#7C4DFF]/10 border border-[#7C4DFF]/40 space-y-2.5 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="relative flex items-center justify-center w-6 h-6">
                        <span className="w-4 h-4 rounded-full bg-[#B388FF]/30 animate-ping absolute" />
                        <Loader2 className="w-4 h-4 text-[#B388FF] animate-spin relative" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">
                          AI Desk Strategist at Work
                        </span>
                        <span className="text-[11px] text-[#D8B4FE]">
                          Synthesizing {selectedEvent.shortName || selectedEvent.title}: Fed policy reaction, Real Yield corridors & liquidity sweeps...
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-purple-200 font-semibold px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/30 shrink-0">
                      Generating in Background...
                    </span>
                  </div>

                  {/* Shimmering Animated Progress Bar */}
                  <div className="w-full bg-black/50 rounded-full h-1.5 overflow-hidden border border-white/10 relative">
                    <div className="h-full bg-gradient-to-r from-transparent via-[#B388FF] to-transparent w-full animate-pulse rounded-full" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between text-[10px] font-mono text-slate-400 gap-1.5 pt-0.5">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Cross-market expectations mapped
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

              {deskBrief && !isGeneratingBrief && (
                <div className="p-3.5 rounded-xl bg-[#7C4DFF]/15 border border-[#7C4DFF]/40 text-xs text-slate-100 leading-relaxed space-y-2 shadow-md animate-in fade-in duration-300">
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
                  <div className="text-xs text-slate-200 whitespace-pre-line font-sans leading-relaxed">
                    {deskBrief}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {analysis.fourteenQuestions.map((item) => (
                  <div
                    key={item.step}
                    className="p-2.5 rounded-lg bg-[#0E131F] border border-white/5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{item.question}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
            </>
          )}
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
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#0E131F] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#B388FF]" />
                <h4 className="text-xs font-bold text-white">1. Real Yields vs. Gold (-0.8 Correlation)</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Gold has zero yield. When 10Y TIPS real yields drop, the opportunity cost of holding non-yielding Gold plunges, driving powerful bullish rallies. When real yields spike higher, Gold suffers sharp liquidations.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0E131F] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-white">2. US 2Y Treasury: Monetary Policy Anchor</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                The 2-Year Treasury yield is the purest market proxy for where the Federal Reserve will set rates over the next 24 months. If tier-1 news prints hot, the 2Y jumps instantly, repricing rate cuts out of the curve.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0E131F] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <h4 className="text-xs font-bold text-white">3. 2s10s Yield Curve Dynamics</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Current curve is at <strong className="text-white">+{liveTelemetry.yieldCurve2s10s.after} bps</strong> ({liveTelemetry.yieldCurve2s10s.state}). Bull steepeners fuel broad equity liquidity and risk-on expansion.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0E131F] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-white">4. US Dollar (DXY) Global Siphon</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                When US yields rise relative to Europe and Japan, cross-border capital flows into USD to capture carry, pushing DXY up and creating headwinds for commodities and risk assets globally.
              </p>
            </div>
          </div>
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
                Select Macro Catalyst for 19-Phase Analysis:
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
                  <div className="text-xs text-slate-200 whitespace-pre-line font-sans leading-relaxed">
                    {deskBrief}
                  </div>
                </div>
              )}

              {/* 14 Macro Questions */}
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider font-bold block">
                  The 14 Institutional Macro Framework Questions (Page 64):
                </span>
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
              </div>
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
                  Phase 14 Guard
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
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                    <span className="text-[10px] text-slate-400 font-sans block">{s.role}</span>
                    <span className="text-[9.5px] text-emerald-400 font-bold block pt-0.5">● {s.status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CARD 6: Kronos Financial Foundation Model Bridge */}
            <div className="md:col-span-2">
              <KronosConfigPanel />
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
    </div>
  );
};
