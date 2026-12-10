import React, { useState, useMemo } from 'react';
import {
  Landmark,
  ExternalLink,
  Check,
  TrendingUp,
  TrendingDown,
  Layers,
  ChevronDown,
  ChevronUp,
  Flame,
  Users,
  DollarSign,
  Scale,
  LineChart,
  Calendar,
  Sparkles,
  Info,
  ArrowUpRight,
  RefreshCw,
  SlidersHorizontal,
  Globe,
  Briefcase
} from 'lucide-react';
import {
  parseBlsRssFeedXml,
  getSavedBlsFeedXml,
  BlsIndicatorRecord,
  OFFICIAL_BLS_FEED_XML
} from '../../lib/blsRssService';
import { apiFetch } from '../../lib/api';

interface MajorEconomicIndicatorsWidgetProps {
  onSelectEvent?: (eventId: string) => void;
  onApplyIndicatorToEvent?: (mappedCoreId: string, value: number, rawText: string) => void;
  onApplyAllIndicators?: (records: BlsIndicatorRecord[], silent?: boolean) => void;
  onOpenFeedModal?: () => void;
  defaultExpanded?: boolean;
  className?: string;
}

export const MajorEconomicIndicatorsWidget: React.FC<MajorEconomicIndicatorsWidgetProps> = ({
  onSelectEvent,
  onApplyIndicatorToEvent,
  onApplyAllIndicators,
  onOpenFeedModal,
  defaultExpanded = false,
  className = ''
}) => {
  const [feedXml, setFeedXml] = useState<string>(() => getSavedBlsFeedXml());
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'INFLATION' | 'LABOR' | 'OUTPUT'>('ALL');
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [viewLayout, setViewLayout] = useState<'grid' | 'strip'>('grid');
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [appliedAll, setAppliedAll] = useState<boolean>(false);
  const [isRefreshingFeed, setIsRefreshingFeed] = useState<boolean>(false);
  const [feedSourceState, setFeedSourceState] = useState<'live' | 'snapshot' | 'custom'>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('trademind_bls_custom_feed_xml')) {
      return 'custom';
    }
    return 'snapshot';
  });
  const lastAppliedSigRef = React.useRef<string>('');
  const isRefreshingRef = React.useRef<boolean>(false);

  const handleRefreshBlsFeed = async (force = true) => {
    if (isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshingFeed(true);
    try {
      const cacheBuster = `_t=${Date.now()}`;
      const res = await apiFetch(`/api/bls-latest-feed?${force ? 'force=true&' : ''}${cacheBuster}`, {
        cache: 'no-store'
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.rawXml && typeof data.rawXml === 'string') {
          setFeedXml(data.rawXml);
          setFeedSourceState(data.isCachedFallback ? 'snapshot' : 'live');
          const parsed = parseBlsRssFeedXml(data.rawXml);
          const sig = parsed.indicators.map((ind) => `${ind.id}:${ind.valueNum}`).join('|');
          if (!data.isCachedFallback && parsed.indicators.length > 0 && sig !== lastAppliedSigRef.current) {
            lastAppliedSigRef.current = sig;
            onApplyAllIndicators?.(parsed.indicators, !force);
          }
        } else {
          setFeedSourceState(data?.isCachedFallback === false ? 'live' : 'snapshot');
        }
      }
    } catch {
      // Retain existing XML/snapshot silently
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshingFeed(false);
    }
  };

  React.useEffect(() => {
    if (feedSourceState !== 'custom') {
      handleRefreshBlsFeed(false);
    }
    const onGlobalRefresh = () => {
      if (feedSourceState !== 'custom') {
        handleRefreshBlsFeed(true);
      }
    };
    window.addEventListener('the-intel-refresh-all', onGlobalRefresh);
    const interval = setInterval(() => {
      if (feedSourceState !== 'custom') {
        handleRefreshBlsFeed(false);
      }
    }, 300_000);
    return () => {
      window.removeEventListener('the-intel-refresh-all', onGlobalRefresh);
      clearInterval(interval);
    };
  }, [feedSourceState]);

  const feedData = useMemo(() => {
    return parseBlsRssFeedXml(feedXml);
  }, [feedXml]);

  const filteredIndicators = useMemo(() => {
    return feedData.indicators.filter((ind) => {
      if (categoryFilter === 'ALL') return true;
      const isInflation = ind.name.includes('CPI') || ind.name.includes('Producer Price') || ind.name.includes('Import') || ind.name.includes('Export');
      const isLabor = ind.name.includes('Unemployment') || ind.name.includes('Payroll') || ind.name.includes('Hourly');
      const isOutput = ind.name.includes('Productivity') || ind.name.includes('Employment Cost');

      if (categoryFilter === 'INFLATION') return isInflation;
      if (categoryFilter === 'LABOR') return isLabor;
      if (categoryFilter === 'OUTPUT') return isOutput;
      return true;
    });
  }, [feedData.indicators, categoryFilter]);

  const handleApplySingle = (ind: BlsIndicatorRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!ind.mappedCoreId || ind.valueNum === null) return;
    if (onApplyIndicatorToEvent) {
      onApplyIndicatorToEvent(ind.mappedCoreId, ind.valueNum, ind.rawText);
    }
    setAppliedId(ind.id);
    setTimeout(() => setAppliedId(null), 2500);
  };

  const handleApplyAll = () => {
    if (onApplyAllIndicators) {
      onApplyAllIndicators(feedData.indicators);
    }
    setAppliedAll(true);
    setTimeout(() => setAppliedAll(false), 3000);
  };

  return (
    <div className={`bg-[#0A0E17] border border-white/10 rounded-2xl p-3.5 sm:p-5 shadow-2xl space-y-3.5 font-sans transition-all ${className}`}>
      {/* Widget Header Bar */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isExpanded ? 'border-b border-white/10 pb-3' : ''}`}>
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="flex items-start sm:items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                {feedSourceState === 'live'
                  ? 'Live BLS RSS Feed'
                  : feedSourceState === 'custom'
                  ? 'Custom BLS XML'
                  : 'Verified BLS Snapshot'}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Updated {feedData.pubDate}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-0.5 flex items-center gap-2 group-hover:text-emerald-300 transition-colors">
              <span>Major Economic Indicators</span>
              <span className="text-xs font-normal text-slate-400 hidden md:inline">
                · 9 Official BLS Indicators
              </span>
            </h3>
            {!isExpanded && feedData.indicators.length > 0 && (
              <div className="text-[11px] font-mono text-slate-300 mt-1 truncate tabular-nums">
                {feedData.indicators
                  .slice(0, 4)
                  .map((ind) => `${ind.name.split('(')[0].trim().replace('Consumer Price Index', 'CPI').replace('Unemployment Rate', 'Unemp').replace('Payroll Employment', 'NFP').replace('Average Hourly Earnings', 'AHE')}: ${ind.rawText.split(' in ')[0]}`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </button>

        {/* Action Controls & Layout Toggle */}
        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-1.5 w-full sm:w-auto">
          {isExpanded && (
            <>
              {/* Grid vs Strip View toggle */}
              <div className="h-8 inline-flex items-center bg-white/5 p-0.5 rounded-lg border border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewLayout('grid')}
                  title="Grid View"
                  className={`h-full px-2 rounded text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                    viewLayout === 'grid' ? 'bg-[#7C4DFF] text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('strip')}
                  title="Compact Strip View"
                  className={`h-full px-2 rounded text-[11px] font-medium transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                    viewLayout === 'strip' ? 'bg-[#7C4DFF] text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Strip</span>
                </button>
              </div>

              {/* Sync All Button */}
              <button
                type="button"
                onClick={handleApplyAll}
                title="Sync all 9 official BLS indicators to the terminal economic calendar"
                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5 border shadow-sm whitespace-nowrap shrink-0 ${
                  appliedAll
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/30'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300'
                }`}
              >
                {appliedAll ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                <span>{appliedAll ? 'Applied to Calendar' : 'Sync All Prints'}</span>
              </button>

              {/* Refresh Live BLS Feed */}
              <button
                type="button"
                onClick={() => handleRefreshBlsFeed(true)}
                disabled={isRefreshingFeed}
                title="Fetch live BLS/FRED RSS feed now"
                className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer border border-white/10 disabled:opacity-50 inline-flex items-center justify-center shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isRefreshingFeed ? 'animate-spin' : ''}`} />
              </button>

              {feedSourceState === 'custom' && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      localStorage.removeItem('trademind_bls_custom_feed_xml');
                    }
                    setFeedSourceState('live');
                    void handleRefreshBlsFeed(true);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Live Auto-Feed
                </button>
              )}

              {/* Open full modal if available */}
              {onOpenFeedModal && (
                <button
                  type="button"
                  onClick={onOpenFeedModal}
                  title="Inspect raw XML or paste new BLS feed"
                  className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer border border-white/10 text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center"
                >
                  Feed Settings
                </button>
              )}
            </>
          )}

          {/* Expand/Collapse Toggle */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse Widget' : 'Expand 9 BLS Indicators'}
            className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer border border-white/10 inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ml-auto sm:ml-0"
          >
            <span>{isExpanded ? 'Collapse' : 'Show 9 Prints'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-3">
          {/* Filter Bar & Context Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            {/* Category Filter Pills */}
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 w-full sm:w-auto">
              {[
                { id: 'ALL', label: 'All Indicators', count: feedData.indicators.length },
                { id: 'INFLATION', label: 'Inflation & Prices', count: 4 },
                { id: 'LABOR', label: 'Labor & Wages', count: 3 },
                { id: 'OUTPUT', label: 'Output & ECI', count: 2 }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id as any)}
                  className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap text-center ${
                    categoryFilter === tab.id
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label} <span className="opacity-70 text-[10px]">({tab.count})</span>
                </button>
              ))}
            </div>

            {/* Instruction callout */}
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Click any indicator card to open official BLS historical data</span>
            </div>
          </div>

          {/* LAYOUT A: Institutional Grid View */}
          {viewLayout === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredIndicators.map((ind) => {
                const isInflation = ind.name.includes('CPI') || ind.name.includes('Producer Price') || ind.name.includes('Import') || ind.name.includes('Export');
                const isLabor = ind.name.includes('Unemployment') || ind.name.includes('Payroll') || ind.name.includes('Hourly');

                const cardBorder = isInflation
                  ? 'border-rose-500/20 hover:border-rose-500/50 bg-gradient-to-b from-rose-950/20 to-black/40'
                  : isLabor
                  ? 'border-sky-500/20 hover:border-sky-500/50 bg-gradient-to-b from-sky-950/20 to-black/40'
                  : 'border-emerald-500/20 hover:border-emerald-500/50 bg-gradient-to-b from-emerald-950/20 to-black/40';

                const badgeTone = isInflation
                  ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                  : isLabor
                  ? 'text-sky-300 bg-sky-500/15 border-sky-500/30'
                  : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';

                const icon = ind.name.includes('CPI') ? (
                  <Flame className="w-4 h-4 text-rose-400" />
                ) : ind.name.includes('Unemployment') ? (
                  <Users className="w-4 h-4 text-sky-400" />
                ) : ind.name.includes('Payroll') ? (
                  <Briefcase className="w-4 h-4 text-cyan-400" />
                ) : ind.name.includes('Hourly') ? (
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                ) : ind.name.includes('Producer Price') ? (
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                ) : ind.name.includes('Productivity') ? (
                  <LineChart className="w-4 h-4 text-teal-400" />
                ) : (
                  <Globe className="w-4 h-4 text-indigo-400" />
                );

                const isApplied = appliedId === ind.id;

                return (
                  <div
                    key={ind.id}
                    className={`group relative p-3.5 rounded-xl border ${cardBorder} transition-all duration-200 hover:shadow-lg flex flex-col justify-between space-y-3`}
                    title={`${ind.seriesId || ind.name} — Click Historical Data or Release below`}
                  >
                    {/* Top Row: Icon + Title + Series ID */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {icon}
                          <span className="text-xs font-bold text-white tracking-tight truncate group-hover:text-emerald-300 transition-colors">
                            {ind.name}
                          </span>
                        </div>
                        {ind.seriesId && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 shrink-0">
                            {ind.seriesId}
                          </span>
                        )}
                      </div>

                      {ind.descriptionTitle && (
                        <p className="text-[10.5px] text-slate-400 line-clamp-2 leading-relaxed">
                          {ind.descriptionTitle}
                        </p>
                      )}
                    </div>

                    {/* Middle: Official Print + Period */}
                    <div className="pt-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={`text-base sm:text-lg font-bold font-mono tracking-tight px-2.5 py-0.5 rounded-md border ${badgeTone}`}>
                          {ind.rawText}
                        </span>
                        {ind.isPreliminary && (
                          <span className="text-[10px] font-mono font-semibold text-amber-400 uppercase tracking-wider">
                            (Preliminary)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Direct Link to Historical Data + Actions */}
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                      {ind.historicalDataUrl ? (
                        <a
                          href={ind.historicalDataUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition hover:underline"
                        >
                          <span>Historical Data</span>
                          <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                        </a>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">BLS Series</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {ind.newsReleaseUrl && (
                          <a
                            href={ind.newsReleaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[11px] text-slate-400 hover:text-white transition"
                            title="Official BLS News Release (.htm)"
                          >
                            Release
                          </a>
                        )}

                        {ind.mappedCoreId && onApplyIndicatorToEvent && (
                          <button
                            type="button"
                            onClick={(e) => handleApplySingle(ind, e)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                              isApplied
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                            }`}
                            title="Apply this exact print to terminal calendar models"
                          >
                            {isApplied ? 'Applied ✓' : 'Apply'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* LAYOUT B: Compact Strip Ticker View */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {filteredIndicators.map((ind) => {
                return (
                  <a
                    key={ind.id}
                    href={ind.historicalDataUrl || 'https://www.bls.gov/bls/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition group flex flex-col justify-between space-y-1"
                    title={`Click to view ${ind.name} historical chart at data.bls.gov`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400 truncate group-hover:text-emerald-400">
                        {ind.name.split('(')[0].trim()}
                      </span>
                      <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                    </div>
                    <div className="text-xs font-bold font-mono text-white">
                      {ind.rawText}
                    </div>
                    <div className="text-[9.5px] font-mono text-slate-500">
                      {ind.seriesId || 'BLS'}
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
