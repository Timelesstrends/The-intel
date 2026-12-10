import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
  Sparkles,
  Landmark,
  BookOpen,
  LayoutGrid,
  List as ListIcon,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap,
  ArrowUpRight,
  SlidersHorizontal
} from 'lucide-react';
import { MacroNewsEvent } from '../../data/macroProtocolData';

export type CurrencyFilter = 'ALL' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export interface LiveFeedCalendarItem {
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
  companionComponents?: MacroNewsEvent['components'];
}

interface NormalizedCalendarItem {
  key: string;
  kind: 'core' | 'live';
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY';
  coreEvent?: MacroNewsEvent;
  liveItem?: LiveFeedCalendarItem;
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  title: string;
  shortTitle: string;
  agency: string;
  category: string;
  importance: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'RELEASED' | 'UPCOMING';
  prevText: string;
  fcstText: string;
  actualText: string | null;
  surpriseDelta: number | null;
  unit: string;
  higherIsHawkish: boolean;
}

interface MacroCalendarBoardProps {
  events: MacroNewsEvent[];
  liveWeeklyFeed: LiveFeedCalendarItem[];
  filteredEvents: MacroNewsEvent[];
  filteredLiveWeeklyFeed: LiveFeedCalendarItem[];
  selectedEventId: string;
  simulatedActual: number | null;
  calendarViewMode: 'CORE_19_PHASE' | 'FULL_LIVE_FEED';
  setCalendarViewMode: (mode: 'CORE_19_PHASE' | 'FULL_LIVE_FEED') => void;
  calendarFilter: 'ALL' | 'RELEASED' | 'UPCOMING' | 'CRITICAL';
  setCalendarFilter: (filter: 'ALL' | 'RELEASED' | 'UPCOMING' | 'CRITICAL') => void;
  currencyFilter?: CurrencyFilter;
  setCurrencyFilter?: (c: CurrencyFilter) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  datePreset: 'ALL' | 'TODAY' | 'THIS_WEEK' | 'NEXT_WEEK' | 'CUSTOM';
  setDatePreset: (p: 'ALL' | 'TODAY' | 'THIS_WEEK' | 'NEXT_WEEK' | 'CUSTOM') => void;
  customDate: string;
  setCustomDate: (d: string) => void;
  upcomingHighImpactEvents: MacroNewsEvent[];
  isFetchingFeed: boolean;
  onOpenCoreEvent: (eventId: string) => void;
  onOpenLiveFeedItem: (item: LiveFeedCalendarItem) => void;
  onQuickLogEvent: (item: { title: string; releaseTime: string; higherIsHawkish: boolean; eventId?: string }) => void;
  onSyncFeed: () => void;
  onResetFilters: () => void;
  onOpenBlsModal: () => void;
  onOpenCheatSheet: () => void;
  onOpenAiDispatch: () => void;
}

function getLocalTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map((n) => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shortenEventName(name: string): string {
  const cleaned = name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/U\.S\.\s*/i, '')
    .replace(/Consumer Price Index/i, 'CPI')
    .replace(/Producer Price Index/i, 'PPI')
    .replace(/Non-Farm Payrolls/i, 'NFP')
    .replace(/Personal Consumption Expenditures/i, 'PCE')
    .replace(/Initial Jobless Claims/i, 'Claims')
    .replace(/FOMC Rate Decision/i, 'FOMC')
    .replace(/University of Michigan/i, 'UMich')
    .trim();
  return cleaned.length > 18 ? `${cleaned.slice(0, 17)}…` : cleaned;
}

export const MacroCalendarBoard: React.FC<MacroCalendarBoardProps> = ({
  events,
  liveWeeklyFeed,
  filteredEvents,
  filteredLiveWeeklyFeed,
  selectedEventId,
  simulatedActual,
  calendarViewMode,
  setCalendarViewMode,
  calendarFilter,
  setCalendarFilter,
  currencyFilter = 'ALL',
  setCurrencyFilter,
  searchQuery,
  setSearchQuery,
  datePreset,
  setDatePreset,
  customDate,
  setCustomDate,
  upcomingHighImpactEvents,
  isFetchingFeed,
  onOpenCoreEvent,
  onOpenLiveFeedItem,
  onQuickLogEvent,
  onSyncFeed,
  onResetFilters,
  onOpenBlsModal,
  onOpenCheatSheet,
  onOpenAiDispatch
}) => {
  const todayStr = useMemo(() => getLocalTodayStr(), []);
  const [layoutMode, setLayoutMode] = useState<'calendar' | 'list'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'list' : 'calendar'
  );
  const [gridSpan, setGridSpan] = useState<'month' | 'week'>('month');
  const [showFilterBar, setShowFilterBar] = useState<boolean>(false);

  // Normalized dataset based on CORE_19_PHASE vs FULL_LIVE_FEED
  const normalizedItems = useMemo<NormalizedCalendarItem[]>(() => {
    const rawList: NormalizedCalendarItem[] =
      calendarViewMode === 'CORE_19_PHASE'
        ? filteredEvents.map((ev) => {
            const isSelected = ev.id === selectedEventId;
            const effectiveActual = isSelected && simulatedActual !== null ? simulatedActual : ev.actual;
            const delta = effectiveActual !== null ? Number((effectiveActual - ev.forecast).toFixed(2)) : null;
            const impUpper = String(ev.importance || 'HIGH').toUpperCase();
            const importance: NormalizedCalendarItem['importance'] =
              impUpper === 'CRITICAL' ? 'CRITICAL' : impUpper === 'HIGH' ? 'HIGH' : impUpper === 'MEDIUM' ? 'MEDIUM' : 'LOW';

            return {
              key: `core_${ev.id}`,
              kind: 'core',
              currency: ev.country || 'USD',
              coreEvent: ev,
              id: ev.id,
              date: (ev.date || '').slice(0, 10),
              time: ev.releaseTime || '08:30 EDT',
              title: ev.title,
              shortTitle: shortenEventName(ev.shortName || ev.title),
              agency: ev.sourceAgency || 'Official Release',
              category: ev.category,
              importance,
              status: ev.status === 'RELEASED' ? 'RELEASED' : 'UPCOMING',
              prevText: `${ev.previous}${ev.unit}`,
              fcstText: `${ev.forecast}${ev.unit}`,
              actualText: effectiveActual !== null ? `${effectiveActual}${ev.unit}` : null,
              surpriseDelta: delta,
              unit: ev.unit,
              higherIsHawkish: ev.higherIsHawkish
            };
          })
        : filteredLiveWeeklyFeed.map((item, idx) => {
            const dateStr = (item.releaseDate || (item.dateIso ? item.dateIso.slice(0, 10) : '')).slice(0, 10);
            const delta =
              item.actualNum !== null && item.forecastNum !== null
                ? Number((item.actualNum - item.forecastNum).toFixed(2))
                : null;
            const impUpper = String(item.impact || 'HIGH').toUpperCase();
            const importance: NormalizedCalendarItem['importance'] =
              impUpper === 'CRITICAL' ? 'CRITICAL' : impUpper === 'HIGH' ? 'HIGH' : impUpper === 'MEDIUM' ? 'MEDIUM' : 'LOW';
            const titleLower = item.title.toLowerCase();

            return {
              key: `live_${item.id}_${idx}`,
              kind: 'live',
              currency: item.currency || 'USD',
              liveItem: item,
              id: item.id,
              date: dateStr,
              time: item.releaseTime || '08:30 EDT',
              title: item.period ? `${item.title} (${item.period})` : item.title,
              shortTitle: shortenEventName(item.title),
              agency: item.sourceAgency || 'Official Central Bank',
              category: item.category || 'Macro',
              importance,
              status: item.status,
              prevText: item.rawPrevious || '—',
              fcstText: item.rawForecast || '—',
              actualText: item.rawActual || null,
              surpriseDelta: delta,
              unit: item.unit || '',
              higherIsHawkish: !titleLower.includes('unemployment') && !titleLower.includes('claims')
            };
          });

    // Sort upcoming/today releases ascending (nearest catalyst first), then past released prints descending
    return [...rawList].sort((a, b) => {
      const aIsUpcoming = a.date >= todayStr && a.status === 'UPCOMING';
      const bIsUpcoming = b.date >= todayStr && b.status === 'UPCOMING';
      if (aIsUpcoming && !bIsUpcoming) return -1;
      if (!aIsUpcoming && bIsUpcoming) return 1;
      if (aIsUpcoming && bIsUpcoming) {
        const cmp = a.date.localeCompare(b.date);
        return cmp !== 0 ? cmp : a.time.localeCompare(b.time);
      }
      const cmp = b.date.localeCompare(a.date);
      return cmp !== 0 ? cmp : b.time.localeCompare(a.time);
    });
  }, [calendarViewMode, filteredEvents, filteredLiveWeeklyFeed, selectedEventId, simulatedActual, todayStr]);

  // Index normalized items by YYYY-MM-DD
  const itemsByDate = useMemo<Map<string, NormalizedCalendarItem[]>>(() => {
    const map = new Map<string, NormalizedCalendarItem[]>();
    normalizedItems.forEach((item) => {
      if (!item.date) return;
      const list = map.get(item.date) || [];
      list.push(item);
      map.set(item.date, list);
    });
    return map;
  }, [normalizedItems]);

  // Initial visible anchor date: today if current month has events, else nearest event date
  const [cursorDate, setCursorDate] = useState<Date>(() => parseYmd(todayStr));
  const [selectedDayStr, setSelectedDayStr] = useState<string>(() => {
    return todayStr;
  });
  const userPickedDayRef = useRef<boolean>(false);

  // Auto-select nearest active trading day with events when month loads or today is an empty weekend
  useEffect(() => {
    const monthPrefix = `${cursorDate.getFullYear()}-${String(cursorDate.getMonth() + 1).padStart(2, '0')}`;
    const inVisibleMonth = selectedDayStr.startsWith(monthPrefix);
    if (inVisibleMonth && itemsByDate.has(selectedDayStr)) return;
    if (inVisibleMonth && userPickedDayRef.current) return;

    const datesInMonth = Array.from<string>(itemsByDate.keys())
      .filter((d) => d.startsWith(monthPrefix))
      .sort();
    if (datesInMonth.length > 0 && (!inVisibleMonth || !itemsByDate.has(selectedDayStr))) {
      const nextOrToday = datesInMonth.find((d) => d >= todayStr) || datesInMonth[datesInMonth.length - 1];
      setSelectedDayStr(nextOrToday);
    }
    // Intentionally exclude selectedDayStr so manual clicks on empty days are preserved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursorDate, itemsByDate, todayStr]);

  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startDayOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
    const startDate = new Date(year, month, 1 - startDayOffset);

    const cells: Array<{ date: Date; ymd: string; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      cells.push({
        date: d,
        ymd: toYmd(d),
        inMonth: d.getMonth() === month
      });
    }
    // Trim trailing week row if all 7 days belong to next month
    const lastRowInMonth = cells.slice(35).some((c) => c.inMonth);
    return lastRowInMonth ? cells : cells.slice(0, 35);
  }, [cursorDate]);

  const weekCells = useMemo(() => {
    const anchor = parseYmd(selectedDayStr || todayStr);
    const dow = (anchor.getDay() + 6) % 7; // Mon=0
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - dow);

    const days: Array<{ date: Date; ymd: string; label: string }> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push({
        date: d,
        ymd: toYmd(d),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      });
    }
    return days;
  }, [selectedDayStr, todayStr]);

  const selectedDayItems = useMemo(() => {
    return itemsByDate.get(selectedDayStr) || [];
  }, [itemsByDate, selectedDayStr]);

  const navigatePrev = () => {
    if (gridSpan === 'week') {
      const prev = parseYmd(selectedDayStr || todayStr);
      prev.setDate(prev.getDate() - 7);
      const nextYmd = toYmd(prev);
      userPickedDayRef.current = true;
      setSelectedDayStr(nextYmd);
      setCursorDate(prev);
    } else {
      userPickedDayRef.current = false;
      const prevMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1);
      setCursorDate(prevMonth);
    }
  };

  const navigateNext = () => {
    if (gridSpan === 'week') {
      const next = parseYmd(selectedDayStr || todayStr);
      next.setDate(next.getDate() + 7);
      const nextYmd = toYmd(next);
      userPickedDayRef.current = true;
      setSelectedDayStr(nextYmd);
      setCursorDate(next);
    } else {
      userPickedDayRef.current = false;
      const nextMonth = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1);
      setCursorDate(nextMonth);
    }
  };

  const jumpToToday = () => {
    userPickedDayRef.current = false;
    const now = parseYmd(todayStr);
    setCursorDate(now);
    setSelectedDayStr(todayStr);
    setCustomDate('');
    setDatePreset('ALL');
  };

  const handleItemClick = (item: NormalizedCalendarItem) => {
    if (item.kind === 'core' && item.coreEvent) {
      onOpenCoreEvent(item.coreEvent.id);
    } else if (item.kind === 'live' && item.liveItem) {
      onOpenLiveFeedItem(item.liveItem);
    }
  };

  const monthTitle = cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const weekTitle = `${weekCells[0].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekCells[6].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  const activeFiltersCount =
    (calendarFilter !== 'ALL' ? 1 : 0) +
    (currencyFilter !== 'ALL' ? 1 : 0) +
    (datePreset !== 'ALL' ? 1 : 0) +
    (customDate ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  return (
    <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-3.5 sm:p-5 space-y-3.5 shadow-xl font-sans">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold text-emerald-400">
              Global Economic Calendar
            </span>
            <span className="text-white/20">·</span>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {normalizedItems.length} {calendarViewMode === 'CORE_19_PHASE' ? 'Core Tier-1' : 'Official G10'} Events
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#B388FF] shrink-0" />
            <span>Macro Catalyst Calendar — Click Any Event for Playbook</span>
          </h2>
        </div>

        {/* Right Controls: Layout Switcher + Data Source + Utilities */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
          <div className="flex items-center justify-between sm:justify-start gap-1.5 flex-wrap">
            {/* Calendar vs List view switcher */}
            <div className="inline-flex items-center bg-black/40 border border-white/10 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setLayoutMode('calendar')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  layoutMode === 'calendar' ? 'bg-[#7C4DFF] text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  layoutMode === 'list' ? 'bg-[#7C4DFF] text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>

            {/* Core vs Full Feed Toggle */}
            <div className="inline-flex items-center bg-black/40 border border-white/10 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setCalendarViewMode('CORE_19_PHASE')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  calendarViewMode === 'CORE_19_PHASE'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tier-1 ({events.length})
              </button>
              <button
                type="button"
                onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  calendarViewMode === 'FULL_LIVE_FEED'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Full Feed ({liveWeeklyFeed.length || '60+'})
              </button>
            </div>
          </div>

          {/* Quick Utility Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowFilterBar((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                showFilterBar || activeFiltersCount > 0
                  ? 'bg-[#7C4DFF]/20 border-[#7C4DFF]/40 text-[#D8B4FE]'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-300'
              }`}
              title="Toggle search & date filters"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiDispatch}
              className="px-2.5 py-1.5 rounded-xl bg-[#7C4DFF]/20 hover:bg-[#7C4DFF]/30 border border-[#7C4DFF]/40 text-[11px] font-bold text-white transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
              title="Executive AI Daily Macro Dispatch"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B388FF] shrink-0" />
              <span className="sm:hidden">AI Brief</span>
              <span className="hidden sm:inline">AI Dispatch</span>
            </button>

            <button
              type="button"
              onClick={onOpenBlsModal}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
              title="BLS Official RSS 2.0 Feed"
            >
              <Landmark className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="md:hidden">BLS</span>
              <span className="hidden md:inline">BLS RSS</span>
            </button>

            <button
              type="button"
              onClick={onOpenCheatSheet}
              className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[11px] font-semibold text-sky-300 transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
              title="Session Execution Cheat Sheet"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="md:hidden">Guide</span>
              <span className="hidden md:inline">Cheat Sheet</span>
            </button>

            <button
              type="button"
              onClick={onSyncFeed}
              disabled={isFetchingFeed}
              aria-label="Sync Live Official Calendar"
              className="p-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-50"
              title="Sync Live Official Calendar"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isFetchingFeed ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Imminent Catalysts Quick-Jump Strip (3 compact 1-line buttons — zero vertical bloat) */}
      {upcomingHighImpactEvents.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-black/30 border border-white/[0.07] rounded-xl p-2">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-amber-400 flex items-center gap-1 shrink-0 px-1">
            <AlertTriangle className="w-3 h-3" />
            Next Catalysts:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1">
            {upcomingHighImpactEvents.map((ev) => (
              <button
                key={`imm_${ev.id}`}
                type="button"
                onClick={() => onOpenCoreEvent(ev.id)}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-[#7C4DFF]/20 border border-white/10 hover:border-[#7C4DFF]/50 text-left transition cursor-pointer flex items-center gap-2 shrink-0 group"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                <span className="text-[11px] font-bold text-white group-hover:text-[#D8B4FE] whitespace-nowrap">
                  {shortenEventName(ev.shortName || ev.title)}
                </span>
                <span className="text-[10px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                  {ev.date.slice(5)} · Fcst {ev.forecast}
                  {ev.unit}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact G10 Currency Scope + Collapsible Search/Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {setCurrencyFilter && (
          <div className="inline-flex items-center gap-1 bg-black/35 border border-white/10 p-1 rounded-xl">
            {(['ALL', 'USD', 'EUR', 'GBP', 'JPY'] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setCurrencyFilter(curr)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition cursor-pointer whitespace-nowrap ${
                  currencyFilter === curr
                    ? 'bg-[#7C4DFF] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {curr === 'ALL' ? 'ALL G10' : curr}
              </button>
            ))}
          </div>
        )}
      </div>

      {(showFilterBar || activeFiltersCount > 0) && (
        <div className="bg-black/35 border border-white/10 rounded-xl p-2.5 space-y-2 animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search CPI, NFP, FOMC, ECB, BoE, BoJ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0E131F] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C4DFF]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'UPCOMING', 'RELEASED', 'CRITICAL'] as const).map((flt) => (
                <button
                  key={flt}
                  type="button"
                  onClick={() => setCalendarFilter(flt)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap border ${
                    calendarFilter === flt
                      ? 'bg-[#7C4DFF] border-[#7C4DFF] text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {flt === 'ALL' ? 'All' : flt === 'UPCOMING' ? 'Upcoming' : flt === 'RELEASED' ? 'Released' : 'Critical'}
                </button>
              ))}

              <input
                type="date"
                value={customDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomDate(val);
                  if (val) {
                    setDatePreset('CUSTOM');
                    setSelectedDayStr(val);
                    setCursorDate(parseYmd(val));
                  } else {
                    setDatePreset('ALL');
                  }
                }}
                className="bg-[#0E131F] border border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-[#7C4DFF] cursor-pointer"
              />

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold text-amber-300 hover:text-white underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW A: INTERACTIVE CALENDAR GRID (MONTH OR 7-DAY WEEK)              */}
      {/* =================================================================== */}
      {layoutMode === 'calendar' ? (
        <div className="space-y-3">
          {/* Calendar Period Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-black/30 border border-white/[0.08] rounded-xl px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={navigatePrev}
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                title={gridSpan === 'week' ? 'Previous Week' : 'Previous Month'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs sm:text-sm font-bold text-white min-w-[130px] text-center tabular-nums">
                {gridSpan === 'week' ? weekTitle : monthTitle}
              </span>
              <button
                type="button"
                onClick={navigateNext}
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                title={gridSpan === 'week' ? 'Next Week' : 'Next Month'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={jumpToToday}
                className="ml-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-[11px] font-semibold text-slate-200 transition cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2.5 text-[10px] font-mono text-slate-400 mr-1">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  Critical
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  High
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Released
                </span>
              </div>

              <div className="inline-flex items-center bg-black/50 border border-white/10 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setGridSpan('month')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition cursor-pointer ${
                    gridSpan === 'month' ? 'bg-[#7C4DFF] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Month
                </button>
                <button
                  type="button"
                  onClick={() => setGridSpan('week')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition cursor-pointer ${
                    gridSpan === 'week' ? 'bg-[#7C4DFF] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Week
                </button>
              </div>
            </div>
          </div>

          {/* MONTH GRID */}
          {gridSpan === 'month' ? (
            <div className="rounded-xl border border-white/10 overflow-hidden bg-black/25">
              {/* Weekday Header */}
              <div className="grid grid-cols-7 border-b border-white/10 bg-white/[0.03] text-center">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                    {d}
                  </div>
                ))}
              </div>

              {/* Calendar Day Cells */}
              <div className="grid grid-cols-7 divide-x divide-y divide-white/[0.06]">
                {monthCells.map((cell) => {
                  const dayEvents = itemsByDate.get(cell.ymd) || [];
                  const isToday = cell.ymd === todayStr;
                  const isSelectedDay = cell.ymd === selectedDayStr;

                  return (
                    <div
                      key={cell.ymd}
                      onClick={() => {
                        userPickedDayRef.current = true;
                        setSelectedDayStr(cell.ymd);
                      }}
                      className={`min-h-[54px] sm:min-h-[92px] p-1 sm:p-1.5 transition cursor-pointer flex flex-col justify-between ${
                        !cell.inMonth ? 'opacity-35 bg-black/20' : ''
                      } ${
                        isSelectedDay
                          ? 'bg-[#7C4DFF]/15 ring-1 ring-inset ring-[#7C4DFF]/60'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {/* Top row: Day number + Today/Event count */}
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[11px] font-mono font-bold w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-md tabular-nums ${
                            isToday
                              ? 'bg-[#7C4DFF] text-white shadow-sm'
                              : isSelectedDay
                              ? 'text-[#D8B4FE]'
                              : 'text-slate-300'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>

                        {dayEvents.length > 0 && (
                          <span className="text-[9px] font-mono font-bold text-slate-400 hidden sm:inline">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>

                      {/* Desktop Event Chips (Click opens Modal immediately!) */}
                      <div className="hidden sm:flex flex-col gap-1 mt-1">
                        {dayEvents.slice(0, 2).map((ev) => {
                          const dotColor =
                            ev.status === 'RELEASED'
                              ? 'bg-emerald-400'
                              : ev.importance === 'CRITICAL'
                              ? 'bg-rose-400'
                              : 'bg-amber-400';

                          return (
                            <button
                              key={ev.key}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDayStr(cell.ymd);
                                handleItemClick(ev);
                              }}
                              title={`${ev.title} (${ev.time}) — Click to inspect`}
                              className="w-full text-left px-1.5 py-0.5 rounded bg-white/[0.05] hover:bg-[#7C4DFF]/30 border border-white/10 hover:border-[#7C4DFF]/60 transition flex items-center justify-between gap-1 cursor-pointer group"
                            >
                              <span className="flex items-center gap-1 min-w-0">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                                <span className="text-[10px] font-semibold text-slate-100 group-hover:text-white truncate">
                                  {ev.shortTitle}
                                </span>
                              </span>
                              <span className="text-[9px] font-mono text-slate-400 shrink-0 tabular-nums">
                                {ev.actualText || ev.fcstText}
                              </span>
                            </button>
                          );
                        })}
                        {dayEvents.length > 2 && (
                          <span className="text-[9.5px] font-mono text-[#B388FF] px-1">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </div>

                      {/* Mobile Compact Impact Dots */}
                      {dayEvents.length > 0 && (
                        <div className="flex sm:hidden items-center justify-center gap-0.5 pt-1">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.key}
                              className={`w-1.5 h-1.5 rounded-full ${
                                ev.status === 'RELEASED'
                                  ? 'bg-emerald-400'
                                  : ev.importance === 'CRITICAL'
                                  ? 'bg-rose-400'
                                  : 'bg-amber-400'
                              }`}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <span className="text-[8px] font-mono text-slate-400">+</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* WEEK AGENDA GRID */
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
              {weekCells.map((day) => {
                const dayEvents = itemsByDate.get(day.ymd) || [];
                const isToday = day.ymd === todayStr;
                const isSelected = day.ymd === selectedDayStr;

                return (
                  <div
                    key={day.ymd}
                    onClick={() => {
                      userPickedDayRef.current = true;
                      setSelectedDayStr(day.ymd);
                    }}
                    className={`rounded-xl border p-2.5 space-y-2 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#7C4DFF]/10 border-[#7C4DFF]/50'
                        : 'bg-black/30 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/[0.07] pb-1.5">
                      <span className={`text-[11px] font-mono font-bold ${isToday ? 'text-[#B388FF]' : 'text-white'}`}>
                        {day.label}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-mono uppercase text-emerald-400 font-bold">Today</span>
                      )}
                    </div>

                    {dayEvents.length === 0 ? (
                      <p className="text-[10px] text-slate-500 py-2 text-center">No Tier-1 prints</p>
                    ) : (
                      <div className="space-y-1.5">
                        {dayEvents.map((ev) => (
                          <button
                            key={ev.key}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDayStr(day.ymd);
                              handleItemClick(ev);
                            }}
                            className="w-full text-left p-2 rounded-lg bg-white/[0.04] hover:bg-[#7C4DFF]/25 border border-white/10 hover:border-[#7C4DFF]/50 transition space-y-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  ev.status === 'RELEASED'
                                    ? 'bg-emerald-400'
                                    : ev.importance === 'CRITICAL'
                                    ? 'bg-rose-400'
                                    : 'bg-amber-400'
                                }`}
                              />
                              <span className="text-[11px] font-bold text-white truncate flex-1">{ev.shortTitle}</span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                              <span>{ev.time.replace(' EDT', '')}</span>
                              <span className="text-slate-200 font-semibold">{ev.actualText || `Est ${ev.fcstText}`}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected Day Interactive Agenda Strip (Always crisp below the calendar — clicking opens Modal!) */}
          <div className="bg-black/35 border border-white/10 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#B388FF]" />
                <span className="text-xs font-bold text-white">
                  {parseYmd(selectedDayStr).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
                {selectedDayStr === todayStr && (
                  <span className="text-[10px] font-mono font-bold text-emerald-400">· Today</span>
                )}
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {selectedDayItems.length} {selectedDayItems.length === 1 ? 'scheduled event' : 'scheduled events'}
              </span>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="py-3 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-center gap-2">
                <span>No {calendarViewMode === 'CORE_19_PHASE' ? 'Core Tier-1' : 'official USD'} releases scheduled for this day.</span>
                {calendarViewMode === 'CORE_19_PHASE' && liveWeeklyFeed.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCalendarViewMode('FULL_LIVE_FEED')}
                    className="text-[#B388FF] hover:text-white underline font-semibold cursor-pointer"
                  >
                    Switch to Full USD Feed ({liveWeeklyFeed.length}) →
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {selectedDayItems.map((item) => (
                  <div
                    key={item.key}
                    onClick={() => handleItemClick(item)}
                    className="p-3 rounded-xl bg-[#0E131F] hover:bg-white/[0.05] border border-white/10 hover:border-[#7C4DFF]/60 transition cursor-pointer flex flex-col justify-between gap-2.5 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-white font-bold">
                            {item.currency}
                          </span>
                          <span
                            className={`font-bold ${
                              item.importance === 'CRITICAL'
                                ? 'text-rose-400'
                                : item.importance === 'HIGH'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                            }`}
                          >
                            {item.importance}
                          </span>
                          <span className="text-white/20">·</span>
                          <span className="text-slate-400 tabular-nums">{item.time}</span>
                          <span className="text-white/20">·</span>
                          <span className="text-slate-400 truncate">{item.agency}</span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-[#D8B4FE] transition mt-0.5 leading-snug">
                          {item.title}
                        </h4>
                      </div>

                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold shrink-0 inline-flex items-center gap-1 ${
                          item.status === 'RELEASED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {item.status === 'RELEASED' && <CheckCircle2 className="w-3 h-3" />}
                        {item.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[11px] font-mono tabular-nums">
                      <div className="flex items-center gap-3 text-slate-400">
                        <span>
                          Prev: <strong className="text-slate-200">{item.prevText}</strong>
                        </span>
                        <span>
                          Fcst: <strong className="text-white">{item.fcstText}</strong>
                        </span>
                        <span>
                          Act:{' '}
                          <strong className={item.actualText ? 'text-emerald-400' : 'text-amber-400'}>
                            {item.actualText || 'Pending'}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickLogEvent({
                              title: item.title,
                              releaseTime: item.time,
                              higherIsHawkish: item.higherIsHawkish,
                              eventId: item.coreEvent?.id
                            });
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-[10.5px] font-sans font-semibold transition cursor-pointer flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Log</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleItemClick(item);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-[10.5px] font-sans font-semibold transition cursor-pointer flex items-center gap-1"
                        >
                          <span>Playbook</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* =================================================================== */
        /* VIEW B: COMPACT SCANNABLE LIST VIEW (CLICK OPENS MODAL)             */
        /* =================================================================== */
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
          {normalizedItems.length === 0 ? (
            <div className="py-8 px-4 text-center rounded-xl bg-black/25 border border-white/5 space-y-2">
              <CalendarIcon className="w-6 h-6 text-[#B388FF] mx-auto opacity-75" />
              <div className="text-xs sm:text-sm font-semibold text-white">No economic releases match current filters</div>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-3 py-1.5 rounded-lg bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            normalizedItems.map((item) => {
              const isSelected =
                (item.kind === 'core' && item.coreEvent?.id === selectedEventId) ||
                (item.kind === 'live' && item.liveItem?.matchedCoreId === selectedEventId);

              return (
                <div
                  key={item.key}
                  onClick={() => handleItemClick(item)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-[#7C4DFF]/15 border-[#7C4DFF]'
                      : 'bg-black/30 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono">
                      <span className="text-slate-300 font-semibold tabular-nums">
                        {item.date} · {item.time}
                      </span>
                      <span className="text-white/20">·</span>
                      <span
                        className={`font-bold ${
                          item.importance === 'CRITICAL'
                            ? 'text-rose-400'
                            : item.importance === 'HIGH'
                            ? 'text-amber-400'
                            : 'text-sky-400'
                        }`}
                      >
                        {item.importance}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded font-semibold ${
                          item.status === 'RELEASED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-white truncate">{item.title}</div>
                    <div className="flex flex-wrap items-center gap-x-3 text-[11px] font-mono text-slate-400 tabular-nums">
                      <span>Prev: {item.prevText}</span>
                      <span>
                        Fcst: <strong className="text-white">{item.fcstText}</strong>
                      </span>
                      <span>
                        Actual:{' '}
                        <strong className={item.actualText ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.actualText || 'Pending'}
                        </strong>
                      </span>
                      {item.surpriseDelta !== null && (
                        <span
                          className={`font-bold ${
                            item.surpriseDelta > 0
                              ? 'text-emerald-400'
                              : item.surpriseDelta < 0
                              ? 'text-rose-400'
                              : 'text-slate-400'
                          }`}
                        >
                          Surprise: {item.surpriseDelta > 0 ? `+${item.surpriseDelta}` : item.surpriseDelta}
                          {item.unit}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickLogEvent({
                          title: item.title,
                          releaseTime: item.time,
                          higherIsHawkish: item.higherIsHawkish,
                          eventId: item.coreEvent?.id
                        });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-semibold transition cursor-pointer"
                    >
                      ⚡ Log
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleItemClick(item);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer flex items-center gap-1"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
