import React, { memo, useState } from 'react';
import { RefreshCw, ExternalLink, Maximize2, Minimize2 } from 'lucide-react';

interface TradingViewWidgetProps {
  symbol: string;
  interval?: '1' | '5' | '15' | '60' | '240' | 'D';
  theme?: 'dark' | 'light';
  height?: number | string;
}

// Convert internal ticker symbol to standard TradingView ticker
export function mapToTradingViewSymbol(symbol: string): string {
  const s = symbol.toUpperCase();
  if (s.includes('US02Y') || s.includes('2Y') || s.includes('US2Y')) return 'TVC:US02Y';
  if (s.includes('US10Y') || s.includes('10Y') || s.includes('US10')) return 'TVC:US10Y';
  if (s.includes('XAU') || s.includes('GOLD')) return 'TVC:GOLD';
  if (s.includes('US100') || s.includes('NAS') || s.includes('NQ') || s.includes('NDX')) return 'NASDAQ:NDX';
  if (s.includes('US30') || s.includes('DOW') || s.includes('YM') || s.includes('DJI')) return 'DJ:DJI';
  if (s.includes('EUR')) return 'FX:EURUSD';
  if (s.includes('GBP')) return 'FX:GBPUSD';
  if (s.includes('JPY')) return 'FX:USDJPY';
  if (s.includes('DXY') || s.includes('DOLLAR')) return 'TVC:DXY';
  if (s.includes('BTC')) return 'BINANCE:BTCUSDT';
  return symbol;
}

export const TradingViewWidget: React.FC<TradingViewWidgetProps> = memo(({
  symbol,
  interval = '15',
  theme = 'dark',
  height
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const tvSymbol = mapToTradingViewSymbol(symbol);
  const isLight = theme === 'light';
  const toolbarBg = isLight ? 'F8FAFC' : '0B0E14';

  // Build the TradingView embed URL with custom studies and dark/light theme
  const widgetUrl = `https://s.tradingview.com/widgetembed/?frameElementId=tradingview_embed_${tvSymbol}&symbol=${encodeURIComponent(
    tvSymbol
  )}&interval=${interval}&hidesidetoolbar=0&symboledit=1&saveimage=0&toolbarbg=${toolbarBg}&theme=${theme}&style=1&timezone=Etc%2FUTC&studies=%5B%22STD%3BVWAP%22%5D&locale=en&utm_source=trademind&utm_medium=widget`;

  const containerHeightClass = height
    ? typeof height === 'number'
      ? `${height}px`
      : height
    : isExpanded
    ? 'h-[640px]'
    : 'h-[480px] sm:h-[540px]';

  return (
    <div className={`w-full relative rounded-xl overflow-hidden shadow-2xl flex flex-col border ${
      isLight ? 'bg-white border-slate-200' : 'bg-[#0B0E14] border-white/10'
    }`}>
      {/* Top Controls Overlay Strip */}
      <div className={`h-7 px-3 border-b flex items-center justify-between text-[11px] font-mono select-none ${
        isLight ? 'bg-slate-100 border-slate-200 text-slate-600' : 'bg-[#0B0E14] border-white/10 text-slate-400'
      }`}>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{tvSymbol}</span>
          <span className="text-slate-400">•</span>
          <span className="text-sky-500 font-semibold">{interval}m</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="p-1 hover:text-white transition cursor-pointer"
            title="Reload TradingView Chart"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:text-white transition cursor-pointer"
            title={isExpanded ? 'Contract Chart' : 'Expand Chart'}
          >
            {isExpanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
          <a
            href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSymbol)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 hover:text-sky-300 transition cursor-pointer"
            title="Open Full Chart on TradingView.com"
          >
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Main Chart Frame Container */}
      <div
        className={`w-full relative ${isLight ? 'bg-white' : 'bg-[#0B0E14]'}`}
        style={{
          height: typeof containerHeightClass === 'string' && containerHeightClass.includes('px')
            ? containerHeightClass
            : undefined
        }}
      >
        <div className={`w-full ${typeof containerHeightClass === 'string' && !containerHeightClass.includes('px') ? containerHeightClass : 'h-[480px] sm:h-[540px]'}`}>
          {isLoading && (
            <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 ${
              isLight ? 'bg-slate-50 text-slate-700' : 'bg-[#0B0E14] text-slate-400'
            }`}>
              <RefreshCw className="w-5 h-5 text-sky-500 animate-spin" />
              <span className="text-xs font-mono">Loading TradingView {tvSymbol}...</span>
            </div>
          )}

          <iframe
            key={`${tvSymbol}-${interval}-${theme}-${reloadKey}`}
            id={`tv-iframe-${tvSymbol}`}
            title={`TradingView Chart ${tvSymbol}`}
            src={widgetUrl}
            className="w-full h-full block border-0 m-0 p-0"
            style={{
              width: '100%',
              height: '100%',
              minHeight: isExpanded ? '640px' : '480px',
              border: 'none',
              display: 'block'
            }}
            onLoad={() => setIsLoading(false)}
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
});
