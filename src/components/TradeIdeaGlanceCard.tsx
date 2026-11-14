import React, { useState, useMemo, useEffect } from 'react';
import { 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  Shield, 
  Clock, 
  Target, 
  AlertCircle, 
  ChevronRight, 
  Plus, 
  Sparkles,
  Sliders,
  CheckCircle2,
  BookOpen,
  Compass,
  Layers,
  ChevronDown,
  ChevronUp,
  Activity,
  RefreshCw
} from 'lucide-react';
import { KronosRiskAuditor } from './KronosRiskAuditorModal';
import { KronosTrajectoryCanvas } from './KronosTrajectoryCanvas';
import { MacroAiTradeAuditorModal } from './macro/MacroAiTradeAuditorModal';
import { getAssetBasePrice } from '../lib/kronosService';
import { 
  getLiveMarketQuote,
  refreshMarketQuotes,
  setCustomPriceOverride,
  clearCustomPriceOverride,
  subscribeToMarketQuotes
} from '../lib/marketPriceService';
import { resolveUnifiedAssetDirection } from '../lib/macroBiasStore';

export interface TradeIdeaSetup {
  symbol: string;
  displayName: string;
  assetClass: 'Index' | 'Commodity' | 'Forex' | 'Crypto';
  direction: 'Buy' | 'Sell' | 'Wait';
  conviction: number; // 0 - 100
  timeHorizon: string;
  headlineThesis: string;
  situationContext: string; // The situational market environment & regime driver
  structuralPattern: string; // Price structure context (e.g. liquidity sweep, VWAP reclaim)
  invalidationContext: string; // Structural condition that invalidates the trade (no static broker prices)
  targetObjective: string; // Structural target context (e.g. opposing liquidity pool, prior day value area)
  timingAndRisk: string; // Risk sizing and execution window
  psychologicalDirective: string; // Tactical mental discipline rule
}

const PRESET_IDEAS: TradeIdeaSetup[] = [
  {
    symbol: 'NASDAQ',
    displayName: 'NASDAQ 100 (NQ)',
    assetClass: 'Index',
    direction: 'Buy',
    conviction: 88,
    timeHorizon: 'Intraday NY Session',
    headlineThesis: 'Growth Tech Multiple Expansion on Falling Real Yields',
    situationContext: '10-Year U.S. Real Yields declining (-4 bps) following deceleration in Average Hourly Earnings. Lower discount rates create strong institutional duration tailwinds for mega-cap tech.',
    structuralPattern: 'Session low liquidity sweep during NY pre-market, followed by a confirmed 5-minute Market Structure Shift (MSS) reclaiming session VWAP.',
    invalidationContext: 'Violating the session swing low or failing to sustain acceptance above session VWAP immediately invalidates the long thesis.',
    targetObjective: 'Expansion toward buy-side liquidity resting at previous day high & upper value area balance.',
    timingAndRisk: '09:45 – 11:30 EDT | Max 1.0% Equity. Scale down to 0.5% if initiating prior to opening bell volatility settling.',
    psychologicalDirective: 'Patience required: Do not chase extended green bars at the 09:30 open. Wait for the liquidity sweep and confirmed higher-low retest.'
  },
  {
    symbol: 'XAUUSD',
    displayName: 'Gold (XAU/USD)',
    assetClass: 'Commodity',
    direction: 'Wait',
    conviction: 72,
    timeHorizon: 'Range Consolidation',
    headlineThesis: 'DXY Rebound Pressure vs. Long-Term Lower Rate Support',
    situationContext: 'Two-way conflicting order flow: Fed speakers emphasizing gradual rate cuts support the Dollar Index (DXY), while ongoing central bank reserve accumulation and geopolitical hedging protect the downside.',
    structuralPattern: 'Multi-session range consolidation without directional commitment. Price oscillating between session balance boundaries with contracting volume.',
    invalidationContext: 'Remain completely hands-off inside mid-range equilibrium. Setup only activates upon confirmed structural breakout and retest of session extremes.',
    targetObjective: 'Mean-reversion targeting internal session Point of Control (POC) and opposing range boundaries only.',
    timingAndRisk: 'London / NY overlap (08:00 – 11:00 EDT) only | Max 0.75% Equity. Spread widens during turnovers; avoid oversized leverage.',
    psychologicalDirective: 'Do not force trades in tight consolidation. Accepting "No Trade" as an active institutional position preserves capital for A+ setups.'
  },
  {
    symbol: 'EURUSD',
    displayName: 'EUR/USD',
    assetClass: 'Forex',
    direction: 'Sell',
    conviction: 81,
    timeHorizon: 'Session Trend Continuation',
    headlineThesis: 'Transatlantic Yield Divergence Favors U.S. Dollar',
    situationContext: 'Widening 2-year yield spread between U.S. Treasuries and German Bunds continues to suppress euro rallies against persistent USD strength.',
    structuralPattern: 'Lower-high structural rejection at European session high, followed by structural breakdown below the London opening balance.',
    invalidationContext: 'Sustained 1-hour candle acceptance above session high and European resistance invalidates bearish continuation.',
    targetObjective: 'Expansion toward weekly value area low and prior week sell-side liquidity pool.',
    timingAndRisk: 'London continuation into NY morning overlap (07:00 – 11:30 EDT) | Max 1.0% Equity with trailing stop armed at 1.5R in profit.',
    psychologicalDirective: 'Respect the trend: Resist the cognitive urge to "catch falling knives" or pick counter-trend bottoms.'
  },
  {
    symbol: 'US30',
    displayName: 'Dow Jones (US30)',
    assetClass: 'Index',
    direction: 'Buy',
    conviction: 79,
    timeHorizon: 'Intraday NY Session',
    headlineThesis: 'Soft Landing Reflation Narrative Supports Cyclicals',
    situationContext: 'Resilient retail consumption and stabilizing manufacturing prints fuel rotation out of cash and defensive instruments into industrials and cyclical equities.',
    structuralPattern: 'Opening pullback holding above session Volume Weighted Average Price (VWAP) with expanding positive cumulative volume delta.',
    invalidationContext: 'Loss of session VWAP support and structural close below pre-market consolidation low invalidates the long thesis.',
    targetObjective: 'Push into buy-side liquidity resting at all-time high resistance balance.',
    timingAndRisk: '09:45 – 11:45 EDT (Peak NYSE execution volume) | Max 1.0% Account Equity with strict slippage tolerance.',
    psychologicalDirective: 'Never chase opening gap moves. If the opening 30-minute bar is an outside engulfing candle, cancel pending limit orders.'
  },
  {
    symbol: 'GBPUSD',
    displayName: 'GBP/USD',
    assetClass: 'Forex',
    direction: 'Sell',
    conviction: 80,
    timeHorizon: 'London / NY Overlap',
    headlineThesis: 'U.S. Rate Carry & DXY Strength Suppress Sterling',
    situationContext: 'Firm U.S. front-end Treasury yields and resilient DXY bid keep GBP/USD rallies capped under London supply blocks.',
    structuralPattern: 'Sweep of Asian/London session highs followed by a bearish Market Structure Shift and displacement below VWAP.',
    invalidationContext: 'Sustained 1-hour close back above London high and DXY weakness below -0.20% invalidates bearish continuation.',
    targetObjective: 'Expansion toward prior day Sell-Side Liquidity (SSL) lows and weekly discount demand.',
    timingAndRisk: 'London / NY overlap (07:30 – 11:00 EDT) | Max 1.0% Equity; trim risk around UK/US tier-1 prints.',
    psychologicalDirective: 'Avoid premature bottom-picking in Cable; wait for confirmed structural displacement rather than anticipating reversals.'
  },
  {
    symbol: 'USDJPY',
    displayName: 'USD/JPY',
    assetClass: 'Forex',
    direction: 'Buy',
    conviction: 82,
    timeHorizon: 'Session Carry Continuation',
    headlineThesis: 'US-Japan Yield Spread Expansion Fuels Carry Demand',
    situationContext: 'Elevated U.S. 2Y/10Y Treasury yields alongside firm DXY momentum sustain institutional carry inflows into USD/JPY.',
    structuralPattern: 'London/NY pullback holding above session VWAP and rebounding from unmitigated 15m Bullish FVG support.',
    invalidationContext: 'Sharp US 2Y yield drop (< -4 bps) or sustained 1H close below session VWAP invalidates carry longs.',
    targetObjective: 'Continuation toward overhead Buy-Side Liquidity (BSL) highs and round-number resistance.',
    timingAndRisk: 'Tokyo fix & NY morning rates session (08:00 – 11:30 EDT) | Max 1.0% Equity; respect sharp intervention wicks.',
    psychologicalDirective: 'Size sensibly against Japanese MOF verbal intervention headlines; never widen stops if yields break down.'
  },
  {
    symbol: 'DXY',
    displayName: 'Dollar Index (DXY)',
    assetClass: 'Forex',
    direction: 'Buy',
    conviction: 81,
    timeHorizon: 'Macro Rates Driver',
    headlineThesis: 'Hawkish Policy Pricing & Sticky Inflation Anchor USD',
    situationContext: 'Reflationary inflation risks and firm 2Y Treasury yields underpin broad Dollar Index accumulation across G10 crosses.',
    structuralPattern: 'Higher-low consolidation reclaiming session VWAP with rising yield-differential confirmation.',
    invalidationContext: 'Dovish yield repricing (-5 bps on 2Y) and structural break below session SSL lows invalidate the long bias.',
    targetObjective: 'Push toward prior week Buy-Side Liquidity (BSL) highs and upper fair value balance.',
    timingAndRisk: 'Post-news confirmation wave (08:35 – 11:30 EDT) | Benchmark confirmation index for FX/Gold allocation.',
    psychologicalDirective: 'Use DXY as your macro compass: avoid fighting its confirmed 15m/1H trend across EURUSD, GBPUSD, and XAUUSD.'
  },
  {
    symbol: 'BTCUSD',
    displayName: 'Bitcoin (BTC/USD)',
    assetClass: 'Crypto',
    direction: 'Buy',
    conviction: 75,
    timeHorizon: 'Multi-Day Hold',
    headlineThesis: 'Global Liquidity Cycle & Institutional Inflow Tailwinds',
    situationContext: 'Global M2 liquidity expansion and institutional ETF net inflows absorb secondary spot supply, creating structural support above multi-week moving averages.',
    structuralPattern: 'Higher-timeframe bull flag consolidation holding above 4-hour swing lows with declining sell volume.',
    invalidationContext: 'Confirmed 4-hour candle close below the flag support base invalidates continuation and triggers defensive capital preservation.',
    targetObjective: 'Structural expansion into upper psychological barrier and prior swing high liquidity.',
    timingAndRisk: 'Continuous 24/7 (Focus on London/NY cash sessions) | Max 1.5% Equity on spot or maximum 2x leverage.',
    psychologicalDirective: 'Filter out intraday lower-timeframe noise and high-volatility wicks. Judge invalidation only on 4-hour candle closes.'
  }
];

export interface LiveMarketContext {
  activeRegime?: string;
  realYieldBps?: number;
  dxyPct?: number;
  us2yChangeBps?: number;
  us2yRate?: number;
  us10yRate?: number;
  dxyPrice?: number;
  goldPct?: number;
  nasdaqPct?: number;
  us30Pct?: number;
  btcPct?: number;
  fedProbCut?: number;
  eventGoldBias?: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
  eventUsdBias?: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
  eventNasdaqBias?: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
  eventUs30Bias?: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
  eventTitle?: string;
  lastUpdated?: string;
}

export function resolveDynamicIdea(base: TradeIdeaSetup, live?: LiveMarketContext): TradeIdeaSetup {
  if (!live) return base;

  const regime = live.activeRegime || 'REFLATION';
  const verdict = resolveUnifiedAssetDirection(base.symbol, live);
  const eventNote = live.eventTitle ? ` Active Catalyst: ${live.eventTitle}.` : '';
  const sym = base.symbol;

  if (sym === 'XAUUSD') {
    if (verdict.direction === 'Buy') {
      return {
        ...base,
        direction: 'Buy',
        conviction: verdict.conviction,
        timeHorizon: 'London / NY Overlap Session',
        headlineThesis: 'Gold Upside Expansion on Softening Real Yields & Dovish Macro Flow',
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Asian/London session low liquidity sweep (SSL) followed by 5m/15m Market Structure Shift (MSS) reclaiming session VWAP with positive delta.',
        invalidationContext: 'Sustained 15m candle close below the session SSL sweep low or aggressive spike in 10Y real yields above +5 bps invalidates the long thesis.',
        targetObjective: 'Expansion toward buy-side liquidity (BSL) resting at previous session/week highs.',
        timingAndRisk: 'London / NY overlap (08:00 – 11:30 EDT) | Max 1.0% Equity with trailing stop armed at 1.5R in profit.',
        psychologicalDirective: 'Patience on the pullback: Enter on discount retracements into 15m Bullish Fair Value Gaps rather than chasing extended green candles.'
      };
    }

    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'Intraday Bearish Trend / Distribution',
        headlineThesis: `Gold Bearish Setup — ${regime} & USD/Yield Friction Pressures Bullion`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Sweep & rejection of Buy-Side Liquidity (BSL) at session highs followed by a bearish Market Structure Shift (MSS) and Premium Bearish FVG retest below VWAP.',
        invalidationContext: 'Sustained 15m/1h candle acceptance back above the bearish MSS swing high / BSL pool and weakening DXY (< -0.2%) invalidates the short thesis.',
        targetObjective: 'Bearish expansion toward resting Sell-Side Liquidity (SSL) lows and institutional discount demand order blocks.',
        timingAndRisk: 'NY session / post-catalyst repricing | Max 0.75% Equity with stop anchored outside 15m Kronos noise band.',
        psychologicalDirective: 'Do not catch falling knives or fight USD strength: align with the active Macro Terminal Sell bias until yields/DXY reverse.'
      };
    }

    return {
      ...base,
      direction: 'Wait',
      conviction: verdict.conviction,
      timeHorizon: 'Equilibrium Consolidation',
      headlineThesis: 'DXY Pressure vs. Safe-Haven Support — Range Equilibrium',
      situationContext: `${verdict.reason}${eventNote}`,
      structuralPattern: 'Multi-session range consolidation without directional commitment. Price oscillating between BSL and SSL boundaries with contracting volume.',
      invalidationContext: 'Remain hands-off inside mid-range equilibrium. Setup only activates upon confirmed structural breakout and retest of session extremes.',
      targetObjective: 'Mean-reversion targeting internal session Point of Control (POC) and opposing range boundaries only.',
      timingAndRisk: 'Wait for volume breakout | Max 0.75% Equity once confirmed.',
      psychologicalDirective: 'Do not force trades in tight consolidation. Accepting "No Trade" as an active institutional position preserves capital.'
    };
  }

  if (sym === 'NASDAQ') {
    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'Intraday Bearish Repricing',
        headlineThesis: `Tech Valuation Compression Under ${regime} & Yield Pressure`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Rejection at session BSL highs followed by bearish MSS breakdown below session VWAP and Bearish FVG supply retest.',
        invalidationContext: 'Reclaim and 15m acceptance back above VWAP & pre-market high invalidates short continuation.',
        targetObjective: 'Continuation toward lower session SSL and unfilled discount gaps.',
        psychologicalDirective: 'Respect equity distribution flows: avoid buying early NY dips while yields and DXY remain elevated.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: 'Opening Balance Consolidation',
        headlineThesis: `Nasdaq Equilibrium — Balanced ${regime} Discount-Rate Flows`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Opening range rotation around session VWAP with conflicting tech mega-cap breadth and yield signals.',
        invalidationContext: 'Stand aside inside opening balance until clear 15m displacement establishes trend direction.',
        targetObjective: 'Opposing opening-range liquidity pools once directional breakout confirms.',
        psychologicalDirective: 'Avoid choppy mid-range scalps; let institutional order flow break equilibrium first.'
      };
    }
    return {
      ...base,
      direction: 'Buy',
      conviction: verdict.conviction,
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  if (sym === 'US30') {
    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'NY Risk-Off Rotation',
        headlineThesis: `Cyclical Equity Pullback on ${regime} Financial Tightening`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Opening drive rejection at prior session highs followed by 15m bearish MSS and breakdown below session VWAP.',
        invalidationContext: 'Sustained 15m reclaim back above session VWAP and opening swing high invalidates the short thesis.',
        targetObjective: 'Rotation down toward prior day Sell-Side Liquidity (SSL) and unfilled discount value area.',
        psychologicalDirective: 'Do not fade heavy NYSE breadth selling; follow displacement back into lower demand.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: 'Session VWAP Balance',
        headlineThesis: `US30 Consolidation Near Session VWAP (${regime})`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Sideways balance between NYSE opening highs and lows with muted cumulative delta.',
        invalidationContext: 'No trade inside mid-range chop; wait for confirmed breakout & retest outside initial balance.',
        targetObjective: 'Internal POC rotation or confirmed range-expansion boundary test.',
        psychologicalDirective: 'Patience prevents death by a thousand cuts during flat cyclical sessions.'
      };
    }
    return {
      ...base,
      direction: 'Buy',
      conviction: verdict.conviction,
      headlineThesis: 'Cyclical Rotation & Soft-Landing Support for Dow Industrials',
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  if (sym === 'EURUSD' || sym === 'GBPUSD') {
    const pair = sym === 'GBPUSD' ? 'GBP/USD' : 'EUR/USD';
    if (verdict.direction === 'Buy') {
      return {
        ...base,
        direction: 'Buy',
        conviction: verdict.conviction,
        timeHorizon: 'London / NY Rebound',
        headlineThesis: `Softening USD Carry Drives ${pair} Relief Expansion`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'London session SSL sweep below Asian lows followed by bullish 15m MSS and FVG reclaim above session VWAP.',
        invalidationContext: '1H close back below Asian/London sweep low or renewed DXY spike above +0.25% invalidates longs.',
        targetObjective: 'Expansion toward prior day Buy-Side Liquidity (BSL) high and upper London supply.',
        psychologicalDirective: 'Wait for clean DXY breakdown confirmation before scaling into FX longs.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: 'G10 Consolidation',
        headlineThesis: `${pair} Range-Bound Pending Catalyst Clarity`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Tight London-to-NY compression lacking clean directional displacement in DXY.',
        invalidationContext: 'Avoid over-trading narrow FX ranges ahead of scheduled tier-1 U.S. data.',
        targetObjective: 'Await breakout above session BSL or below SSL with 2Y yield confirmation.',
        psychologicalDirective: 'Capital preserved in flat FX sessions compounds your edge on trending macro days.'
      };
    }
    return {
      ...base,
      direction: 'Sell',
      conviction: verdict.conviction,
      headlineThesis: `Transatlantic Yield Divergence & Firm DXY Suppress ${pair}`,
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  if (sym === 'USDJPY') {
    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'Carry Unwind Continuation',
        headlineThesis: `Falling U.S. Yields & Softer DXY Pressure USD/JPY Carry`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Rejection at session BSL highs followed by bearish MSS breakdown below VWAP aligned with sliding 2Y yields.',
        invalidationContext: 'Rebound in 2Y yields (+4 bps) and 1H reclaim above session swing high invalidates shorts.',
        targetObjective: 'Downside unwind toward resting Sell-Side Liquidity (SSL) and prior session demand lows.',
        psychologicalDirective: 'Carry unwinds accelerate rapidly—respect trailing stops and never average into losing counter-carry positions.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: 'Policy Spread Balance',
        headlineThesis: 'USD/JPY Hovering Near Rate Spread Equilibrium',
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Range compression near session VWAP as 2Y yields and risk sentiment offset.',
        invalidationContext: 'Stand aside until 2Y Treasury yields break trend or MOF/BOJ headlines clarify.',
        targetObjective: 'Boundary breakout outside Tokyo/London high-low range.',
        psychologicalDirective: 'Avoid guessing breakouts in yen crosses without bond-market confirmation.'
      };
    }
    return {
      ...base,
      direction: 'Buy',
      conviction: verdict.conviction,
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  if (sym === 'DXY') {
    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'Dovish Repricing Slide',
        headlineThesis: 'Dovish Yield Repricing Pressures U.S. Dollar Index',
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Distribution below session VWAP following failure to hold overhead BSL highs.',
        invalidationContext: 'Hotter-than-expected U.S. data or 2Y yield spike above +4 bps invalidates Dollar shorts.',
        targetObjective: 'Slide toward prior week Sell-Side Liquidity lows.',
        psychologicalDirective: 'Follow bond-market repricing rather than fighting easing rate expectations.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: 'Pre-Catalyst Balance',
        headlineThesis: 'DXY Neutral Balance Pending Macro Print',
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Consolidation inside prior day value area ahead of high-impact release.',
        invalidationContext: 'Wait for post-news 5-minute sweep before committing to Dollar direction.',
        targetObjective: 'Directional expansion post-catalyst.',
        psychologicalDirective: 'Let the bond market show its hand after the first 5-minute volatility wave.'
      };
    }
    return {
      ...base,
      direction: 'Buy',
      conviction: verdict.conviction,
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  if (sym === 'BTCUSD') {
    if (verdict.direction === 'Sell') {
      return {
        ...base,
        direction: 'Sell',
        conviction: verdict.conviction,
        timeHorizon: 'Risk-Off Liquidity Pullback',
        headlineThesis: `Restrictive Liquidity (${regime}) & Strong USD Pressure Bitcoin`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Rejection at upper 4H supply / BSL sweep followed by bearish displacement below session VWAP.',
        invalidationContext: 'Reclaim of 4-hour breakdown high and softening DXY (< -0.3%) invalidates short continuation.',
        targetObjective: 'Retracement into lower 4H SSL pools and institutional spot demand bids.',
        psychologicalDirective: 'Respect high-beta correlation to DXY and real yields during macro tightening windows.'
      };
    }
    if (verdict.direction === 'Wait') {
      return {
        ...base,
        direction: 'Wait',
        conviction: verdict.conviction,
        timeHorizon: '4H Volatility Compression',
        headlineThesis: `Bitcoin Equilibrium Under ${regime} Liquidity Cross-Currents`,
        situationContext: `${verdict.reason}${eventNote}`,
        structuralPattern: 'Multi-session tightening range awaiting macro liquidity catalyst.',
        invalidationContext: 'Do not force leveraged entries mid-range; wait for confirmed 4H close outside compression.',
        targetObjective: 'Range breakout toward outer 4H BSL or SSL liquidity.',
        psychologicalDirective: 'High leverage in choppy crypto consolidation destroys edge; wait for expansion.'
      };
    }
    return {
      ...base,
      direction: 'Buy',
      conviction: verdict.conviction,
      situationContext: `${verdict.reason}${eventNote}`
    };
  }

  return base;
}

interface TradeIdeaGlanceCardProps {
  onLogTrade?: (setup: { asset: string; direction: 'Buy' | 'Sell'; notes: string; riskReward?: string }) => void;
  onOpenCheatSheet?: () => void;
  onSwitchToPro?: () => void;
  isSimpleMode?: boolean;
  onToggleMode?: () => void;
  liveContext?: LiveMarketContext;
  defaultCollapsed?: boolean;
}

export const TradeIdeaGlanceCard: React.FC<TradeIdeaGlanceCardProps> = ({
  onLogTrade,
  onOpenCheatSheet,
  onSwitchToPro,
  isSimpleMode = true,
  onToggleMode,
  liveContext,
  defaultCollapsed = false
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NASDAQ');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(defaultCollapsed);
  const [isAuditorOpen, setIsAuditorOpen] = useState<boolean>(false);
  const [isMacroAiAuditOpen, setIsMacroAiAuditOpen] = useState<boolean>(false);
  const [safeStopLoss, setSafeStopLoss] = useState<number | null>(null);
  const [showKronosFan, setShowKronosFan] = useState<boolean>(false);
  const [quotesTick, setQuotesTick] = useState<number>(0);
  const [isEditingPrice, setIsEditingPrice] = useState<boolean>(false);
  const [customInputPrice, setCustomInputPrice] = useState<string>('');
  const [isSyncingQuotes, setIsSyncingQuotes] = useState<boolean>(false);

  useEffect(() => {
    return subscribeToMarketQuotes(() => {
      setQuotesTick((t) => t + 1);
    });
  }, []);

  const baseIdea = PRESET_IDEAS.find((i) => i.symbol === selectedSymbol) || PRESET_IDEAS[0];

  // Dynamically evaluate direction, conviction, and situational narrative from live incoming market telemetry
  const currentIdea = useMemo(() => {
    return resolveDynamicIdea(baseIdea, liveContext);
  }, [baseIdea, liveContext]);

  const currentQuote = useMemo(() => {
    return getLiveMarketQuote(currentIdea.symbol);
  }, [currentIdea.symbol, quotesTick]);

  const handleManualRefreshQuotes = async () => {
    setIsSyncingQuotes(true);
    try {
      await refreshMarketQuotes();
    } finally {
      setIsSyncingQuotes(false);
    }
  };

  const handleSaveCustomPrice = () => {
    const parsed = parseFloat(customInputPrice);
    if (!isNaN(parsed) && parsed > 0) {
      setCustomPriceOverride(currentIdea.symbol, parsed);
      setIsEditingPrice(false);
    }
  };

  const handleResetCustomPrice = () => {
    clearCustomPriceOverride(currentIdea.symbol);
    setIsEditingPrice(false);
  };

  const handleLogClick = () => {
    if (onLogTrade && currentIdea.direction !== 'Wait') {
      const kronosNote = safeStopLoss ? ` | [Kronos SL: ${safeStopLoss} verified outside noise]` : '';
      onLogTrade({
        asset: currentIdea.displayName,
        direction: currentIdea.direction,
        notes: `Context Edge: ${currentIdea.headlineThesis} | Pattern: ${currentIdea.structuralPattern} | Invalidation: ${currentIdea.invalidationContext}${kronosNote}`,
        riskReward: '1:2.5'
      });
    }
  };

  return (
    <div className="bg-gradient-to-br from-[#12151C] to-[#0A0C10] border border-white/10 rounded-2xl p-3 sm:p-5 relative overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] space-y-3 sm:space-y-4">
      {/* Decorative subtle ambient glows */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[radial-gradient(ellipse_at_top_right,rgba(124,77,255,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-[radial-gradient(ellipse_at_bottom_left,rgba(34,197,94,0.05)_0%,transparent_70%)] pointer-events-none" />

      {/* Top Header Bar: Section Identity + Compact Summary + Collapse Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10">
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-expanded={!isCollapsed}
          className="text-left flex-1 min-w-0 cursor-pointer group"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-[#B388FF] inline-flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#B388FF]" />
              Macro Context Edge
            </span>
            <span className="text-white/20">·</span>
            <span className="text-[11px] font-mono text-emerald-400 font-semibold inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {liveContext?.activeRegime || 'REFLATION'}
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-white mt-0.5 tracking-tight group-hover:text-[#D8B4FE] transition-colors">
            High-Conviction Directional Context & Playbook
          </h2>
          {isCollapsed ? (
            <div className="text-[11px] font-mono text-slate-300 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
              <strong className="text-white">{currentIdea.displayName}</strong>
              <span className={currentIdea.direction === 'Buy' ? 'text-emerald-400 font-bold' : currentIdea.direction === 'Sell' ? 'text-rose-400 font-bold' : 'text-amber-400 font-bold'}>
                {currentIdea.direction} ({currentIdea.conviction}%)
              </span>
              <span className="text-white/20">·</span>
              <span>
                Spot{' '}
                {currentQuote.symbol.includes('EUR') || currentQuote.symbol.includes('GBP')
                  ? currentQuote.price.toFixed(4)
                  : currentQuote.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-white/20 hidden md:inline">·</span>
              <span className="text-slate-400 font-sans truncate max-w-md hidden md:inline">{currentIdea.headlineThesis}</span>
            </div>
          ) : (
            <p className="hidden sm:block text-xs text-slate-400 font-medium mt-0.5">
              Macroeconomic regime drivers, structural order-flow patterns, and behavioral safeguards.
            </p>
          )}
        </button>

        {/* View Mode Switcher + Collapse Toggle Pill */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
          {!isCollapsed && onToggleMode && (
            <div className="flex items-center gap-1 bg-black/40 border border-white/10 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={onToggleMode}
                className={`px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  isSimpleMode
                    ? 'bg-[#7C4DFF] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>⚡ Simple</span>
              </button>
              <button
                type="button"
                onClick={onToggleMode}
                className={`px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                  !isSimpleMode
                    ? 'bg-[#7C4DFF] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🔬 Pro</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] sm:text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer flex items-center gap-1 shrink-0"
            title={isCollapsed ? 'Expand Full 4-Pillar Playbook' : 'Collapse to Compact Summary'}
          >
            <span>{isCollapsed ? 'Expand Setup' : 'Collapse'}</span>
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>

      {/* Live Market Condition Dynamic Pulse Bar (Compact on Mobile) */}
      <div className="bg-black/50 border border-white/10 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs flex flex-wrap items-center justify-between gap-1.5 sm:gap-2.5 relative z-10 font-mono">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
          <span className="text-emerald-400 font-bold text-[10px] sm:text-[11px]">
            MARKET CONDITIONS LIVE
          </span>
          <span className="text-slate-500 text-[10px]">|</span>
          <span className="text-slate-300 text-[10px] sm:text-[11px]">
            Regime: <span className="text-[#B388FF] font-bold">{liveContext?.activeRegime || 'REFLATION'}</span>
          </span>
          {liveContext?.eventTitle && (
            <>
              <span className="text-slate-500 text-[10px] hidden sm:inline">|</span>
              <span className="text-slate-300 text-[10px] sm:text-[11px] truncate max-w-[220px]">
                Event: <span className="text-white font-semibold">{liveContext.eventTitle}</span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] text-slate-300 flex-wrap">
          <span>
            10Y Real:{' '}
            <span className={`font-bold ${(liveContext?.realYieldBps ?? -4) <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {(liveContext?.realYieldBps ?? -4) > 0 ? `+${liveContext?.realYieldBps ?? -4}` : (liveContext?.realYieldBps ?? -4)} bps
            </span>
          </span>
          <span>
            DXY:{' '}
            <span className={`font-bold ${(liveContext?.dxyPct ?? 0.35) >= 0 ? 'text-sky-400' : 'text-amber-400'}`}>
              {(liveContext?.dxyPct ?? 0.35) >= 0 ? `+${liveContext?.dxyPct ?? 0.35}%` : `${liveContext?.dxyPct ?? 0.35}%`}
            </span>
          </span>
          <span>
            Fed Cut Odds:{' '}
            <span className="font-bold text-[#B388FF]">{liveContext?.fedProbCut ?? 44}%</span>
          </span>
        </div>
      </div>

      {/* Live / 1-Day Relayed Real Market Quote Banner */}
      <div className="bg-slate-950/80 border border-indigo-500/30 rounded-xl px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs relative z-10 font-mono shadow-sm">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/30 px-1.5 py-0.5 rounded text-[10px] font-bold text-indigo-300">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            <span>RELAY</span>
          </div>
          <span className="text-white font-bold text-xs sm:text-sm">
            {currentIdea.displayName}:{' '}
            <span className="text-emerald-400 font-extrabold">
              {currentQuote.symbol.includes('EUR') || currentQuote.symbol.includes('GBP')
                ? currentQuote.price.toFixed(4)
                : currentQuote.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </span>
          <span
            className={`text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded ${
              currentQuote.changePct >= 0
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-rose-400 bg-rose-500/10'
            }`}
          >
            {currentQuote.changePct >= 0 ? '+' : ''}
            {currentQuote.changePct}%
          </span>
          {currentQuote.source === 'CUSTOM_OVERRIDE' && (
            <span className="text-[10px] text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded">
              Broker Custom
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isEditingPrice ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                step="any"
                value={customInputPrice}
                onChange={(e) => setCustomInputPrice(e.target.value)}
                placeholder="Enter price"
                className="w-20 sm:w-28 px-2 py-0.5 bg-slate-900 border border-indigo-500/50 rounded text-xs text-white font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCustomPrice}
                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingPrice(false)}
                className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[11px] cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setCustomInputPrice(String(currentQuote.price));
                  setIsEditingPrice(true);
                }}
                className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] sm:text-[11px] font-medium text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1"
                title="Match your broker's specific TradingView/CFD quote"
              >
                <Sliders className="w-3 h-3 text-slate-400" />
                <span className="hidden sm:inline">Match Broker CFD</span>
                <span className="sm:hidden">Match CFD</span>
              </button>
              <button
                type="button"
                onClick={handleManualRefreshQuotes}
                disabled={isSyncingQuotes}
                className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                title="Refresh live quotes"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncingQuotes ? 'animate-spin text-indigo-400' : ''}`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fast Asset Switcher Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 relative z-10">
        {PRESET_IDEAS.map((idea) => {
          const resolved = resolveDynamicIdea(idea, liveContext);
          const isSelected = idea.symbol === selectedSymbol;
          return (
            <button
              key={idea.symbol}
              type="button"
              onClick={() => setSelectedSymbol(idea.symbol)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-white/10 border-white/20 text-white shadow-sm'
                  : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
              }`}
            >
              <span>{resolved.displayName}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  resolved.direction === 'Buy'
                    ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30'
                    : resolved.direction === 'Sell'
                    ? 'text-rose-400 bg-rose-500/15 border border-rose-500/30'
                    : 'text-amber-400 bg-amber-500/15 border border-amber-500/30'
                }`}
              >
                {resolved.direction}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hero Showcase Card for Selected Trade Idea */}
      <div className="bg-black/40 border border-white/10 rounded-xl p-3.5 sm:p-4 space-y-3.5 relative z-10">
        {/* Row 1: Direction, Conviction & Asset Class */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide border ${
                currentIdea.direction === 'Buy'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : currentIdea.direction === 'Sell'
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              {currentIdea.direction === 'Buy' ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : currentIdea.direction === 'Sell' ? (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              ) : (
                <Clock className="w-4 h-4 text-amber-300" />
              )}
              <span>{currentIdea.direction === 'Wait' ? 'Sidelines / Wait' : `${currentIdea.direction} Setup`}</span>
            </div>

            <span className="text-xs font-bold text-white font-sans">
              {currentIdea.displayName}
            </span>

            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
              Spot: {currentQuote.symbol.includes('EUR') || currentQuote.symbol.includes('GBP')
                ? currentQuote.price.toFixed(4)
                : currentQuote.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>

            <span className="text-[10px] font-mono bg-white/5 border border-white/10 text-slate-400 px-2 py-0.5 rounded">
              {currentIdea.timeHorizon}
            </span>
          </div>

          {/* Conviction Meter */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">Macro Conviction:</span>
            <div className="flex items-center gap-1 bg-black/50 border border-white/10 px-2.5 py-0.5 rounded-lg font-mono text-xs font-bold text-[#B388FF]">
              <Sparkles className="w-3 h-3 text-[#B388FF]" />
              <span>{currentIdea.conviction}%</span>
            </div>
          </div>
        </div>

        {/* Row 2: Headline Thesis + Situation Context */}
        <div className="space-y-1.5 bg-white/[0.02] border border-white/5 p-3 rounded-xl">
          <div className="text-xs font-bold text-white leading-snug flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#B388FF] shrink-0" />
            <span>{currentIdea.headlineThesis}</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {currentIdea.situationContext}
          </p>
        </div>

        {/* Conditional Rows 3 & 4 (Expanded Full Pillars vs Compact Strip) */}
        {isCollapsed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-slate-300 font-sans">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-mono text-[#B388FF] uppercase font-bold shrink-0">Objective:</span>
              <span className="text-white text-xs truncate max-w-sm">{currentIdea.targetObjective}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="text-[11px] text-[#D8B4FE] hover:text-white font-semibold underline cursor-pointer shrink-0"
            >
              Expand Full Playbook ↓
            </button>
          </div>
        ) : (
          <>
            {/* Row 3: 4 Non-Negotiable Situation Context Pillars (Broker-Agnostic, No Static Prices) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              {/* Pillar 1: Structural Pattern Edge */}
              <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase font-bold text-emerald-400">
                  <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Structural Pattern</span>
                </div>
                <p className="text-xs text-slate-200 font-sans font-medium leading-relaxed">
                  {currentIdea.structuralPattern}
                </p>
              </div>

              {/* Pillar 2: Invalidation Context */}
              <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase font-bold text-rose-400">
                  <Shield className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Invalidation Condition</span>
                </div>
                <p className="text-xs text-slate-200 font-sans font-medium leading-relaxed">
                  {currentIdea.invalidationContext}
                </p>
              </div>

              {/* Pillar 3: Target Objective */}
              <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase font-bold text-sky-400">
                  <Target className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Target Objective</span>
                </div>
                <p className="text-xs text-slate-200 font-sans font-medium leading-relaxed">
                  {currentIdea.targetObjective}
                </p>
              </div>

              {/* Pillar 4: Timing & Risk Sizing */}
              <div className="bg-white/[0.03] border border-white/5 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase font-bold text-amber-400">
                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Timing & Sizing</span>
                </div>
                <p className="text-xs text-slate-200 font-sans font-medium leading-relaxed">
                  {currentIdea.timingAndRisk}
                </p>
              </div>
            </div>

            {/* Row 4: Psychological Guard Directive */}
            <div className="bg-[#7C4DFF]/10 border border-[#7C4DFF]/20 rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <Shield className="w-4 h-4 text-[#B388FF] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-[#B388FF] text-[11px] block uppercase tracking-wider font-mono">
                  Psychological Guard Directive:
                </span>
                <p className="text-slate-300 text-xs leading-relaxed font-sans">
                  {currentIdea.psychologicalDirective}
                </p>
              </div>
            </div>
          </>
        )}

        {/* Row 5: Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {currentIdea.direction !== 'Wait' ? (
              <button
                type="button"
                onClick={handleLogClick}
                className="px-3.5 py-2 rounded-xl bg-brand-green hover:bg-brand-green/90 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shadow-[0_2px_10px_rgba(34,197,94,0.25)]"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Log Trade with Context Edge</span>
              </button>
            ) : (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
                Sidelines Advised: No action required
              </div>
            )}

            {currentIdea.direction !== 'Wait' && (
              <button
                type="button"
                onClick={() => setIsAuditorOpen(true)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer active:scale-95 ${
                  safeStopLoss
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-indigo-950/40 hover:bg-indigo-950/70 border-indigo-700/60 text-indigo-300'
                }`}
                title="Run Kronos 500 Monte Carlo liquidity sweep & noise audit"
              >
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                <span>{safeStopLoss ? `Safe SL: ${safeStopLoss}` : 'Kronos Noise Audit'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMacroAiAuditOpen(true)}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-sky-500/20 to-purple-500/20 hover:from-sky-500/30 hover:to-purple-500/30 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer active:scale-95 shadow-sm"
              title="Run AI Institutional Thesis Audit & Macro Confluence Check"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>AI Thesis Audit</span>
            </button>

            <button
              type="button"
              onClick={() => setShowKronosFan((prev) => !prev)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer active:scale-95 ${
                showKronosFan
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-sm'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-slate-300 hover:text-white'
              }`}
              title="Toggle Kronos Neural Trajectory Fan Chart for this asset"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>{showKronosFan ? 'Hide Kronos Fan' : 'Kronos Fan Chart'}</span>
            </button>

            {onOpenCheatSheet && (
              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Session Cheat Sheet</span>
              </button>
            )}
          </div>

          {onSwitchToPro && (
            <button
              type="button"
              onClick={onSwitchToPro}
              className="px-3 py-2 text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer flex items-center gap-1 group"
            >
              <span>Explore Full Protocol</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
            </button>
          )}
        </div>

            {/* Expandable Kronos Neural Trajectory Fan Chart */}
            {showKronosFan && (
              <div className="pt-3 border-t border-white/10 space-y-2 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Kronos Probabilistic K-Line Fan ({currentIdea.displayName})
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    P10–P90 Cones • Microstructure Noise • Regime Calibration
                  </span>
                </div>
                <KronosTrajectoryCanvas
                  asset={currentIdea.symbol}
                  currentPrice={currentQuote.price}
                  macroBias={currentIdea.direction === 'Buy' ? 'Bullish' : currentIdea.direction === 'Sell' ? 'Bearish' : 'Neutral'}
                  regime={liveContext?.activeRegime || 'REFLATION'}
                  compact={true}
                  onSelectSafeStopLoss={(safeSl) => {
                    setSafeStopLoss(safeSl);
                  }}
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* Kronos Pre-Trade Stop Loss & Noise Auditor Modal */}
      {isAuditorOpen && (() => {
        const auditDigits = currentIdea.symbol.includes('EUR') || currentIdea.symbol.includes('GBP') ? 4 : 2;
        return (
          <KronosRiskAuditor
            asset={currentIdea.symbol}
            direction={currentIdea.direction === 'Sell' ? 'Sell' : 'Buy'}
            entryPrice={currentQuote.price}
            stopLoss={
              safeStopLoss ||
              (currentIdea.direction === 'Sell'
                ? Number((currentQuote.price * 1.004).toFixed(auditDigits))
                : Number((currentQuote.price * 0.996).toFixed(auditDigits)))
            }
            takeProfit={
              currentIdea.direction === 'Sell'
                ? Number((currentQuote.price * 0.985).toFixed(auditDigits))
                : Number((currentQuote.price * 1.015).toFixed(auditDigits))
            }
            timeframe="15m"
            macroBias={currentIdea.direction === 'Buy' ? 'Bullish' : 'Bearish'}
            onApplySafeStop={(safeSl) => {
              setSafeStopLoss(safeSl);
              setIsAuditorOpen(false);
            }}
            onClose={() => setIsAuditorOpen(false)}
          />
        );
      })()}

      {/* AI Macro Thesis Auditor Modal */}
      {isMacroAiAuditOpen && (
        <MacroAiTradeAuditorModal
          isOpen={isMacroAiAuditOpen}
          onClose={() => setIsMacroAiAuditOpen(false)}
          tradeIdea={{
            asset: currentIdea.displayName,
            direction: currentIdea.direction,
            thesis: `${currentIdea.headlineThesis} — ${currentIdea.situationContext}`,
            catalyst: currentIdea.structuralPattern,
            entryPrice: currentQuote.price,
            riskReward: currentIdea.direction === 'Buy' ? '1:2.5' : '1:2.0'
          }}
          currentYield2Y={liveContext?.us2yRate ?? 4.79}
          currentYield10Y={liveContext?.us10yRate ?? 5.27}
          dxyPrice={liveContext?.dxyPrice ?? 102.29}
        />
      )}
    </div>
  );
};
