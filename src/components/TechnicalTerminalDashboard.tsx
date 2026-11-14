import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Layers,
  Shield,
  Sliders,
  RefreshCw,
  Plus,
  Compass,
  Zap,
  Target,
  BarChart3,
  Calendar,
  Sparkles,
  SlidersHorizontal,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Maximize2,
  DollarSign
} from 'lucide-react';
import * as d3 from 'd3';
import { KronosTrajectoryCanvas } from './KronosTrajectoryCanvas';
import { KronosRiskAuditor } from './KronosRiskAuditorModal';
import {
  getLiveAssetPrice,
  getLiveMarketQuote,
  getAllMarketQuotes,
  refreshMarketQuotes,
  setCustomPriceOverride,
  clearCustomPriceOverride,
  subscribeToMarketQuotes,
  MarketQuote,
  MarketQuotesMap
} from '../lib/marketPriceService';
import { auditTradeRiskWithKronos, KronosRiskAuditResult } from '../lib/kronosService';
import { TradingViewWidget } from './TradingViewWidget';
import {
  analyzeDailyMarketStructure,
  computeStructureFromBars,
  DailyMarketStructure,
  DailyCandleBar
} from '../lib/dailyMarketStructure';
import { apiFetch } from '../lib/api';
import {
  resolvePlanLinkedRiskSettings,
  saveUserMacroState,
  TRADES_UPDATED_EVENT,
  PLAN_UPDATED_EVENT
} from '../lib/cloudSyncService';
import {
  getSharedMacroState,
  subscribeToSharedMacroState,
  resolveUnifiedAssetDirection,
  SharedMacroState
} from '../lib/macroBiasStore';

export type TechnicalTab = 'chart' | 'kronos' | 'liquidity' | 'auditor' | 'sizer' | 'tape';

interface TechnicalTerminalDashboardProps {
  onLogTrade?: (payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
  }) => void;
  onSwitchWorkspace?: (mode: 'macro_terminal' | 'technical_terminal' | 'behavioral_guard') => void;
  theme?: 'dark' | 'light';
}

interface CandleBar {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap?: number;
}

function getAssetSpec(asset: string, spotPrice = 100) {
  const clean = String(asset || 'XAUUSD').toUpperCase().replace(/[\s\/-]/g, '');
  if (clean.includes('US02Y') || clean.includes('US2Y') || clean === '2Y' || clean.includes('US10Y') || clean === 'US10' || clean === '10Y') {
    return {
      isYield: true,
      decimals: 3,
      pipUnit: 0.01,
      dollarPerPipPerLot: 10,
      defaultSlDist: 0.08,
      intradayVolPct: 0.005,
      kronosConeVolRate: 0.003
    };
  }
  if (clean.includes('EUR') || clean.includes('GBP')) {
    return {
      isYield: false,
      decimals: 4,
      pipUnit: 0.0001,
      dollarPerPipPerLot: 10,
      defaultSlDist: 0.0035,
      intradayVolPct: 0.001,
      kronosConeVolRate: 0.001
    };
  }
  if (clean.includes('JPY')) {
    const safeSpot = spotPrice > 20 ? spotPrice : 158.38;
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 0.01,
      dollarPerPipPerLot: Number((1000 / safeSpot).toFixed(2)),
      defaultSlDist: 0.65,
      intradayVolPct: 0.002,
      kronosConeVolRate: 0.0014
    };
  }
  if (clean.includes('DXY') || clean === 'USD' || clean.includes('DOLLAR')) {
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 0.01,
      dollarPerPipPerLot: 10,
      defaultSlDist: 0.45,
      intradayVolPct: 0.0012,
      kronosConeVolRate: 0.001
    };
  }
  if (clean.includes('XAU') || clean.includes('GOLD')) {
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 0.1,
      dollarPerPipPerLot: 10,
      defaultSlDist: 16.5,
      intradayVolPct: 0.002,
      kronosConeVolRate: 0.0018
    };
  }
  if (clean.includes('US100') || clean.includes('NAS') || clean.includes('NQ') || clean.includes('NDX')) {
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 1.0,
      dollarPerPipPerLot: 20,
      defaultSlDist: 120,
      intradayVolPct: 0.003,
      kronosConeVolRate: 0.0022
    };
  }
  if (clean.includes('US30') || clean.includes('DOW') || clean.includes('DJI')) {
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 1.0,
      dollarPerPipPerLot: 5,
      defaultSlDist: 180,
      intradayVolPct: 0.0022,
      kronosConeVolRate: 0.0016
    };
  }
  if (clean.includes('BTC')) {
    return {
      isYield: false,
      decimals: 2,
      pipUnit: 1.0,
      dollarPerPipPerLot: 1,
      defaultSlDist: 950,
      intradayVolPct: 0.006,
      kronosConeVolRate: 0.012
    };
  }
  return {
    isYield: false,
    decimals: 2,
    pipUnit: 1.0,
    dollarPerPipPerLot: 10,
    defaultSlDist: Math.max(1, spotPrice * 0.004),
    intradayVolPct: 0.002,
    kronosConeVolRate: 0.0015
  };
}

export const TechnicalTerminalDashboard: React.FC<TechnicalTerminalDashboardProps> = ({
  onLogTrade,
  onSwitchWorkspace,
  theme = 'dark'
}) => {
  const [activeTab, setActiveTab] = useState<TechnicalTab>('chart');
  const [selectedAsset, setSelectedAsset] = useState<string>('XAUUSD');
  const [timeframe, setTimeframe] = useState<'5m' | '15m' | '1h' | '4h' | '1D'>('15m');
  const [chartEngine, setChartEngine] = useState<'tradingview' | 'kronos_d3'>('tradingview');

  // Quotes reactivity
  const [quotes, setQuotes] = useState<MarketQuotesMap>(getAllMarketQuotes());
  const [isSyncingQuotes, setIsSyncingQuotes] = useState<boolean>(false);
  const [isEditingCustomPrice, setIsEditingCustomPrice] = useState<boolean>(false);
  const [customPriceInput, setCustomPriceInput] = useState<string>('');

  // Technical overlays
  const [showVwap, setShowVwap] = useState<boolean>(true);
  const [showFvg, setShowFvg] = useState<boolean>(true);
  const [showLiquidityLevels, setShowLiquidityLevels] = useState<boolean>(true);
  const [showNoiseBands, setShowNoiseBands] = useState<boolean>(true);
  const [showKronosCone, setShowKronosCone] = useState<boolean>(true);

  // Position Sizer State (linked dynamically to Trading Plan & realized journal equity)
  const initialPlanRisk = useMemo(() => resolvePlanLinkedRiskSettings(), []);
  const [accountSize, setAccountSize] = useState<number>(initialPlanRisk.accountSize);
  const [riskPercent, setRiskPercent] = useState<number>(initialPlanRisk.riskPercent);
  const [riskSourceLabel, setRiskSourceLabel] = useState<string>(initialPlanRisk.sourceLabel);
  const [maxDailyLossDollars, setMaxDailyLossDollars] = useState<number>(initialPlanRisk.maxDailyLossDollars);
  const [customStopDistance, setCustomStopDistance] = useState<number>(0);

  // Real Historical OHLCV State (hydrated via /api/historical-ohlcv)
  const [realOhlcvBars, setRealOhlcvBars] = useState<DailyCandleBar[] | null>(null);
  const [ohlcvSourceLabel, setOhlcvSourceLabel] = useState<string>('Baseline Structure');
  const [ohlcvRefreshKey, setOhlcvRefreshKey] = useState<number>(0);

  // Shared Macro Bias reactivity (Synchronizes Radar/Events -> Charts/Kronos)
  const [sharedMacro, setSharedMacro] = useState<SharedMacroState>(() => getSharedMacroState());
  const [isManualDirectionOverride, setIsManualDirectionOverride] = useState<boolean>(false);

  const macroVerdict = useMemo(() => {
    return resolveUnifiedAssetDirection(selectedAsset, {
      activeRegime: sharedMacro.activeRegime,
      realYieldBps: sharedMacro.realYieldBps,
      us2yChangeBps: sharedMacro.us2yChangeBps,
      dxyPct: quotes['DXY']?.changePct ?? sharedMacro.dxyPct,
      goldPct: quotes['XAUUSD']?.changePct ?? sharedMacro.goldPct,
      nasdaqPct: quotes['US100']?.changePct ?? sharedMacro.nasdaqPct,
      us30Pct: quotes['US30']?.changePct ?? sharedMacro.us30Pct,
      btcPct: quotes['BTCUSD']?.changePct ?? sharedMacro.btcPct,
      eventGoldBias: sharedMacro.assetBiases?.gold,
      eventUsdBias: sharedMacro.assetBiases?.usd,
      eventNasdaqBias: sharedMacro.assetBiases?.nasdaq,
      eventUs30Bias: sharedMacro.assetBiases?.us30,
      eventTitle: sharedMacro.selectedEventTitle
    });
  }, [selectedAsset, sharedMacro, quotes]);

  // Pre-Trade Stop Loss Auditor State
  const [tradeDirection, setTradeDirection] = useState<'Buy' | 'Sell'>(() => {
    const initial = resolveUnifiedAssetDirection('XAUUSD', getSharedMacroState());
    return initial.direction === 'Buy' ? 'Buy' : 'Sell';
  });
  const [auditEntry, setAuditEntry] = useState<number>(0);
  const [auditSl, setAuditSl] = useState<number>(0);
  const [auditTp, setAuditTp] = useState<number>(0);
  const [auditResult, setAuditResult] = useState<KronosRiskAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [isAuditorModalOpen, setIsAuditorModalOpen] = useState<boolean>(false);

  // SVG Chart ref
  const chartSvgRef = useRef<SVGSVGElement | null>(null);
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(800);

  // Subscribe to live / 1D relayed market feeds
  useEffect(() => {
    return subscribeToMarketQuotes((updated) => {
      setQuotes(updated);
    });
  }, []);

  // Subscribe to shared macro state updates
  useEffect(() => {
    return subscribeToSharedMacroState((updated) => {
      setSharedMacro(updated);
    });
  }, []);

  // Sync Position Sizer whenever Trading Plan rules or logged trades update
  useEffect(() => {
    const syncPlanRisk = () => {
      const next = resolvePlanLinkedRiskSettings();
      setAccountSize(next.accountSize);
      setRiskPercent(next.riskPercent);
      setRiskSourceLabel(next.sourceLabel);
      setMaxDailyLossDollars(next.maxDailyLossDollars);
    };
    window.addEventListener(TRADES_UPDATED_EVENT, syncPlanRisk);
    window.addEventListener(PLAN_UPDATED_EVENT, syncPlanRisk);
    return () => {
      window.removeEventListener(TRADES_UPDATED_EVENT, syncPlanRisk);
      window.removeEventListener(PLAN_UPDATED_EVENT, syncPlanRisk);
    };
  }, []);

  // Reset manual override whenever the user switches instruments
  useEffect(() => {
    setIsManualDirectionOverride(false);
  }, [selectedAsset]);

  const currentQuote: MarketQuote = useMemo(() => {
    return quotes[selectedAsset] || getLiveMarketQuote(selectedAsset);
  }, [quotes, selectedAsset]);

  // Sync initial audit prices when asset changes
  useEffect(() => {
    const spot = currentQuote.price;
    setAuditEntry(spot);
    const spec = getAssetSpec(selectedAsset, spot);
    const isBuy = tradeDirection === 'Buy';
    const initialSl = isBuy
      ? Number((spot - spec.defaultSlDist).toFixed(spec.decimals))
      : Number((spot + spec.defaultSlDist).toFixed(spec.decimals));
    const initialTp = isBuy
      ? Number((spot + spec.defaultSlDist * 2.5).toFixed(spec.decimals))
      : Number((spot - spec.defaultSlDist * 2.5).toFixed(spec.decimals));
    setAuditSl(initialSl);
    setAuditTp(initialTp);
  }, [selectedAsset, currentQuote.price, tradeDirection]);

  // Run audit calculation whenever entry/sl/tp change
  useEffect(() => {
    let active = true;
    const runAudit = async () => {
      if (auditEntry <= 0 || auditSl <= 0 || auditTp <= 0) return;
      setIsAuditing(true);
      try {
        const res = await auditTradeRiskWithKronos({
          asset: selectedAsset,
          direction: tradeDirection,
          entryPrice: auditEntry,
          stopLoss: auditSl,
          takeProfit: auditTp,
          timeframe
        });
        if (active) setAuditResult(res);
      } catch (err) {
        console.error('Audit failed:', err);
      } finally {
        if (active) setIsAuditing(false);
      }
    };
    runAudit();
    return () => {
      active = false;
    };
  }, [selectedAsset, tradeDirection, auditEntry, auditSl, auditTp, timeframe]);

  // ResizeObserver for chart container
  useEffect(() => {
    if (chartEngine !== 'kronos_d3' || !chartContainerRef.current) return;
    const updateWidth = () => {
      if (chartContainerRef.current) {
        const w = chartContainerRef.current.clientWidth;
        if (w > 0) setChartWidth(w);
      }
    };
    updateWidth();
    const frameId = requestAnimationFrame(updateWidth);
    const ro = new ResizeObserver(updateWidth);
    ro.observe(chartContainerRef.current);
    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
    };
  }, [chartEngine]);

  // Fetch real historical OHLCV bars from /api/historical-ohlcv on asset/timeframe change
  useEffect(() => {
    let active = true;
    const loadOhlcv = async () => {
      try {
        const res = await apiFetch(
          `/api/historical-ohlcv?asset=${encodeURIComponent(selectedAsset)}&timeframe=${encodeURIComponent(timeframe)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data?.success && Array.isArray(data.bars) && data.bars.length >= 10) {
          setRealOhlcvBars(data.bars);
          setOhlcvSourceLabel(data.source || `Yahoo Finance (${selectedAsset})`);
        } else {
          setRealOhlcvBars(null);
          setOhlcvSourceLabel('Baseline Structure');
        }
      } catch {
        if (active) {
          setRealOhlcvBars(null);
          setOhlcvSourceLabel('Baseline Structure');
        }
      }
    };
    loadOhlcv();

    const onGlobalRefresh = () => {
      setOhlcvRefreshKey((k) => k + 1);
    };
    window.addEventListener('the-intel-refresh-all', onGlobalRefresh);
    return () => {
      active = false;
      window.removeEventListener('the-intel-refresh-all', onGlobalRefresh);
    };
  }, [selectedAsset, timeframe, ohlcvRefreshKey]);

  // Dynamic state variable for the Kronos overlay data feed matching the selected asset pair
  const [kronosChartFeed, setKronosChartFeed] = useState<DailyMarketStructure>(() => {
    return analyzeDailyMarketStructure(selectedAsset, currentQuote.price);
  });

  // Explicitly update kronosChartFeed state from real OHLCV when available, else deterministic baseline
  useEffect(() => {
    if (realOhlcvBars && realOhlcvBars.length >= 10) {
      setKronosChartFeed(computeStructureFromBars(selectedAsset, realOhlcvBars, currentQuote.price));
    } else {
      setKronosChartFeed(analyzeDailyMarketStructure(selectedAsset, currentQuote.price));
    }
  }, [selectedAsset, currentQuote.price, realOhlcvBars]);

  // Historical candles series (real Yahoo Finance OHLCV across 5m/15m/1h/4h/1D when available)
  const candleSeries = useMemo<CandleBar[]>(() => {
    if (realOhlcvBars && realOhlcvBars.length >= 10) {
      return kronosChartFeed.bars;
    }
    if (chartEngine === 'kronos_d3' || timeframe === '1D') {
      return kronosChartFeed.bars;
    }

    // Intraday historical bars fallback
    const spot = currentQuote.price;
    const count = 36;
    const bars: CandleBar[] = [];
    const now = Date.now();
    const barIntervalMs =
      timeframe === '5m' ? 5 * 60000 : timeframe === '15m' ? 15 * 60000 : timeframe === '1h' ? 60 * 60000 : 240 * 60000;

    const spec = getAssetSpec(selectedAsset, spot);
    const decimals = spec.decimals;
    const volPct = spec.intradayVolPct;

    let p = spot * (1 - volPct * 2);
    let cumulativeVolPrice = 0;
    let cumulativeVol = 0;

    for (let i = count - 1; i >= 0; i--) {
      const barTime = new Date(now - i * barIntervalMs);
      const timeStr = barTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const changePct = (Math.sin(i * 0.5) * 0.3 + (i % 3 === 0 ? 0.2 : -0.15)) * volPct;
      const open = p;
      const close = i === 0 ? spot : Number((open * (1 + changePct)).toFixed(decimals));
      const high = Number((Math.max(open, close) + spot * volPct * 0.5).toFixed(decimals));
      const low = Number((Math.min(open, close) - spot * volPct * 0.5).toFixed(decimals));
      const volume = Math.floor(1800 + ((i * 389) % 2500));

      const typicalPrice = (high + low + close) / 3;
      cumulativeVolPrice += typicalPrice * volume;
      cumulativeVol += volume;
      const vwap = Number((cumulativeVolPrice / cumulativeVol).toFixed(decimals));

      bars.push({
        time: timeStr,
        timestamp: barTime.getTime(),
        open,
        high,
        low,
        close,
        volume,
        vwap
      });
      p = close;
    }
    return bars;
  }, [currentQuote.price, selectedAsset, timeframe, chartEngine, kronosChartFeed, realOhlcvBars]);

  // Derived Liquidity and Order-Flow metrics from the dynamic kronosChartFeed state
  const liquidityMetrics = useMemo(() => {
    const spot = currentQuote.price;
    const spec = getAssetSpec(selectedAsset, spot);
    const decimals = spec.decimals;
    const pipUnit = spec.pipUnit;

    const highs = candleSeries.map((c) => c.high);
    const lows = candleSeries.map((c) => c.low);
    const sessionHigh = highs.length > 0 ? Math.max(...highs) : kronosChartFeed.sessionHigh;
    const sessionLow = lows.length > 0 ? Math.min(...lows) : kronosChartFeed.sessionLow;
    const currentVwap = candleSeries[candleSeries.length - 1]?.vwap || kronosChartFeed.currentVwap;

    const bslDistancePips = Number(((sessionHigh - spot) / pipUnit).toFixed(1));
    const sslDistancePips = Number(((spot - sessionLow) / pipUnit).toFixed(1));

    // Daily Fair Value Gaps from active pair feed
    const bullishFvg = kronosChartFeed.bullishFvg || {
      top: Number((spot * 0.995).toFixed(decimals)),
      bottom: Number((spot * 0.990).toFixed(decimals)),
      type: 'BULLISH',
      status: 'UNFILLED DISCOUNT FVG',
      candleIndex: 20,
      dateStr: 'Daily'
    };
    const bearishFvg = kronosChartFeed.bearishFvg || {
      top: Number((spot * 1.012).toFixed(decimals)),
      bottom: Number((spot * 1.006).toFixed(decimals)),
      type: 'BEARISH',
      status: 'UNFILLED PREMIUM FVG',
      candleIndex: 12,
      dateStr: 'Daily'
    };

    return {
      sessionHigh,
      sessionLow,
      currentVwap,
      bslDistancePips,
      sslDistancePips,
      bullishFvg,
      bearishFvg,
      structureState: spot >= currentVwap ? 'BULLISH_ORDER_FLOW' : 'BEARISH_ORDER_FLOW'
    };
  }, [candleSeries, currentQuote.price, selectedAsset, kronosChartFeed]);

  // Auto-align Technical Terminal tradeDirection with Macro Verdict unless user manually toggles
  useEffect(() => {
    if (isManualDirectionOverride) return;
    if (macroVerdict.direction === 'Buy') {
      setTradeDirection('Buy');
    } else if (macroVerdict.direction === 'Sell') {
      setTradeDirection('Sell');
    } else {
      setTradeDirection(liquidityMetrics.structureState === 'BEARISH_ORDER_FLOW' ? 'Sell' : 'Buy');
    }
  }, [macroVerdict, liquidityMetrics.structureState, isManualDirectionOverride]);

  // Position Sizing Calculation
  const sizingCalculation = useMemo(() => {
    const equity = accountSize;
    const maxRiskDollars = equity * (riskPercent / 100);
    const slDist = customStopDistance > 0 ? customStopDistance : Math.abs(auditEntry - auditSl);
    const spec = getAssetSpec(selectedAsset, auditEntry || currentQuote.price);
    const pipUnit = spec.pipUnit;
    const dollarPerPipPerStandardLot = spec.dollarPerPipPerLot;

    const stopPips = slDist > 0 ? slDist / pipUnit : 50;
    const standardLots = stopPips > 0 ? Number((maxRiskDollars / (stopPips * dollarPerPipPerStandardLot)).toFixed(2)) : 0.1;
    const microLots = Number((standardLots * 10).toFixed(1));

    // Kelly Criterion calculation (f* = (p*b - q)/b)
    const winRate = 0.58; // institutional baseline win rate
    const rrRatio = auditResult?.realizedRiskReward || 2.5;
    const kellyFraction = (winRate * rrRatio - (1 - winRate)) / rrRatio;
    const kellySuggestedPercent = Number((Math.max(0, Math.min(0.04, kellyFraction * 0.35)) * 100).toFixed(2)); // half-Kelly safeguard

    return {
      maxRiskDollars,
      stopPips: Math.round(stopPips),
      standardLots: Math.max(0.01, standardLots),
      microLots: Math.max(0.1, microLots),
      kellySuggestedPercent,
      potentialProfitDollars: Number((maxRiskDollars * rrRatio).toFixed(2))
    };
  }, [accountSize, riskPercent, customStopDistance, auditEntry, auditSl, selectedAsset, auditResult]);

  // Render D3 SVG Candlestick & Institutional ICT / Kronos Overlay Chart
  useEffect(() => {
    if (chartEngine !== 'kronos_d3') return;
    if (!chartSvgRef.current || candleSeries.length === 0) return;

    const svg = d3.select(chartSvgRef.current);
    svg.selectAll('*').remove();

    const isLight = theme === 'light';
    const containerWidth = chartContainerRef.current?.clientWidth || chartWidth || 800;
    const width = Math.max(320, containerWidth);
    const height = 430;

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height)
      .attr('preserveAspectRatio', 'xMidYMid meet');

    const margin = { top: 25, right: 80, bottom: 25, left: 12 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Background defs and gradients
    const defs = svg.append('defs');

    // Kronos Fan Gradient
    const coneGrad = defs
      .append('linearGradient')
      .attr('id', 'kronosConeD3Grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');
    coneGrad.append('stop').attr('offset', '0%').attr('stop-color', '#A855F7').attr('stop-opacity', isLight ? 0.35 : 0.45);
    coneGrad.append('stop').attr('offset', '100%').attr('stop-color', '#38BDF8').attr('stop-opacity', isLight ? 0.08 : 0.12);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale: band scale for candles, reserving room for forward forecast cone
    const forecastStepCount = showKronosCone ? 8 : 0;
    const totalSlots = candleSeries.length + forecastStepCount;
    const slotDomain = Array.from({ length: totalSlots }, (_, i) => String(i));

    const xScale = d3
      .scaleBand()
      .domain(slotDomain)
      .range([0, innerWidth])
      .padding(0.24);

    // Y Scale: price extent with padding including FVG and liquidity extremes
    const candleLows = candleSeries.map((d) => d.low);
    const candleHighs = candleSeries.map((d) => d.high);
    const allPrices = [
      ...candleLows,
      ...candleHighs,
      currentQuote.price,
      liquidityMetrics.sessionHigh,
      liquidityMetrics.sessionLow,
      liquidityMetrics.bullishFvg.bottom,
      liquidityMetrics.bearishFvg.top
    ];

    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const pricePadding = Math.max(0.001, (maxPrice - minPrice) * 0.08);

    const yScale = d3
      .scaleLinear()
      .domain([minPrice - pricePadding, maxPrice + pricePadding])
      .range([innerHeight, 0]);

    // Horizontal Grid Lines
    const yTicks = yScale.ticks(7);
    const gridColor = isLight ? '#E2E8F0' : '#1E293B';
    const textColor = isLight ? '#64748B' : '#94A3B8';

    g.selectAll('.y-grid')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', gridColor)
      .attr('stroke-dasharray', '2,4')
      .attr('stroke-width', 1);

    // 1. Fair Value Gaps (FVG) Shaded Imbalance Zones
    if (showFvg) {
      // Bullish FVG (Demand / Discount Imbalance)
      const bullTopY = yScale(liquidityMetrics.bullishFvg.top);
      const bullBottomY = yScale(liquidityMetrics.bullishFvg.bottom);
      const bullHeight = Math.max(4, Math.abs(bullBottomY - bullTopY));

      const fvgStartX = xScale(String(Math.floor(candleSeries.length * 0.45))) || 0;
      const fvgWidth = innerWidth - fvgStartX;

      g.append('rect')
        .attr('x', fvgStartX)
        .attr('y', Math.min(bullTopY, bullBottomY))
        .attr('width', fvgWidth)
        .attr('height', bullHeight)
        .attr('fill', '#10B981')
        .attr('fill-opacity', isLight ? 0.16 : 0.12)
        .attr('stroke', '#10B981')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '4,3')
        .attr('rx', 2);

      g.append('text')
        .attr('x', fvgStartX + 8)
        .attr('y', Math.min(bullTopY, bullBottomY) + 12)
        .attr('fill', isLight ? '#047857' : '#34D399')
        .attr('font-size', '10px')
        .attr('font-family', 'monospace')
        .attr('font-weight', 'bold')
        .text(`Bullish FVG (Demand Zone: ${liquidityMetrics.bullishFvg.bottom} - ${liquidityMetrics.bullishFvg.top})`);

      // Bearish FVG (Supply / Premium Imbalance)
      const bearTopY = yScale(liquidityMetrics.bearishFvg.top);
      const bearBottomY = yScale(liquidityMetrics.bearishFvg.bottom);
      const bearHeight = Math.max(4, Math.abs(bearBottomY - bearTopY));

      g.append('rect')
        .attr('x', fvgStartX)
        .attr('y', Math.min(bearTopY, bearBottomY))
        .attr('width', fvgWidth)
        .attr('height', bearHeight)
        .attr('fill', '#F43F5E')
        .attr('fill-opacity', isLight ? 0.16 : 0.12)
        .attr('stroke', '#F43F5E')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '4,3')
        .attr('rx', 2);

      g.append('text')
        .attr('x', fvgStartX + 8)
        .attr('y', Math.min(bearTopY, bearBottomY) + 12)
        .attr('fill', isLight ? '#BE123C' : '#FDA4AF')
        .attr('font-size', '10px')
        .attr('font-family', 'monospace')
        .attr('font-weight', 'bold')
        .text(`Bearish FVG (Supply Zone: ${liquidityMetrics.bearishFvg.bottom} - ${liquidityMetrics.bearishFvg.top})`);
    }

    // 2. Buy-Side Liquidity (BSL) & Sell-Side Liquidity (SSL)
    if (showLiquidityLevels) {
      // BSL Session High
      const highY = yScale(liquidityMetrics.sessionHigh);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerWidth)
        .attr('y1', highY)
        .attr('y2', highY)
        .attr('stroke', '#F43F5E')
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '4,3');

      g.append('rect')
        .attr('x', 6)
        .attr('y', highY - 16)
        .attr('width', 170)
        .attr('height', 15)
        .attr('fill', isLight ? '#FFE4E6' : '#881337')
        .attr('rx', 3);

      g.append('text')
        .attr('x', 10)
        .attr('y', highY - 5)
        .attr('fill', isLight ? '#BE123C' : '#FECDD3')
        .attr('font-size', '9.5px')
        .attr('font-family', 'monospace')
        .attr('font-weight', 'bold')
        .text(`BSL: Session High (${liquidityMetrics.sessionHigh})`);

      // SSL Session Low
      const lowY = yScale(liquidityMetrics.sessionLow);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerWidth)
        .attr('y1', lowY)
        .attr('y2', lowY)
        .attr('stroke', '#10B981')
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '4,3');

      g.append('rect')
        .attr('x', 6)
        .attr('y', lowY + 2)
        .attr('width', 170)
        .attr('height', 15)
        .attr('fill', isLight ? '#D1FAE5' : '#064E3B')
        .attr('rx', 3);

      g.append('text')
        .attr('x', 10)
        .attr('y', lowY + 13)
        .attr('fill', isLight ? '#047857' : '#A7F3D0')
        .attr('font-size', '9.5px')
        .attr('font-family', 'monospace')
        .attr('font-weight', 'bold')
        .text(`SSL: Session Low (${liquidityMetrics.sessionLow})`);
    }

    // 3. VWAP Line
    if (showVwap) {
      const vwapLine = d3
        .line<CandleBar>()
        .x((_, i) => (xScale(String(i)) || 0) + xScale.bandwidth() / 2)
        .y((d) => yScale(d.vwap || d.close))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(candleSeries)
        .attr('fill', 'none')
        .attr('stroke', '#F59E0B')
        .attr('stroke-width', 2)
        .attr('d', vwapLine);

      // VWAP terminal marker
      const lastCandle = candleSeries[candleSeries.length - 1];
      const lastX = (xScale(String(candleSeries.length - 1)) || 0) + xScale.bandwidth() / 2;
      const lastVwapY = yScale(lastCandle.vwap || lastCandle.close);

      g.append('circle')
        .attr('cx', lastX)
        .attr('cy', lastVwapY)
        .attr('r', 3.5)
        .attr('fill', '#F59E0B');
    }

    // 4. Kronos Probabilistic Trajectory Fan Cone (Forward Projection)
    if (showKronosCone) {
      const lastIdx = candleSeries.length - 1;
      const startX = (xScale(String(lastIdx)) || 0) + xScale.bandwidth() / 2;
      const spot = currentQuote.price;
      const volRate = getAssetSpec(selectedAsset, spot).kronosConeVolRate;

      const upperPoints: [number, number][] = [[startX, yScale(spot)]];
      const lowerPoints: [number, number][] = [[startX, yScale(spot)]];
      const medianPoints: [number, number][] = [[startX, yScale(spot)]];

      for (let s = 1; s <= forecastStepCount; s++) {
        const slotIdx = lastIdx + s;
        const xPos = (xScale(String(slotIdx)) || 0) + xScale.bandwidth() / 2;
        const spread = spot * volRate * Math.sqrt(s) * 1.5;
        const drift = tradeDirection === 'Buy' ? spot * volRate * s * 0.4 : -spot * volRate * s * 0.4;

        upperPoints.push([xPos, yScale(spot + drift + spread)]);
        lowerPoints.push([xPos, yScale(spot + drift - spread)]);
        medianPoints.push([xPos, yScale(spot + drift)]);
      }

      // Shaded Cone Area
      const conePolygon = [...upperPoints, ...lowerPoints.reverse()];
      const pathData = 'M' + conePolygon.map((p) => p.join(',')).join('L') + 'Z';

      g.append('path')
        .attr('d', pathData)
        .attr('fill', 'url(#kronosConeD3Grad)')
        .attr('stroke', '#A855F7')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3,3');

      // Center Forecast Trajectory
      const medianLine = d3.line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(d3.curveMonotoneX);
      g.append('path')
        .datum(medianPoints)
        .attr('fill', 'none')
        .attr('stroke', '#38BDF8')
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '5,3')
        .attr('d', medianLine);

      // Trajectory Label
      const endMedian = medianPoints[medianPoints.length - 1];
      g.append('text')
        .attr('x', endMedian[0] - 8)
        .attr('y', endMedian[1] - 8)
        .attr('fill', tradeDirection === 'Sell' ? '#FDA4AF' : '#C084FC')
        .attr('font-size', '9.5px')
        .attr('font-family', 'monospace')
        .attr('font-weight', 'bold')
        .attr('text-anchor', 'end')
        .text(`Kronos Cone (${tradeDirection === 'Buy' ? 'Bullish' : 'Bearish'} ±1.5σ)`);
    }

    // 5. Candlesticks (Wick + Body)
    candleSeries.forEach((bar, i) => {
      const x = (xScale(String(i)) || 0) + xScale.bandwidth() / 2;
      const isUp = bar.close >= bar.open;
      const color = isUp ? (isLight ? '#059669' : '#10B981') : (isLight ? '#E11D48' : '#F43F5E');

      // Wick
      g.append('line')
        .attr('x1', x)
        .attr('x2', x)
        .attr('y1', yScale(bar.high))
        .attr('y2', yScale(bar.low))
        .attr('stroke', color)
        .attr('stroke-width', 1.3);

      // Body
      const bodyY = yScale(Math.max(bar.open, bar.close));
      const bodyH = Math.max(1.8, Math.abs(yScale(bar.open) - yScale(bar.close)));
      g.append('rect')
        .attr('x', xScale(String(i)) || 0)
        .attr('y', bodyY)
        .attr('width', xScale.bandwidth())
        .attr('height', bodyH)
        .attr('fill', color)
        .attr('rx', 0.5);
    });

    // 6. Current Spot Price Level (Dashed with Right Axis Highlight Flag)
    const currentY = yScale(currentQuote.price);
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', currentY)
      .attr('y2', currentY)
      .attr('stroke', '#38BDF8')
      .attr('stroke-width', 1.3)
      .attr('stroke-dasharray', '3,3');

    const isYield = selectedAsset.includes('02Y') || selectedAsset.includes('10Y');
    const isEur = selectedAsset.includes('EUR') || selectedAsset.includes('GBP');
    const formatPriceText = (val: number) => {
      if (isYield) return `${val.toFixed(2)}%`;
      if (isEur) return val.toFixed(4);
      return val.toFixed(2);
    };

    // Right-hand Price Axis Labels
    yTicks.forEach((tickVal) => {
      g.append('text')
        .attr('x', innerWidth + 6)
        .attr('y', yScale(tickVal) + 3)
        .attr('fill', textColor)
        .attr('font-size', '9.5px')
        .attr('font-family', 'monospace')
        .text(formatPriceText(tickVal));
    });

    // Spot Price Highlight Flag
    g.append('rect')
      .attr('x', innerWidth + 4)
      .attr('y', currentY - 9)
      .attr('width', margin.right - 8)
      .attr('height', 18)
      .attr('fill', '#0284C7')
      .attr('rx', 3);

    g.append('text')
      .attr('x', innerWidth + 8)
      .attr('y', currentY + 3.5)
      .attr('fill', '#FFFFFF')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold')
      .text(formatPriceText(currentQuote.price));

    // 7. Interactive Hairline Crosshair & Tooltip Overlay
    const hairLine = g
      .append('line')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', isLight ? '#94A3B8' : '#64748B')
      .attr('stroke-dasharray', '2,2')
      .attr('stroke-width', 1)
      .style('opacity', 0);

    const hudGroup = g.append('g').style('opacity', 0);
    const hudRect = hudGroup.append('rect').attr('rx', 4).attr('height', 20);
    const hudText = hudGroup
      .append('text')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold')
      .attr('y', 14);

    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair')
      .on('pointermove', function (event) {
        const [mx] = d3.pointer(event, g.node());
        if (mx < 0 || mx > innerWidth) {
          hairLine.style('opacity', 0);
          hudGroup.style('opacity', 0);
          return;
        }

        // Find closest candle
        let closestIdx = 0;
        let minDiff = Infinity;
        candleSeries.forEach((_, idx) => {
          const cx = (xScale(String(idx)) || 0) + xScale.bandwidth() / 2;
          const diff = Math.abs(cx - mx);
          if (diff < minDiff) {
            minDiff = diff;
            closestIdx = idx;
          }
        });

        const bar = candleSeries[closestIdx];
        if (!bar) return;

        const candleX = (xScale(String(closestIdx)) || 0) + xScale.bandwidth() / 2;
        hairLine.attr('x1', candleX).attr('x2', candleX).style('opacity', 1);

        const txt = `${bar.time} | O:${formatPriceText(bar.open)} H:${formatPriceText(bar.high)} L:${formatPriceText(bar.low)} C:${formatPriceText(bar.close)} | Vol:${bar.volume} | VWAP:${formatPriceText(bar.vwap || bar.close)}`;
        hudText
          .text(txt)
          .attr('fill', isLight ? '#0F172A' : '#F8FAFC')
          .attr('x', 8);

        const textBBox = hudText.node()?.getComputedTextLength() || 280;
        const rectWidth = textBBox + 16;
        const hudX = Math.min(Math.max(0, candleX - rectWidth / 2), innerWidth - rectWidth);

        hudRect
          .attr('x', hudX)
          .attr('y', 2)
          .attr('width', rectWidth)
          .attr('fill', isLight ? '#F1F5F9' : '#0F172A')
          .attr('stroke', isLight ? '#CBD5E1' : '#334155');

        hudText.attr('x', hudX + 8);
        hudGroup.style('opacity', 1);
      })
      .on('pointerleave', function () {
        hairLine.style('opacity', 0);
        hudGroup.style('opacity', 0);
      });
  }, [
    chartEngine,
    candleSeries,
    chartWidth,
    currentQuote.price,
    selectedAsset,
    showVwap,
    showFvg,
    showLiquidityLevels,
    showKronosCone,
    theme,
    tradeDirection,
    liquidityMetrics,
    kronosChartFeed
  ]);

  const handleQuickLogTrade = () => {
    if (onLogTrade) {
      onLogTrade({
        asset: currentQuote.name || selectedAsset,
        direction: tradeDirection,
        notes: `Technical Terminal Setup: Entry @ ${auditEntry} | Verified SL @ ${auditSl} (outside 15m noise) | TP @ ${auditTp} | Structure: ${liquidityMetrics.structureState} | Macro Alignment: ${macroVerdict.macroBias} (${sharedMacro.activeRegime})`,
        riskReward: `1:${auditResult?.realizedRiskReward || '2.5'}`
      });
    }
  };

  const handleRefreshQuotesManual = async () => {
    setIsSyncingQuotes(true);
    try {
      await refreshMarketQuotes();
      setOhlcvRefreshKey((k) => k + 1);
    } finally {
      setIsSyncingQuotes(false);
    }
  };

  const handleSaveBrokerOverride = () => {
    const val = parseFloat(customPriceInput);
    if (!isNaN(val) && val > 0) {
      setCustomPriceOverride(selectedAsset, val);
      setIsEditingCustomPrice(false);
    }
  };

  const handleResetBrokerOverride = () => {
    clearCustomPriceOverride(selectedAsset);
    setIsEditingCustomPrice(false);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-2.5 sm:px-6 py-2.5 sm:py-5 space-y-3 sm:space-y-4 text-left select-none pb-24">
      {/* ===================================================================== */}
      {/* TOP HEADER & LIVE QUOTE STRIP (OPTIMIZED FOR MOBILE & DESKTOP)        */}
      {/* ===================================================================== */}
      <div className="bg-gradient-to-br from-[#12151C] to-[#0A0C10] border border-white/10 rounded-2xl p-3 sm:p-5 relative overflow-hidden shadow-lg space-y-3">
        {/* Header Title Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/30 flex items-center justify-center shrink-0">
              <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Technical Terminal
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Order-Flow Engine
                </span>
              </div>
              <p className="hidden sm:block text-xs text-slate-400 font-medium">
                TradingView multi-timeframe charts, Fair Value Gaps (FVG), Session VWAP, and Kronos volatility cones.
              </p>
            </div>
          </div>

          {/* Live Quote Flash on Mobile Header */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs sm:text-sm font-bold font-mono text-emerald-400">
              {currentQuote.symbol.includes('02Y') || currentQuote.symbol.includes('10Y')
                ? `${currentQuote.price.toFixed(2)}%`
                : currentQuote.symbol.includes('EUR') || currentQuote.symbol.includes('GBP')
                ? currentQuote.price.toFixed(4)
                : currentQuote.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span
              className={`text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded font-mono ${
                currentQuote.changePct >= 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
              }`}
            >
              {currentQuote.changePct >= 0 ? '+' : ''}
              {currentQuote.changePct}%
            </span>
          </div>
        </div>

        {/* Live Market Relay Ribbon with Broker Match Override */}
        <div className="bg-slate-950/80 border border-sky-500/25 rounded-xl px-2.5 sm:px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-mono shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <div className="hidden sm:flex items-center gap-1 bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 rounded text-[10px] font-bold text-sky-300 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              <span>LIVE</span>
            </div>
            <span className="text-white font-bold text-xs sm:text-sm truncate">
              {currentQuote.name}
            </span>
            {currentQuote.source === 'CUSTOM_OVERRIDE' && (
              <span className="text-[10px] text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded shrink-0">
                Custom CFD
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isEditingCustomPrice ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="any"
                  value={customPriceInput}
                  onChange={(e) => setCustomPriceInput(e.target.value)}
                  placeholder="Price"
                  className="w-20 sm:w-28 px-2 py-0.5 bg-slate-900 border border-sky-500/50 rounded text-xs text-white font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveBrokerOverride}
                  className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingCustomPrice(false)}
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
                    setCustomPriceInput(String(currentQuote.price));
                    setIsEditingCustomPrice(true);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] sm:text-[11px] font-medium text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1"
                  title="Match your broker's specific TradingView/CFD quote"
                >
                  <SlidersHorizontal className="w-3 h-3 text-slate-400" />
                  <span className="hidden sm:inline">Match Broker CFD</span>
                  <span className="sm:hidden">Match CFD</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefreshQuotesManual}
                  disabled={isSyncingQuotes}
                  className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                  title="Refresh live quotes"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingQuotes ? 'animate-spin text-sky-400' : ''}`} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Multi-Asset Switcher Chips (Clean Scrollable Touch Strip) */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 relative z-10 -mx-1 px-1">
          {[
            { id: 'XAUUSD', label: 'Gold', full: 'Gold (XAU/USD)' },
            { id: 'US100', label: 'Nasdaq 100', full: 'Nasdaq 100 (NQ)' },
            { id: 'US30', label: 'Dow Jones', full: 'Dow Jones (US30)' },
            { id: 'US02Y', label: '2Y Yield', full: 'US 2-Year Yield (US02Y)' },
            { id: 'US10Y', label: '10Y Yield', full: 'US 10-Year Yield (US10Y)' },
            { id: 'EURUSD', label: 'EUR/USD', full: 'EUR / USD' },
            { id: 'GBPUSD', label: 'GBP/USD', full: 'GBP / USD' },
            { id: 'USDJPY', label: 'USD/JPY', full: 'USD / JPY' },
            { id: 'DXY', label: 'DXY', full: 'Dollar Index' },
            { id: 'BTCUSD', label: 'Bitcoin', full: 'Bitcoin (BTC)' }
          ].map((item) => {
            const isSelected = selectedAsset === item.id;
            const q = quotes[item.id] || getLiveMarketQuote(item.id);
            const isYield = item.id.includes('02Y') || item.id.includes('10Y');
            const isEurOrGbp = item.id.includes('EUR') || item.id.includes('GBP');
            const isJpyOrDxy = item.id.includes('JPY') || item.id === 'DXY';
            const displayVal = isYield
              ? `${q.price.toFixed(2)}%`
              : isEurOrGbp
              ? q.price.toFixed(4)
              : isJpyOrDxy
              ? q.price.toFixed(2)
              : Math.round(q.price).toLocaleString();

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedAsset(item.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-sky-500/20 border-sky-500/40 text-white shadow-sm ring-1 ring-sky-400/40'
                    : 'bg-black/30 border-white/5 text-slate-400 hover:text-slate-200 hover:border-white/10'
                }`}
              >
                <span className="sm:hidden">{item.label}</span>
                <span className="hidden sm:inline">{item.full}</span>
                <span className="font-mono text-emerald-400 font-bold text-[11px]">
                  {displayVal}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB CONTENT SECTION                                                   */}
      {/* ===================================================================== */}

      {/* 1. CANDLESTICK & TECHNICAL CHART VIEW */}
      {activeTab === 'chart' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-3 sm:p-5 space-y-3 shadow-md">
            {/* Chart Toolbar: Dual Mode Engine (TradingView vs Kronos D3) + Timeframes */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Engine Selector */}
                <div className="inline-flex items-center p-0.5 rounded-lg bg-black/50 border border-white/10 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setChartEngine('tradingview')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                      chartEngine === 'tradingview'
                        ? 'bg-sky-500 text-white font-bold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <BarChart3 className="w-3 h-3" />
                    <span>TradingView Pro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChartEngine('kronos_d3');
                      setTimeframe('1D');
                    }}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                      chartEngine === 'kronos_d3'
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Kronos / FVG Overlay</span>
                  </button>
                </div>

                {/* Timeframe selector: Locked to 1D Daily for Kronos to preserve TradingView market structure; Multi-timeframe for TradingView */}
                {chartEngine === 'kronos_d3' ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs font-mono text-amber-300">
                    <span className="font-bold px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] tracking-wide">
                      1D
                    </span>
                    <span className="text-[11px] font-semibold text-amber-200">Daily Market Structure</span>
                    <span className="hidden md:inline text-[10px] text-amber-400/80">• Synced with TradingView</span>
                  </div>
                ) : (
                  <div className="flex items-center bg-black/40 border border-white/10 p-0.5 rounded-lg text-xs font-mono">
                    {(['5m', '15m', '1h', '4h', '1D'] as const).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                          timeframe === tf ? 'bg-sky-500 text-white font-bold' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* D3 Overlays (Visible when Kronos D3 engine is active) */}
              {chartEngine === 'kronos_d3' && (
                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                  <button
                    type="button"
                    onClick={() => setShowVwap(!showVwap)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition cursor-pointer ${
                      showVwap ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    VWAP
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFvg(!showFvg)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition cursor-pointer ${
                      showFvg ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    FVG (Gaps)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLiquidityLevels(!showLiquidityLevels)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition cursor-pointer ${
                      showLiquidityLevels ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    BSL/SSL
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowKronosCone(!showKronosCone)}
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono transition cursor-pointer ${
                      showKronosCone ? 'bg-purple-500/20 border-purple-500/40 text-purple-300 font-bold' : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    K-Cone (±1.5σ)
                  </button>
                </div>
              )}
            </div>

            {/* CHART CANVAS: TRADINGVIEW ADVANCED WIDGET OR KRONOS D3 CANVAS */}
            {chartEngine === 'tradingview' ? (
              <TradingViewWidget
                symbol={selectedAsset}
                interval={timeframe === '5m' ? '5' : timeframe === '15m' ? '15' : timeframe === '1h' ? '60' : timeframe === '4h' ? '240' : 'D'}
                theme={theme}
              />
            ) : (
              <div
                ref={chartContainerRef}
                className={`w-full overflow-hidden rounded-xl border relative transition-colors ${
                  theme === 'light' ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#090C12] border-white/10 shadow-inner'
                }`}
              >
                {/* Educational Overlay Legend Strip */}
                <div className={`px-3 py-1.5 border-b text-[10px] sm:text-[11px] font-mono flex items-center justify-between flex-wrap gap-1 ${
                  theme === 'light' ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-black/30 border-white/10 text-slate-400'
                }`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1 font-bold text-amber-400">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      {timeframe} Market Structure ({ohlcvSourceLabel})
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-emerald-500 font-semibold">Green: Discount FVG</span>
                    <span className="text-rose-500 font-semibold">Red: Premium FVG</span>
                    <span className="text-amber-500 font-semibold">Yellow: VWAP</span>
                    <span className="text-purple-400 font-semibold">Purple: Kronos Forecast Cone</span>
                  </div>
                  <span className="text-[10px] text-sky-400 font-mono hidden md:inline">
                    {currentQuote.symbol}: {currentQuote.symbol.includes('02Y') || currentQuote.symbol.includes('10Y') ? `${currentQuote.price.toFixed(2)}%` : currentQuote.price.toLocaleString()}
                  </span>
                </div>

                <svg ref={chartSvgRef} width="100%" height={430} className="w-full block" />
              </div>
            )}

            {/* Quick Order Execution & Setup Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-white/10">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-slate-400">
                  VWAP: <strong className="text-amber-400">
                    {selectedAsset.includes('02Y') || selectedAsset.includes('10Y') ? `${liquidityMetrics.currentVwap.toFixed(2)}%` : liquidityMetrics.currentVwap}
                  </strong>
                </span>
                <span className="text-slate-400">
                  BSL: <strong className="text-rose-400">
                    {selectedAsset.includes('02Y') || selectedAsset.includes('10Y') ? `${liquidityMetrics.sessionHigh.toFixed(2)}%` : liquidityMetrics.sessionHigh}
                  </strong>
                </span>
                <span className="text-slate-400">
                  SSL: <strong className="text-emerald-400">
                    {selectedAsset.includes('02Y') || selectedAsset.includes('10Y') ? `${liquidityMetrics.sessionLow.toFixed(2)}%` : liquidityMetrics.sessionLow}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold ${
                    macroVerdict.macroBias === 'Bullish'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : macroVerdict.macroBias === 'Bearish'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  }`}
                  title={macroVerdict.reason}
                >
                  Macro: {macroVerdict.macroBias} ({sharedMacro.activeRegime})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsManualDirectionOverride(true);
                    setTradeDirection(tradeDirection === 'Buy' ? 'Sell' : 'Buy');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition cursor-pointer border ${
                    tradeDirection === 'Buy'
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                      : 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                  }`}
                  title="Toggle setup direction (click Sync Macro to return to Macro Terminal bias)"
                >
                  {tradeDirection === 'Buy' ? '▲ BUY' : '▼ SELL'}
                </button>
                {isManualDirectionOverride && macroVerdict.direction !== 'Wait' && macroVerdict.direction !== tradeDirection && (
                  <button
                    type="button"
                    onClick={() => setIsManualDirectionOverride(false)}
                    className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[10px] font-mono font-bold text-amber-300 transition cursor-pointer"
                    title="Reset direction back to Macro Terminal consensus"
                  >
                    Sync Macro ({macroVerdict.direction})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAuditorModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-xs font-bold text-indigo-300 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Audit SL</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickLogTrade}
                  className="px-3 py-1.5 rounded-xl bg-brand-green hover:bg-brand-green/90 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-md"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Log to Journal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. KRONOS QUANT PROBABILISTIC FAN */}
      {activeTab === 'kronos' && (
        <div className="space-y-4">
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-[#B388FF] bg-[#7C4DFF]/15 border border-[#7C4DFF]/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#B388FF]" />
                  Kronos Neural Foundation Model
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                  Autoregressive K-Line Trajectory Fan ({currentQuote.name})
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Regime: <strong className="text-white">{sharedMacro.activeRegime}</strong> · Macro Bias:{' '}
                <strong className={macroVerdict.macroBias === 'Bullish' ? 'text-emerald-400' : macroVerdict.macroBias === 'Bearish' ? 'text-rose-400' : 'text-amber-400'}>
                  {macroVerdict.macroBias}
                </strong>
              </span>
            </div>

            <KronosTrajectoryCanvas
              asset={selectedAsset}
              currentPrice={currentQuote.price}
              macroBias={isManualDirectionOverride ? (tradeDirection === 'Buy' ? 'Bullish' : 'Bearish') : macroVerdict.macroBias}
              regime={sharedMacro.activeRegime}
              onSelectSafeStopLoss={(safeSl) => {
                setAuditSl(safeSl);
              }}
            />
          </div>
        </div>
      )}

      {/* 3. LIQUIDITY & FAIR VALUE GAPS FORENSICS */}
      {activeTab === 'liquidity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Liquidity Sweep Levels */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <span className="text-xs font-bold text-white uppercase font-mono flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  Order-Flow Resting Liquidity Pools
                </span>
                <span className="text-[11px] font-mono text-slate-400">{selectedAsset}</span>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-black/40 border border-rose-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-rose-400 font-bold">Buy-Side Liquidity (BSL)</span>
                    <span className="text-white font-bold">{liquidityMetrics.sessionHigh}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Resting breakout buy-stops above session high. Distance: <strong>{liquidityMetrics.bslDistancePips} pips</strong>.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-emerald-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-400 font-bold">Sell-Side Liquidity (SSL)</span>
                    <span className="text-white font-bold">{liquidityMetrics.sessionLow}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Resting stop-loss pool below session low. Distance: <strong>{liquidityMetrics.sslDistancePips} pips</strong>.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-amber-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-400 font-bold">Volume Weighted Average Price (VWAP)</span>
                    <span className="text-white font-bold">{liquidityMetrics.currentVwap}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Institutional fair-value benchmark. Current status: <strong className="text-white">{liquidityMetrics.structureState.replace(/_/g, ' ')}</strong>.
                  </p>
                </div>
              </div>
            </div>

            {/* Fair Value Gaps (FVG) Matrix */}
            <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <span className="text-xs font-bold text-white uppercase font-mono flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Active Fair Value Gaps (FVG)
                </span>
                <span className="text-[11px] font-mono text-emerald-400">{timeframe} Timeframe</span>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-black/40 border border-emerald-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-400 font-bold">Bullish FVG (Discount)</span>
                    <span className="text-slate-300">
                      {liquidityMetrics.bullishFvg.bottom} – {liquidityMetrics.bullishFvg.top}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Institutional buy imbalance. Recommended discount retest entry for high-probability longs.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-rose-500/25 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-rose-400 font-bold">Bearish FVG (Premium)</span>
                    <span className="text-slate-300">
                      {liquidityMetrics.bearishFvg.bottom} – {liquidityMetrics.bearishFvg.top}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Institutional sell imbalance. Target objective for short scalps or upside exhaustion reversal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. PRE-TRADE STOP LOSS & NOISE AUDITOR */}
      {activeTab === 'auditor' && (
        <div className="space-y-4">
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-amber-400 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <Shield className="w-3 h-3 text-amber-400" />
                  Pre-Trade Noise Auditor
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                  Intraday ATR Sweep & Stop-Loss Noise Verification ({selectedAsset})
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Prevents stop-outs caused by normal 15m microstructure wick noise
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Entry Price</span>
                <input
                  type="number"
                  step="any"
                  value={auditEntry}
                  onChange={(e) => setAuditEntry(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#0E131F] border border-white/15 rounded px-2.5 py-1 text-sm font-mono font-bold text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Planned Stop Loss</span>
                <input
                  type="number"
                  step="any"
                  value={auditSl}
                  onChange={(e) => setAuditSl(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#0E131F] border border-white/15 rounded px-2.5 py-1 text-sm font-mono font-bold text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Planned Take Profit</span>
                <input
                  type="number"
                  step="any"
                  value={auditTp}
                  onChange={(e) => setAuditTp(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#0E131F] border border-white/15 rounded px-2.5 py-1 text-sm font-mono font-bold text-white"
                />
              </div>
            </div>

            {auditResult && (
              <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3 font-mono">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        auditResult.isStopInsideNoise
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      }`}
                    >
                      {auditResult.isStopInsideNoise ? 'DANGER: STOP INSIDE NOISE' : 'OPTIMAL: STOP OUTSIDE NOISE'}
                    </span>
                    <span className="text-xs text-slate-300">Sweep Risk: {auditResult.sweepRiskPercent}%</span>
                  </div>

                  <div className="text-xs text-slate-300">
                    Realized R:R: <strong className="text-emerald-400">1:{auditResult.realizedRiskReward}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">15m Noise Band (ATR Buffer):</span>
                    <span className="text-slate-200">
                      {auditResult.noiseBand.lower} – {auditResult.noiseBand.upper} (±{auditResult.noiseBand.bufferPips} pips)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Recommended Safe Stop:</span>
                    <span className="text-emerald-400 font-bold">{auditResult.recommendedSafeStopLoss}</span>
                  </div>
                </div>

                {auditResult.isStopInsideNoise && (
                  <button
                    type="button"
                    onClick={() => setAuditSl(auditResult.recommendedSafeStopLoss)}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>⚡ Snap Stop Loss to Safe Zone ({auditResult.recommendedSafeStopLoss})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. INSTITUTIONAL POSITION SIZER */}
      {activeTab === 'sizer' && (
        <div className="space-y-4">
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <DollarSign className="w-3 h-3 text-emerald-400" />
                  Institutional Risk & Kelly Sizer
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                  Fixed-Fractional & Kelly Criterion Lot Calculator
                </h3>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-xs font-mono text-emerald-400 block font-semibold">
                  Source: {riskSourceLabel}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Max Daily Loss Cap: ${maxDailyLossDollars.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Account Equity ($)</span>
                <input
                  type="number"
                  step="500"
                  value={accountSize}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setAccountSize(val);
                    setRiskSourceLabel('Manual Override');
                    void saveUserMacroState({ accountSize: val });
                  }}
                  className="w-full bg-[#0E131F] border border-white/15 rounded px-2.5 py-1 text-sm font-mono font-bold text-white tabular-nums"
                />
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Risk Per Trade (%)</span>
                <div className="flex items-center gap-1">
                  {[0.5, 1.0, 1.5, 2.0].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRiskPercent(r);
                        setRiskSourceLabel('Manual Override');
                        void saveUserMacroState({ riskPercent: r });
                      }}
                      className={`px-2 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                        riskPercent === r ? 'bg-emerald-500 text-slate-950' : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Stop Loss Distance</span>
                <div className="text-sm font-mono font-bold text-white py-1 tabular-nums">
                  {sizingCalculation.stopPips} pips / points
                </div>
              </div>
            </div>

            {/* Sizing Output Card */}
            <div className="p-4 rounded-xl bg-black/50 border border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 text-[11px] block">Max Dollar Risk:</span>
                <span className={`font-bold text-sm tabular-nums ${sizingCalculation.maxRiskDollars > maxDailyLossDollars * 0.5 ? 'text-amber-400' : 'text-rose-400'}`}>
                  ${sizingCalculation.maxRiskDollars.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 text-[11px] block">Standard Lots:</span>
                <span className="text-emerald-400 font-bold text-sm tabular-nums">{sizingCalculation.standardLots} lots</span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 text-[11px] block">Micro Lots / Minis:</span>
                <span className="text-sky-400 font-bold text-sm tabular-nums">{sizingCalculation.microLots} units</span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 text-[11px] block">Half-Kelly Suggestion:</span>
                <span className="text-[#B388FF] font-bold text-sm tabular-nums">{sizingCalculation.kellySuggestedPercent}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAPE & REAL-TIME RELAYS */}
      {activeTab === 'tape' && (
        <div className="space-y-4">
          <div className="bg-[#0E131F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest font-extrabold text-sky-400 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                  <Activity className="w-3 h-3 text-sky-400" />
                  Live Market Price Tape
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                  Cross-Asset Exchange & COMEX Futures Quotes
                </h3>
              </div>
              <button
                type="button"
                onClick={handleRefreshQuotesManual}
                disabled={isSyncingQuotes}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingQuotes ? 'animate-spin text-sky-400' : ''}`} />
                <span>{isSyncingQuotes ? 'Syncing...' : 'Sync Live Tape'}</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 text-[11px]">
                    <th className="py-2 px-3">Symbol</th>
                    <th className="py-2 px-3">Name</th>
                    <th className="py-2 px-3 text-right">Relayed Price</th>
                    <th className="py-2 px-3 text-right">24h Change</th>
                    <th className="py-2 px-3 text-right">Day High</th>
                    <th className="py-2 px-3 text-right">Day Low</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(Object.entries(quotes) as [string, MarketQuote][]).map(([sym, q]) => (
                    <tr key={sym} className="hover:bg-white/[0.02] transition">
                      <td className="py-2.5 px-3 font-bold text-white">{sym}</td>
                      <td className="py-2.5 px-3 text-slate-300 font-sans">{q.name}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-400">
                        {sym.includes('02Y') || sym.includes('10Y')
                          ? `${q.price.toFixed(2)}%`
                          : sym.includes('EUR') || sym.includes('GBP')
                          ? q.price.toFixed(4)
                          : q.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-bold ${q.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {q.changePct >= 0 ? '+' : ''}
                        {q.changePct}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-400">
                        {q.high
                          ? sym.includes('02Y') || sym.includes('10Y')
                            ? `${q.high.toFixed(2)}%`
                            : sym.includes('EUR') || sym.includes('GBP')
                            ? q.high.toFixed(4)
                            : q.high.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-400">
                        {q.low
                          ? sym.includes('02Y') || sym.includes('10Y')
                            ? `${q.low.toFixed(2)}%`
                            : sym.includes('EUR') || sym.includes('GBP')
                            ? q.low.toFixed(4)
                            : q.low.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAsset(sym);
                            setActiveTab('chart');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[11px] font-semibold transition cursor-pointer"
                        >
                          View Chart →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FLOATING BOTTOM NAVIGATION BAR (MATCHING MACRO & GUARD JOURNALS)     */}
      {/* ===================================================================== */}
      <div
        id="technical-navigation-bar"
        className="fixed bottom-0 left-0 w-full bg-[#0B0E14]/90 backdrop-blur-xl border-t border-white/[0.07] py-1.5 px-2 z-20 shadow-[0_-8px_30px_rgba(0,0,0,0.6)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-6 gap-1 items-center">
          {[
            { tabId: 'chart', icon: BarChart3, label: 'Chart' },
            { tabId: 'kronos', icon: Sparkles, label: 'Kronos' },
            { tabId: 'liquidity', icon: Layers, label: 'Liquidity' },
            { tabId: 'auditor', icon: Shield, label: 'Auditor' },
            { tabId: 'sizer', icon: DollarSign, label: 'Sizer' },
            { tabId: 'tape', icon: Activity, label: 'Tape' }
          ].map((item) => {
            const isActive = activeTab === item.tabId;
            return (
              <button
                key={item.tabId}
                type="button"
                onClick={() => {
                  setActiveTab(item.tabId as TechnicalTab);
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
                    isActive ? 'stroke-[2.25] text-sky-400 scale-105' : 'stroke-[1.75]'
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
                  <span className="absolute -top-1.5 w-5 h-0.5 rounded-full bg-gradient-to-r from-sky-400 to-emerald-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kronos Pre-Trade Stop Loss Auditor Modal */}
      {isAuditorModalOpen && (
        <KronosRiskAuditor
          asset={selectedAsset}
          direction={tradeDirection}
          entryPrice={auditEntry}
          stopLoss={auditSl}
          takeProfit={auditTp}
          timeframe={timeframe}
          macroBias={isManualDirectionOverride ? (tradeDirection === 'Buy' ? 'Bullish' : 'Bearish') : macroVerdict.macroBias}
          onApplySafeStop={(safeSl) => {
            setAuditSl(safeSl);
            setIsAuditorModalOpen(false);
          }}
          onClose={() => setIsAuditorModalOpen(false)}
        />
      )}
    </div>
  );
};
