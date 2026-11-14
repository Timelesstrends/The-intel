import { MacroRegimeId } from '../data/macroProtocolData';

export type MacroAssetBias = 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';

export interface AssetBiasSnapshot {
  gold: MacroAssetBias;
  usd: MacroAssetBias;
  nasdaq: MacroAssetBias;
  us30: MacroAssetBias;
}

export interface SharedMacroState {
  activeRegime: MacroRegimeId;
  realYieldBps: number;
  dxyPct: number;
  us2yChangeBps: number;
  us2yRate: number;
  us10yRate: number;
  dxyPrice: number;
  goldPrice: number;
  goldPct: number;
  nasdaqPct: number;
  us30Pct: number;
  btcPct?: number;
  fedProbCut: number;
  selectedEventId: string;
  selectedEventTitle: string;
  selectedEventStatus: 'RELEASED' | 'UPCOMING';
  selectedEventSignal: 'More Hawkish' | 'More Dovish' | 'Neutral' | 'Conflicting';
  selectedEventRecommendedAction: 'Long' | 'Short' | 'Wait' | 'No Trade';
  selectedEventScore: number;
  assetBiases: AssetBiasSnapshot;
  lastUpdated: string;
}

const STORAGE_KEY = 'trademind_shared_macro_state_v1';
export const MACRO_BIAS_UPDATED_EVENT = 'trademind-macro-bias-updated';

const DEFAULT_SHARED_MACRO_STATE: SharedMacroState = {
  activeRegime: 'REFLATION',
  realYieldBps: -4,
  dxyPct: 0.35,
  us2yChangeBps: -5,
  us2yRate: 4.79,
  us10yRate: 5.27,
  dxyPrice: 102.29,
  goldPrice: 4136.7,
  goldPct: -0.62,
  nasdaqPct: -5.08,
  us30Pct: -2.51,
  btcPct: -5.57,
  fedProbCut: 44,
  selectedEventId: 'evt_ism_mfg_upcoming',
  selectedEventTitle: 'ISM Manufacturing (Oct Upcoming)',
  selectedEventStatus: 'UPCOMING',
  selectedEventSignal: 'Neutral',
  selectedEventRecommendedAction: 'Wait',
  selectedEventScore: 0,
  assetBiases: {
    gold: 'Bearish',
    usd: 'Bullish',
    nasdaq: 'Bearish',
    us30: 'Neutral'
  },
  lastUpdated: 'Live'
};

let currentState: SharedMacroState = loadInitialState();
const listeners = new Set<(state: SharedMacroState) => void>();

function loadInitialState(): SharedMacroState {
  if (typeof window === 'undefined') return { ...DEFAULT_SHARED_MACRO_STATE };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_SHARED_MACRO_STATE,
          ...parsed,
          assetBiases: {
            ...DEFAULT_SHARED_MACRO_STATE.assetBiases,
            ...(parsed.assetBiases || {})
          }
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SHARED_MACRO_STATE };
}

export function getSharedMacroState(): SharedMacroState {
  return currentState;
}

export function publishSharedMacroState(partial: Partial<SharedMacroState>): SharedMacroState {
  currentState = {
    ...currentState,
    ...partial,
    assetBiases: {
      ...currentState.assetBiases,
      ...(partial.assetBiases || {})
    }
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
    } catch {
      // ignore quota errors
    }
    window.dispatchEvent(new CustomEvent(MACRO_BIAS_UPDATED_EVENT, { detail: currentState }));
  }

  listeners.forEach((cb) => {
    try {
      cb(currentState);
    } catch (err) {
      console.error('[MacroBiasStore] Listener error:', err);
    }
  });

  return currentState;
}

export function subscribeToSharedMacroState(listener: (state: SharedMacroState) => void): () => void {
  listeners.add(listener);
  listener(currentState);

  const onStorageOrCustom = () => {
    listener(currentState);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(MACRO_BIAS_UPDATED_EVENT, onStorageOrCustom);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener(MACRO_BIAS_UPDATED_EVENT, onStorageOrCustom);
    }
  };
}

export interface UnifiedDirectionResult {
  direction: 'Buy' | 'Sell' | 'Wait';
  macroBias: 'Bullish' | 'Bearish' | 'Neutral';
  score: number;
  conviction: number;
  reason: string;
}

/**
 * Single deterministic directional resolver shared across:
 * - TradeIdeaGlanceCard (Macro Context Edge in Radar & Guard)
 * - TechnicalTerminalDashboard (Charts, Kronos Trajectory, Liquidity & Auditor)
 * - MacroProtocolWorkbench & MacroEventModal (Kronos Chart & Trade Logging)
 */
export function resolveUnifiedAssetDirection(
  rawSymbol: string,
  ctx: {
    activeRegime?: string;
    realYieldBps?: number;
    us2yChangeBps?: number;
    dxyPct?: number;
    goldPct?: number;
    nasdaqPct?: number;
    us30Pct?: number;
    btcPct?: number;
    eventGoldBias?: MacroAssetBias;
    eventUsdBias?: MacroAssetBias;
    eventNasdaqBias?: MacroAssetBias;
    eventUs30Bias?: MacroAssetBias;
    eventTitle?: string;
  }
): UnifiedDirectionResult {
  const sym = rawSymbol.toUpperCase().replace(/[\s\/-]/g, '');
  const regime = (ctx.activeRegime || 'REFLATION') as MacroRegimeId | string;
  const realYield = ctx.realYieldBps ?? -4;
  const us2yBps = ctx.us2yChangeBps ?? -5;
  const dxy = ctx.dxyPct ?? 0.35;
  const goldPct = ctx.goldPct ?? -0.62;
  const nasdaqPct = ctx.nasdaqPct ?? 0;
  const us30Pct = ctx.us30Pct ?? 0;
  const btcPct = ctx.btcPct ?? 0;

  // 1. US Treasury Yields (US02Y / US10Y) — Upward direction ("Buy") means yields rising (bonds selling)
  if (
    sym.includes('US02Y') ||
    sym.includes('US2Y') ||
    sym === '2Y' ||
    sym.includes('US10Y') ||
    sym === 'US10' ||
    sym === '10Y'
  ) {
    const is2Y = sym.includes('02') || sym.includes('2Y');
    let score = 0;

    if (ctx.eventUsdBias === 'Bullish') score += 2;
    else if (ctx.eventUsdBias === 'Bearish') score -= 2;

    if (regime === 'REFLATION') score += 2;
    else if (regime === 'STAGFLATION') score += is2Y ? 2 : 1;
    else if (regime === 'DEFLATION_RECESSION') score -= 2;
    else if (regime === 'GOLDILOCKS') score -= 1;

    const yieldDelta = is2Y ? us2yBps : realYield;
    if (yieldDelta >= 2) score += 1;
    else if (yieldDelta <= -2) score -= 1;

    if (dxy >= 0.2) score += 1;
    else if (dxy <= -0.2) score -= 1;

    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(90, 72 + score * 4),
        reason: `${regime} inflation/policy pressure pushes ${is2Y ? '2Y' : '10Y'} Treasury yields higher (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}).`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(89, 71 + Math.abs(score) * 4),
        reason: `${regime} easing / bond demand pulls ${is2Y ? '2Y' : '10Y'} yields lower (2Y Δ: ${us2yBps} bps).`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 64,
      reason: `Mixed rate expectations under ${regime}; await next CPI/NFP repricing on the curve.`
    };
  }

  // 2. Gold (XAU/USD)
  if (sym.includes('XAU') || sym.includes('GOLD')) {
    let score = 0;

    if (ctx.eventGoldBias === 'Bullish') score += 2;
    else if (ctx.eventGoldBias === 'Bearish') score -= 2;

    if (regime === 'STAGFLATION' || regime === 'DEFLATION_RECESSION') score += 2;
    else if (regime === 'GOLDILOCKS') score += 1;
    else if (regime === 'REFLATION') score -= 2;

    if (realYield <= -2) score += 1;
    else if (realYield >= 2) score -= 1;

    if (dxy <= -0.15) score += 1;
    else if (dxy >= 0.15) score -= 1;

    if (goldPct >= 0.35) score += 1;
    else if (goldPct <= -0.35) score -= 1;

    if (score >= 2 && !(ctx.eventGoldBias === 'Bearish' && dxy > 0)) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(94, 72 + score * 4),
        reason: `${regime} regime & macro drivers align Bullish for Gold (Event: ${ctx.eventGoldBias || 'Supportive'}, Real Yields: ${realYield > 0 ? `+${realYield}` : realYield} bps).`
      };
    }

    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(92, 70 + Math.abs(score) * 4),
        reason: `${regime} regime & hawkish/USD pressure weigh on Gold (Event: ${ctx.eventGoldBias || 'Bearish'}, DXY: ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}, XAU: ${goldPct >= 0 ? `+${goldPct}%` : `${goldPct}%`}).`
      };
    }

    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 64,
      reason: `Mixed cross-currents: Regime is ${regime} with 10Y Real Yields (${realYield > 0 ? `+${realYield}` : realYield} bps) vs DXY (${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}). Wait for breakout confirmation.`
    };
  }

  // 3. Bitcoin (BTC/USD) — must come BEFORE generic USD checks!
  if (sym.includes('BTC')) {
    let score = 0;

    if (regime === 'GOLDILOCKS') score += 2;
    else if (regime === 'STAGFLATION' || regime === 'DEFLATION_RECESSION') score -= 2;
    else if (regime === 'REFLATION') score -= 1;

    if (ctx.eventNasdaqBias === 'Bullish') score += 1;
    else if (ctx.eventNasdaqBias === 'Bearish') score -= 1;

    if (ctx.eventUsdBias === 'Bullish') score -= 1;
    else if (ctx.eventUsdBias === 'Bearish') score += 1;

    if (realYield <= -2) score += 1;
    else if (realYield >= 2) score -= 1;

    if (dxy <= -0.2) score += 1;
    else if (dxy >= 0.2) score -= 1;

    if (btcPct >= 1.5) score += 1;
    else if (btcPct <= -1.5) score -= 1;

    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(89, 70 + score * 4),
        reason: `${regime} liquidity backdrop & softer USD (DXY ${dxy}%) support Bitcoin risk expansion.`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(88, 70 + Math.abs(score) * 4),
        reason: `Restrictive liquidity under ${regime} & firmer USD (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}) pressure high-beta crypto.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 65,
      reason: `Liquidity cross-currents under ${regime} (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}); wait for 4H breakout confirmation on BTC.`
    };
  }

  // 4. EUR/USD & GBP/USD (XXX/USD — inverse to DXY & US yield strength)
  if (sym.includes('EUR') || sym.includes('GBP')) {
    const pairLabel = sym.includes('GBP') ? 'GBP/USD' : 'EUR/USD';
    let score = 0;

    if (ctx.eventUsdBias === 'Bullish') score -= 2;
    else if (ctx.eventUsdBias === 'Bearish') score += 2;

    if (dxy >= 0.1) score -= 2;
    else if (dxy <= -0.1) score += 2;

    if (regime === 'REFLATION') score -= 1;
    else if (regime === 'GOLDILOCKS') score += 1;

    if (realYield >= 2) score -= 1;
    else if (realYield <= -2) score += 1;

    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(90, 74 + Math.abs(score) * 3),
        reason: `USD momentum (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}) & ${regime} rate differentials suppress ${pairLabel}.`
      };
    }
    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(89, 74 + score * 3),
        reason: `Softening USD carry (DXY ${dxy}%) & easing real yields lift ${pairLabel}.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 65,
      reason: `Range-bound G10 yield differential for ${pairLabel} under ${regime}.`
    };
  }

  // 5. USD/JPY (USD/XXX — positively correlated with DXY, US yields, & carry appetite)
  if (sym.includes('JPY')) {
    let score = 0;

    if (ctx.eventUsdBias === 'Bullish') score += 2;
    else if (ctx.eventUsdBias === 'Bearish') score -= 2;

    if (dxy >= 0.1) score += 2;
    else if (dxy <= -0.1) score -= 2;

    if (regime === 'REFLATION') score += 1;
    else if (regime === 'DEFLATION_RECESSION') score -= 2;

    if (us2yBps >= 3 || realYield >= 2) score += 1;
    else if (us2yBps <= -3 || realYield <= -2) score -= 1;

    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(90, 74 + score * 3),
        reason: `Firm USD (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}) & ${regime} US-JP rate differential support USD/JPY carry longs.`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(89, 74 + Math.abs(score) * 3),
        reason: `Falling US yields (${us2yBps} bps 2Y) & softer DXY (${dxy}%) unwind USD/JPY carry exposure.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 65,
      reason: `USD/JPY hovering near policy spread equilibrium; watch 2Y yield & BOJ intervention bands.`
    };
  }

  // 6. Nasdaq 100 (US100 / NASDAQ / NQ / NDX)
  if (sym.includes('NAS') || sym.includes('US100') || sym.includes('NQ') || sym.includes('NDX')) {
    let score = 0;
    if (ctx.eventNasdaqBias === 'Bullish') score += 2;
    else if (ctx.eventNasdaqBias === 'Bearish') score -= 2;

    if (regime === 'GOLDILOCKS') score += 2;
    else if (regime === 'STAGFLATION' || regime === 'REFLATION' || regime === 'DEFLATION_RECESSION') score -= 1;

    if (realYield <= -2) score += 1;
    else if (realYield >= 3) score -= 2;

    if (nasdaqPct >= 0.5) score += 1;
    else if (nasdaqPct <= -0.5) score -= 1;

    if (score >= 2 && !(ctx.eventNasdaqBias === 'Bearish' && dxy > 0)) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(92, 74 + score * 4),
        reason: `Lower real discount rates (${realYield} bps) and ${regime} flows support tech duration multiples.`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(90, 72 + Math.abs(score) * 4),
        reason: `Restrictive rates under ${regime} (${ctx.eventNasdaqBias || 'Bearish'} bias) compress high-duration tech valuations.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 66,
      reason: `Equities balancing ${regime} discount-rate pressure against selective tech momentum.`
    };
  }

  // 7. Dow Jones (US30 / DOW / DJI)
  if (sym.includes('US30') || sym.includes('DOW') || sym.includes('DJI')) {
    let score = 0;
    if (ctx.eventUs30Bias === 'Bullish') score += 2;
    else if (ctx.eventUs30Bias === 'Bearish') score -= 2;

    if (regime === 'GOLDILOCKS') score += 2;
    else if (regime === 'STAGFLATION' || regime === 'DEFLATION_RECESSION') score -= 2;
    else if (regime === 'REFLATION' && realYield >= 2 && dxy >= 0.25) score -= 1;

    if (us30Pct >= 0.5) score += 1;
    else if (us30Pct <= -0.5) score -= 1;

    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(88, 74 + score * 3),
        reason: `Resilient cyclical activity under ${regime} supports Dow industrials.`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(86, 72 + Math.abs(score) * 3),
        reason: `${regime} financial tightening pressures cyclical margins and industrial demand.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 65,
      reason: `Mixed cyclical breadth under ${regime}; wait for session VWAP resolution on US30.`
    };
  }

  // 8. DXY (Dollar Index) — exact DXY / Dollar check AFTER all USD-quoted pairs
  if (sym.includes('DXY') || sym === 'USD' || sym.includes('DOLLAR')) {
    let score = 0;
    if (ctx.eventUsdBias === 'Bullish') score += 2;
    else if (ctx.eventUsdBias === 'Bearish') score -= 2;

    if (dxy >= 0.1) score += 1;
    else if (dxy <= -0.1) score -= 1;

    if (regime === 'REFLATION') score += 1;
    else if (regime === 'GOLDILOCKS') score -= 1;

    if (us2yBps >= 3) score += 1;
    else if (us2yBps <= -3) score -= 1;

    if (score >= 2) {
      return {
        direction: 'Buy',
        macroBias: 'Bullish',
        score,
        conviction: Math.min(90, 74 + score * 3),
        reason: `${regime} rate expectations & positive USD flow (DXY ${dxy >= 0 ? `+${dxy}%` : `${dxy}%`}) favor DXY.`
      };
    }
    if (score <= -2) {
      return {
        direction: 'Sell',
        macroBias: 'Bearish',
        score,
        conviction: Math.min(88, 72 + Math.abs(score) * 3),
        reason: `Dovish repricing & softening yield spread weigh on USD yield carry.`
      };
    }
    return {
      direction: 'Wait',
      macroBias: 'Neutral',
      score,
      conviction: 64,
      reason: `Balanced USD order flow ahead of next macro print.`
    };
  }

  return {
    direction: 'Wait',
    macroBias: 'Neutral',
    score: 0,
    conviction: 65,
    reason: `Awaiting clearer macro catalyst confirmation.`
  };
}
