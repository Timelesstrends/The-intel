import React, { useState, useMemo } from 'react';
import {
  X,
  ExternalLink,
  Check,
  RefreshCw,
  Rss,
  CheckCircle2,
  Landmark,
  FileCode,
  ArrowRight,
  TrendingUp,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import {
  parseBlsRssFeedXml,
  getSavedBlsFeedXml,
  saveBlsFeedXml,
  resetBlsFeedXml,
  BlsIndicatorRecord,
  OFFICIAL_BLS_FEED_XML
} from '../../lib/blsRssService';
import { apiFetch } from '../../lib/api';

interface BlsRssFeedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyIndicatorToEvent?: (mappedCoreId: string, value: number, rawText: string) => void;
  onApplyAllIndicators?: (records: BlsIndicatorRecord[], silent?: boolean) => void;
}

export const BlsRssFeedModal: React.FC<BlsRssFeedModalProps> = ({
  isOpen,
  onClose,
  onApplyIndicatorToEvent,
  onApplyAllIndicators
}) => {
  const [feedXml, setFeedXml] = useState<string>(getSavedBlsFeedXml());
  const [isEditingXml, setIsEditingXml] = useState<boolean>(false);
  const [customXmlInput, setCustomXmlInput] = useState<string>(feedXml);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [appliedAll, setAppliedAll] = useState<boolean>(false);
  const [isSyncingLive, setIsSyncingLive] = useState<boolean>(false);
  const [feedMode, setFeedMode] = useState<'live' | 'snapshot' | 'custom'>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('trademind_bls_custom_feed_xml')) {
      return 'custom';
    }
    return 'snapshot';
  });

  const fetchLiveFeed = async (force = true) => {
    setIsSyncingLive(true);
    try {
      const res = await apiFetch(`/api/bls-latest-feed?${force ? 'force=true&' : ''}_t=${Date.now()}`, {
        cache: 'no-store'
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.rawXml && typeof data.rawXml === 'string') {
          setFeedXml(data.rawXml);
          setCustomXmlInput(data.rawXml);
          setFeedMode(data.isCachedFallback ? 'snapshot' : 'live');
          const parsed = parseBlsRssFeedXml(data.rawXml);
          if (!data.isCachedFallback && parsed.indicators.length > 0) {
            onApplyAllIndicators?.(parsed.indicators, true);
          }
        }
      }
    } catch {
      // Retain existing XML silently
    } finally {
      setIsSyncingLive(false);
    }
  };

  React.useEffect(() => {
    if (isOpen && feedMode !== 'custom') {
      void fetchLiveFeed(false);
    }
  }, [isOpen, feedMode]);

  const feedData = useMemo(() => {
    return parseBlsRssFeedXml(feedXml);
  }, [feedXml]);

  if (!isOpen) return null;

  const handleApplySingle = (indicator: BlsIndicatorRecord) => {
    if (!indicator.mappedCoreId || indicator.valueNum === null) return;
    if (onApplyIndicatorToEvent) {
      onApplyIndicatorToEvent(indicator.mappedCoreId, indicator.valueNum, indicator.rawText);
    }
    setAppliedIds((prev) => new Set(prev).add(indicator.id));
    setTimeout(() => {
      setAppliedIds((prev) => {
        const next = new Set(prev);
        next.delete(indicator.id);
        return next;
      });
    }, 2500);
  };

  const handleApplyAll = () => {
    if (onApplyAllIndicators) {
      onApplyAllIndicators(feedData.indicators);
    } else if (onApplyIndicatorToEvent) {
      feedData.indicators.forEach((ind) => {
        if (ind.mappedCoreId && ind.valueNum !== null) {
          onApplyIndicatorToEvent(ind.mappedCoreId, ind.valueNum, ind.rawText);
        }
      });
    }
    setAppliedAll(true);
    setTimeout(() => setAppliedAll(false), 3000);
  };

  const handleSaveCustomXml = () => {
    if (!customXmlInput.trim()) return;
    saveBlsFeedXml(customXmlInput);
    setFeedXml(customXmlInput);
    setFeedMode('custom');
    setIsEditingXml(false);
  };

  const handleResetXml = () => {
    const defaultXml = resetBlsFeedXml();
    setFeedXml(defaultXml);
    setCustomXmlInput(defaultXml);
    setFeedMode('live');
    setIsEditingXml(false);
    void fetchLiveFeed(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/80 backdrop-blur-md animate-fade-in font-sans">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-[#0A0E17] text-slate-100 border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-5 border-b border-white/10 bg-gradient-to-r from-emerald-950/40 via-transparent to-sky-950/30 shrink-0">
          <div className="flex items-start justify-between gap-2.5 min-w-0 flex-1">
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
                <Landmark className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
                  <span className="uppercase text-emerald-300 font-bold">
                    {feedMode === 'live'
                      ? 'Live BLS Auto-Feed'
                      : feedMode === 'custom'
                      ? 'Custom XML Override'
                      : 'Verified BLS Snapshot'}
                  </span>
                  <span className="text-white/25">·</span>
                  <span className="text-slate-400 truncate">{feedData.pubDate}</span>
                </div>
                <h2 className="text-sm sm:text-lg font-bold text-white tracking-tight mt-0.5 break-words">
                  U.S. Bureau of Labor Statistics (BLS)
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close BLS modal"
              className="sm:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                if (feedMode === 'custom') {
                  resetBlsFeedXml();
                  setFeedMode('live');
                }
                void fetchLiveFeed(true);
              }}
              disabled={isSyncingLive}
              className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncingLive ? 'animate-spin' : ''}`} />
              <span>{isSyncingLive ? 'Fetching...' : 'Live Sync'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditingXml(!isEditingXml)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                isEditingXml
                  ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>{isEditingXml ? 'Close XML' : 'XML Override'}</span>
            </button>

            <button
              type="button"
              onClick={handleApplyAll}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md ${
                appliedAll
                  ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:opacity-95'
              }`}
            >
              {appliedAll ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{appliedAll ? 'Applied!' : 'Sync to Calendar'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close BLS modal"
              className="hidden sm:inline-flex p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Why this feed is helpful banner */}
        <div className="px-4 sm:px-5 py-3 bg-emerald-500/[0.06] border-b border-emerald-500/20 flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-slate-300 leading-relaxed space-y-0.5">
            <p className="font-semibold text-emerald-300">
              Why this RSS Feed is high-value for TradeMind:
            </p>
            <p className="text-[11px] text-slate-400">
              This is the official, un-interpolated release stream published directly by the <strong>U.S. Bureau of Labor Statistics</strong> at the exact second the embargo lifts (08:30:00 AM EDT). It supplies primary first-party prints for <strong>CPI, Nonfarm Payrolls, Unemployment Rate, Hourly Earnings, and PPI</strong> without third-party scraping delay or bot blocks.
            </p>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* XML Editor Drawer (if opened) */}
          {isEditingXml && (
            <div className="p-4 rounded-xl bg-black/60 border border-purple-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Rss className="w-3.5 h-3.5" />
                  <span>Raw BLS RSS 2.0 XML Payload</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetXml}
                    className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Reset to Default
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCustomXml}
                    className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Save & Parse XML
                  </button>
                </div>
              </div>
              <textarea
                value={customXmlInput}
                onChange={(e) => setCustomXmlInput(e.target.value)}
                rows={8}
                className="w-full p-3 rounded-lg bg-[#05080E] border border-white/10 text-slate-300 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-purple-400"
                placeholder="Paste BLS RSS XML here..."
              />
            </div>
          )}

          {/* Indicators Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {feedData.indicators.map((ind) => {
              const isApplied = appliedIds.has(ind.id);
              const isInflation = ind.name.includes('CPI') || ind.name.includes('Producer Price') || ind.name.includes('Import') || ind.name.includes('Export');
              const isLabor = ind.name.includes('Unemployment') || ind.name.includes('Payroll') || ind.name.includes('Hourly') || ind.name.includes('Employment Cost');

              const cardTone = isInflation
                ? 'border-rose-500/20 hover:border-rose-500/40 bg-rose-950/10'
                : isLabor
                ? 'border-sky-500/20 hover:border-sky-500/40 bg-sky-950/10'
                : 'border-emerald-500/20 hover:border-emerald-500/40 bg-emerald-950/10';

              const badgeTone = isInflation
                ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                : isLabor
                ? 'text-sky-300 bg-sky-500/15 border-sky-500/30'
                : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';

              return (
                <div
                  key={ind.id}
                  className={`p-3.5 rounded-xl border ${cardTone} transition flex flex-col justify-between space-y-3`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-white tracking-tight line-clamp-1">
                        {ind.name}
                      </span>
                      {ind.seriesId && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                          {ind.seriesId}
                        </span>
                      )}
                    </div>

                    {ind.descriptionTitle && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {ind.descriptionTitle}
                      </p>
                    )}

                    {/* Official Release Print */}
                    <div className="pt-1">
                      <div className="text-[10px] font-mono uppercase text-slate-500 tracking-wider">
                        Official BLS Print:
                      </div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className={`text-base font-bold font-mono px-2 py-0.5 rounded border ${badgeTone}`}>
                          {ind.rawText}
                        </span>
                        {ind.isPreliminary && (
                          <span className="text-[10px] text-amber-400 font-mono uppercase">
                            (Preliminary)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Links */}
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {ind.newsReleaseUrl && (
                        <a
                          href={ind.newsReleaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-slate-400 hover:text-emerald-400 transition flex items-center gap-0.5"
                          title="Official BLS News Release"
                        >
                          <span>Release</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {ind.historicalDataUrl && (
                        <a
                          href={ind.historicalDataUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-slate-400 hover:text-sky-400 transition flex items-center gap-0.5"
                          title="BLS Historical Data Series"
                        >
                          <span>History</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplySingle(ind)}
                      disabled={!ind.mappedCoreId || isApplied}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 ${
                        isApplied
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 disabled:opacity-40'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Applied</span>
                        </>
                      ) : (
                        <>
                          <span>Apply</span>
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-white/10 bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">Channel: {feedData.title} · Source: BLS / FRED Automated Feed</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition cursor-pointer self-end sm:self-auto shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
