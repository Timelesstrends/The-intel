/**
 * Real-Time & 1-Day Relayed Market Price Service
 * Synchronizes live and 1-day relayed quotes from real financial feeds (COMEX Gold,
 * Nasdaq 100 Futures/Index, Dow Jones, FX Majors, Crypto) with local persistence
 * and user custom broker override support.
 */
import { apiFetch } from './api';

export interface MarketQuote {
  symbol: string;
  name: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  high?: number;
  low?: number;
  timestamp: string;
  source: 'LIVE_RELAY' | 'CACHED_RELAY' | 'CUSTOM_OVERRIDE' | 'BASE_CALIBRATED';
}

export interface MarketQuotesMap {
  [symbol: string]: MarketQuote;
}

// Calibrated 2026 realistic baseline prices (updated to COMEX/TradingView current levels)
export const CALIBRATED_2026_BASELINES: Record<string, { name: string; price: number; prevClose: number }> = {
  XAUUSD: { name: 'Gold (XAU/USD)', price: 4136.70, prevClose: 4162.30 },
  US100: { name: 'Nasdaq 100 (US100 / NQ)', price: 27115.50, prevClose: 28566.75 },
  US30: { name: 'Dow Jones (US30 / YM)', price: 52162.00, prevClose: 53503.00 },
  EURUSD: { name: 'Euro / US Dollar', price: 1.1238, prevClose: 1.1235 },
  GBPUSD: { name: 'British Pound / USD', price: 1.3470, prevClose: 1.3485 },
  USDJPY: { name: 'US Dollar / Japanese Yen', price: 158.38, prevClose: 157.95 },
  DXY: { name: 'US Dollar Index', price: 102.29, prevClose: 101.93 },
  BTCUSD: { name: 'Bitcoin / US Dollar', price: 75950.00, prevClose: 80428.00 },
  US02Y: { name: 'US 2Y Treasury Yield', price: 4.79, prevClose: 4.84 },
  US10Y: { name: 'US 10Y Treasury Yield', price: 5.27, prevClose: 5.24 },
};

const STORAGE_KEY_QUOTES = 'trademind_market_quotes_v2';
const STORAGE_KEY_OVERRIDES = 'trademind_custom_price_overrides';

// In-memory quote state
let quotesCache: MarketQuotesMap = initQuotes();
const listeners = new Set<(quotes: MarketQuotesMap) => void>();

function initQuotes(): MarketQuotesMap {
  const result: MarketQuotesMap = {};
  
  // 1. Seed with calibrated 2026 baselines
  for (const [sym, base] of Object.entries(CALIBRATED_2026_BASELINES)) {
    const chg = Number((base.price - base.prevClose).toFixed(2));
    const chgPct = Number(((chg / base.prevClose) * 100).toFixed(2));
    result[sym] = {
      symbol: sym,
      name: base.name,
      price: base.price,
      prevClose: base.prevClose,
      change: chg,
      changePct: chgPct,
      timestamp: new Date().toISOString(),
      source: 'BASE_CALIBRATED'
    };
  }

  // 2. Hydrate from localStorage if available
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_QUOTES);
      if (stored) {
        const parsed = JSON.parse(stored);
        for (const [sym, q] of Object.entries(parsed)) {
          if (q && typeof q === 'object' && typeof (q as any).price === 'number') {
            result[sym] = {
              ...(q as MarketQuote),
              source: 'CACHED_RELAY'
            };
          }
        }
      }

      // 3. Apply custom user overrides if any
      const overrides = localStorage.getItem(STORAGE_KEY_OVERRIDES);
      if (overrides) {
        const parsed = JSON.parse(overrides);
        for (const [sym, customPrice] of Object.entries(parsed)) {
          if (typeof customPrice === 'number' && customPrice > 0 && result[sym]) {
            result[sym] = {
              ...result[sym],
              price: customPrice,
              source: 'CUSTOM_OVERRIDE'
            };
          }
        }
      }
    } catch (e) {
      console.warn('[MarketPriceService] Error hydrating quotes:', e);
    }
  }

  return result;
}

function notify() {
  for (const listener of listeners) {
    try {
      listener({ ...quotesCache });
    } catch (err) {
      console.error('[MarketPriceService] Listener error:', err);
    }
  }
}

/**
 * Normalize arbitrary user/symbol strings to standard symbol keys
 */
export function normalizeSymbolKey(asset: string): string {
  const clean = asset.toUpperCase().replace(/[\s\/-]/g, '');
  if (clean.includes('XAU') || clean.includes('GOLD')) return 'XAUUSD';
  if (clean.includes('US100') || clean.includes('NAS') || clean.includes('NQ') || clean.includes('NDX')) return 'US100';
  if (clean.includes('US30') || clean.includes('DOW') || clean.includes('DJI') || clean.includes('YM')) return 'US30';
  if (clean.includes('EURUSD')) return 'EURUSD';
  if (clean.includes('GBPUSD')) return 'GBPUSD';
  if (clean.includes('USDJPY')) return 'USDJPY';
  if (clean.includes('DXY') || clean.includes('DOLLAR')) return 'DXY';
  if (clean.includes('BTC')) return 'BTCUSD';
  if (clean.includes('US02Y') || clean.includes('US2Y') || clean === '2Y' || clean.includes('2YR') || clean.includes('2YEAR')) return 'US02Y';
  if (clean.includes('US10Y') || clean.includes('US10') || clean === '10Y' || clean.includes('10YR') || clean.includes('10YEAR')) return 'US10Y';
  return clean;
}

/**
 * Synchronous getter: gets current price for any asset, guaranteed instant
 */
export function getLiveAssetPrice(asset: string): number {
  const key = normalizeSymbolKey(asset);
  if (quotesCache[key]?.price) {
    return quotesCache[key].price;
  }
  return CALIBRATED_2026_BASELINES[key]?.price || 100.0;
}

/**
 * Synchronous getter: gets full quote object
 */
export function getLiveMarketQuote(asset: string): MarketQuote {
  const key = normalizeSymbolKey(asset);
  if (quotesCache[key]) {
    return quotesCache[key];
  }
  const base = CALIBRATED_2026_BASELINES[key] || { name: asset, price: 100.0, prevClose: 100.0 };
  return {
    symbol: key,
    name: base.name,
    price: base.price,
    prevClose: base.prevClose,
    change: 0,
    changePct: 0,
    timestamp: new Date().toISOString(),
    source: 'BASE_CALIBRATED'
  };
}

/**
 * Get all current quotes map
 */
export function getAllMarketQuotes(): MarketQuotesMap {
  return { ...quotesCache };
}

/**
 * Fetch fresh relayed market quotes from backend API
 */
export async function refreshMarketQuotes(): Promise<MarketQuotesMap> {
  try {
    const res = await apiFetch(`/api/live-market-prices?_t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) {
      throw new Error(`Market quotes API returned HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.quotes && typeof data.quotes === 'object') {
      const updated: MarketQuotesMap = { ...quotesCache };
      
      // Check for user custom price overrides
      let overrides: Record<string, number> = {};
      try {
        const storedOverrides = localStorage.getItem(STORAGE_KEY_OVERRIDES);
        if (storedOverrides) overrides = JSON.parse(storedOverrides);
      } catch {}

      for (const [sym, q] of Object.entries(data.quotes)) {
        const quote = q as any;
        if (quote && typeof quote.price === 'number') {
          const isOverridden = typeof overrides[sym] === 'number';
          updated[sym] = {
            symbol: sym,
            name: quote.name || CALIBRATED_2026_BASELINES[sym]?.name || sym,
            price: isOverridden ? overrides[sym] : quote.price,
            prevClose: quote.prevClose || quote.price,
            change: quote.change ?? Number((quote.price - (quote.prevClose || quote.price)).toFixed(2)),
            changePct: quote.changePct ?? 0,
            high: quote.high,
            low: quote.low,
            timestamp: quote.timestamp || new Date().toISOString(),
            source: isOverridden ? 'CUSTOM_OVERRIDE' : 'LIVE_RELAY'
          };
        }
      }

      quotesCache = updated;
      try {
        localStorage.setItem(STORAGE_KEY_QUOTES, JSON.stringify(quotesCache));
      } catch {}

      notify();
      return quotesCache;
    }
  } catch (err) {
    console.warn('[MarketPriceService] Live refresh failed, using cached/calibrated quotes:', err);
  }
  return quotesCache;
}

/**
 * Allow trader to set a custom broker/contract price (e.g. matching TradingView or CFD quote)
 */
export function setCustomPriceOverride(asset: string, customPrice: number) {
  const key = normalizeSymbolKey(asset);
  try {
    const stored = localStorage.getItem(STORAGE_KEY_OVERRIDES);
    const overrides = stored ? JSON.parse(stored) : {};
    overrides[key] = customPrice;
    localStorage.setItem(STORAGE_KEY_OVERRIDES, JSON.stringify(overrides));
  } catch {}

  if (quotesCache[key]) {
    quotesCache[key] = {
      ...quotesCache[key],
      price: customPrice,
      source: 'CUSTOM_OVERRIDE'
    };
  } else {
    quotesCache[key] = {
      symbol: key,
      name: CALIBRATED_2026_BASELINES[key]?.name || key,
      price: customPrice,
      prevClose: customPrice,
      change: 0,
      changePct: 0,
      timestamp: new Date().toISOString(),
      source: 'CUSTOM_OVERRIDE'
    };
  }

  notify();
}

/**
 * Clear custom price override to resume automatic live/1D relayed quotes
 */
export function clearCustomPriceOverride(asset: string) {
  const key = normalizeSymbolKey(asset);
  try {
    const stored = localStorage.getItem(STORAGE_KEY_OVERRIDES);
    if (stored) {
      const overrides = JSON.parse(stored);
      delete overrides[key];
      localStorage.setItem(STORAGE_KEY_OVERRIDES, JSON.stringify(overrides));
    }
  } catch {}

  // Reset to live relay or baseline
  const base = CALIBRATED_2026_BASELINES[key];
  if (base && quotesCache[key]) {
    quotesCache[key] = {
      ...quotesCache[key],
      price: base.price,
      source: 'BASE_CALIBRATED'
    };
  }
  notify();
  // Trigger fresh refresh
  refreshMarketQuotes();
}

/**
 * Subscribe to price updates
 */
export function subscribeToMarketQuotes(listener: (quotes: MarketQuotesMap) => void): () => void {
  listeners.add(listener);
  // Send current state immediately
  listener({ ...quotesCache });
  return () => {
    listeners.delete(listener);
  };
}

// Auto-trigger refresh when module loads in browser
if (typeof window !== 'undefined') {
  setTimeout(() => {
    refreshMarketQuotes();
  }, 100);

  // Background refresh every 60 seconds
  setInterval(() => {
    refreshMarketQuotes();
  }, 60000);
}
