import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import {
  fetchKronosTrajectoryForecast,
  KronosForecastResult,
  KronosForecastPoint,
  getKronosBridgeConfig,
  getAssetBasePrice
} from '../lib/kronosService';
import { getLiveMarketQuote, subscribeToMarketQuotes } from '../lib/marketPriceService';

interface KronosTrajectoryCanvasProps {
  asset?: string;
  currentPrice?: number;
  macroBias?: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted' | string;
  surpriseDelta?: number;
  regime?: string;
  compact?: boolean;
  onSelectSafeStopLoss?: (safeSl: number) => void;
}

export const KronosTrajectoryCanvas: React.FC<KronosTrajectoryCanvasProps> = ({
  asset = 'XAUUSD',
  currentPrice: initialCurrentPrice,
  macroBias = 'Neutral',
  surpriseDelta = 0,
  regime = 'REFLATION',
  compact = false,
  onSelectSafeStopLoss
}) => {
  const [selectedAsset, setSelectedAsset] = useState<string>(asset);
  const [timeframe, setTimeframe] = useState<'5m' | '15m' | '1h' | '4h' | '1D'>('15m');
  const [horizonBars, setHorizonBars] = useState<number>(24);
  const [showSamplePaths, setShowSamplePaths] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [forecast, setForecast] = useState<KronosForecastResult | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<KronosForecastPoint | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(700);
  const [quotesTick, setQuotesTick] = useState<number>(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to live / 1D relayed market quote updates
  useEffect(() => {
    return subscribeToMarketQuotes(() => {
      setQuotesTick((t) => t + 1);
    });
  }, []);

  // Sync prop asset if changed from outside
  useEffect(() => {
    setSelectedAsset(asset);
  }, [asset]);

  const normalizeKronosSymbol = (raw: string): string => {
    const clean = String(raw || 'XAUUSD').toUpperCase().replace(/[\s\/-]/g, '');
    if (clean.includes('XAU') || clean.includes('GOLD')) return 'XAUUSD';
    if (clean.includes('US100') || clean.includes('NAS') || clean.includes('NQ') || clean.includes('NDX')) return 'US100';
    if (clean.includes('US30') || clean.includes('DOW') || clean.includes('DJI')) return 'US30';
    if (clean.includes('EUR')) return 'EURUSD';
    if (clean.includes('GBP')) return 'GBPUSD';
    if (clean.includes('JPY')) return 'USDJPY';
    if (clean.includes('BTC')) return 'BTCUSD';
    if (clean.includes('US02Y') || clean.includes('US2Y') || clean === '2Y') return 'US02Y';
    if (clean.includes('US10Y') || clean === 'US10' || clean === '10Y') return 'US10Y';
    if (clean.includes('DXY') || clean === 'USD' || clean.includes('DOLLAR')) return 'DXY';
    return clean || 'XAUUSD';
  };

  const formatKronosPrice = (rawAsset: string, val: number, forCorridor = false): string => {
    const norm = normalizeKronosSymbol(rawAsset);
    if (norm === 'EURUSD' || norm === 'GBPUSD') return val.toFixed(4);
    if (norm === 'US02Y' || norm === 'US10Y') return `${val.toFixed(3)}%`;
    if (norm === 'USDJPY' || norm === 'DXY') return val.toFixed(2);
    return val.toFixed(forCorridor ? 1 : 2);
  };

  // Compute effective current price for selected asset using live/relayed feeds
  const effectiveCurrentPrice = useMemo(() => {
    const livePrice = getAssetBasePrice(selectedAsset);
    if (selectedAsset === asset && typeof initialCurrentPrice === 'number' && initialCurrentPrice > 0) {
      const norm = normalizeKronosSymbol(selectedAsset);
      if (norm === 'XAUUSD' && initialCurrentPrice < 3500) return livePrice;
      if (norm === 'US100' && initialCurrentPrice < 22000) return livePrice;
      if (norm === 'US30' && initialCurrentPrice < 45000) return livePrice;
      return initialCurrentPrice;
    }
    return livePrice;
  }, [selectedAsset, asset, initialCurrentPrice, quotesTick]);

  // Observe container dimensions for 100% responsive D3 SVG redraw
  useEffect(() => {
    if (!containerRef.current) return;
    const updateSize = () => {
      if (containerRef.current) {
        const w = containerRef.current.clientWidth;
        if (w > 0) setContainerWidth(w);
      }
    };
    updateSize();

    const ro = new ResizeObserver(() => {
      updateSize();
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Fetch forecast data when inputs change
  const loadForecast = async () => {
    setLoading(true);
    try {
      const res = await fetchKronosTrajectoryForecast({
        asset: selectedAsset,
        currentPrice: effectiveCurrentPrice,
        timeframe,
        horizonBars,
        macroBias,
        surpriseDelta,
        regime
      });
      setForecast(res);
    } catch (err) {
      console.error('Failed to load Kronos forecast:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForecast();
  }, [selectedAsset, effectiveCurrentPrice, timeframe, horizonBars, macroBias, surpriseDelta, regime]);

  // Render D3 SVG visualization
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || !forecast || forecast.forecastPoints.length === 0) return;

    const container = containerRef.current;
    const width = Math.max(300, containerWidth || container.clientWidth || 700);
    const height = compact ? 260 : 360;
    const margin = { top: 24, right: 65, bottom: 34, left: 65 };
    const innerWidth = Math.max(100, width - margin.left - margin.right);
    const innerHeight = Math.max(100, height - margin.top - margin.bottom);

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const points = forecast.forecastPoints;

    // Scales
    const xScale = d3
      .scaleLinear()
      .domain([0, points.length - 1])
      .range([0, innerWidth]);

    const anchorPrice = forecast.currentPrice || effectiveCurrentPrice;
    const allPrices: number[] = [anchorPrice];
    points.forEach((p) => {
      allPrices.push(p.upperExtreme, p.lowerExtreme, p.p10, p.p90, p.p50);
    });
    if (showSamplePaths && forecast.samplePaths) {
      forecast.samplePaths.forEach((sp) => {
        sp.points.forEach((pt) => allPrices.push(pt));
      });
    }

    const minPrice = d3.min(allPrices) || anchorPrice * 0.98;
    const maxPrice = d3.max(allPrices) || anchorPrice * 1.02;
    const pricePadding = Math.max((maxPrice - minPrice) * 0.08, anchorPrice * 0.002);

    const yScale = d3
      .scaleLinear()
      .domain([minPrice - pricePadding, maxPrice + pricePadding])
      .range([innerHeight, 0]);

    // Gridlines
    const yTicks = yScale.ticks(6);
    g.selectAll('.y-grid')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#1E293B')
      .attr('stroke-dasharray', '2,4')
      .attr('stroke-width', 1);

    // Current Price Baseline
    const currentY = yScale(anchorPrice);
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', currentY)
      .attr('y2', currentY)
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '4,4');

    g.append('text')
      .attr('x', innerWidth + 6)
      .attr('y', currentY + 4)
      .attr('fill', '#E2E8F0')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace')
      .attr('font-weight', '600')
      .text(formatKronosPrice(selectedAsset, anchorPrice));

    // Outer Percentile Fan: P10 to P90
    const areaOuter = d3
      .area<KronosForecastPoint>()
      .x((d) => xScale(d.step))
      .y0((d) => yScale(d.p10))
      .y1((d) => yScale(d.p90))
      .curve(d3.curveMonotoneX);

    // Gradient definitions
    const defs = svg.append('defs');

    const gradOuter = defs
      .append('linearGradient')
      .attr('id', 'kronosOuterGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');
    gradOuter.append('stop').attr('offset', '0%').attr('stop-color', '#6366F1').attr('stop-opacity', 0.22);
    gradOuter.append('stop').attr('offset', '100%').attr('stop-color', '#8B5CF6').attr('stop-opacity', 0.08);

    const gradInner = defs
      .append('linearGradient')
      .attr('id', 'kronosInnerGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');
    gradInner.append('stop').attr('offset', '0%').attr('stop-color', '#38BDF8').attr('stop-opacity', 0.35);
    gradInner.append('stop').attr('offset', '100%').attr('stop-color', '#38BDF8').attr('stop-opacity', 0.15);

    // Draw Outer Fan
    g.append('path')
      .datum(points)
      .attr('fill', 'url(#kronosOuterGrad)')
      .attr('d', areaOuter);

    // Inner Percentile Cone: P25 to P75
    const areaInner = d3
      .area<KronosForecastPoint>()
      .x((d) => xScale(d.step))
      .y0((d) => yScale(d.p25))
      .y1((d) => yScale(d.p75))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'url(#kronosInnerGrad)')
      .attr('d', areaInner);

    // P90 Bound Line
    const lineP90 = d3
      .line<KronosForecastPoint>()
      .x((d) => xScale(d.step))
      .y((d) => yScale(d.p90))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', '#818CF8')
      .attr('stroke-width', 1)
      .attr('stroke-opacity', 0.6)
      .attr('stroke-dasharray', '3,3')
      .attr('d', lineP90);

    // P10 Bound Line
    const lineP10 = d3
      .line<KronosForecastPoint>()
      .x((d) => xScale(d.step))
      .y((d) => yScale(d.p10))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', '#818CF8')
      .attr('stroke-width', 1)
      .attr('stroke-opacity', 0.6)
      .attr('stroke-dasharray', '3,3')
      .attr('d', lineP10);

    // Draw Ghost Sample Paths if active
    if (showSamplePaths && forecast.samplePaths) {
      forecast.samplePaths.forEach((sp) => {
        const linePath = d3
          .line<number>()
          .x((_, i) => xScale(i))
          .y((d) => yScale(d))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(sp.points)
          .attr('fill', 'none')
          .attr('stroke', sp.color)
          .attr('stroke-width', 1.2)
          .attr('stroke-opacity', 0.45)
          .attr('d', linePath);
      });
    }

    // Median Trajectory Line (P50)
    const lineP50 = d3
      .line<KronosForecastPoint>()
      .x((d) => xScale(d.step))
      .y((d) => yScale(d.p50))
      .curve(d3.curveMonotoneX);

    const isBullish = (points[points.length - 1]?.p50 || 0) >= anchorPrice;
    const medianColor = isBullish ? '#10B981' : '#F43F5E';

    g.append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', medianColor)
      .attr('stroke-width', 2.4)
      .attr('d', lineP50);

    // Safe Stop Loss reference marker
    if (forecast.metrics.recommendedSafeStopLoss) {
      const safeSlY = yScale(forecast.metrics.recommendedSafeStopLoss);
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerWidth)
        .attr('y1', safeSlY)
        .attr('y2', safeSlY)
        .attr('stroke', '#F59E0B')
        .attr('stroke-dasharray', '2,3')
        .attr('stroke-width', 1.2);

      g.append('text')
        .attr('x', innerWidth + 6)
        .attr('y', safeSlY + 4)
        .attr('fill', '#F59E0B')
        .attr('font-size', '9px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '700')
        .text(`SL ${formatKronosPrice(selectedAsset, forecast.metrics.recommendedSafeStopLoss)}`);
    }

    // Axes
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(Math.min(6, points.length))
      .tickFormat((i) => points[Number(i)]?.timeLabel || '');

    const yAxis = d3
      .axisLeft(yScale)
      .ticks(6)
      .tickFormat((d) => formatKronosPrice(selectedAsset, Number(d), true));

    const gX = g
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);

    gX.select('.domain').attr('stroke', '#334155');
    gX.selectAll('.tick line').attr('stroke', '#334155');
    gX.selectAll('.tick text')
      .attr('fill', '#94A3B8')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    const gY = g.append('g').call(yAxis);
    gY.select('.domain').attr('stroke', '#334155');
    gY.selectAll('.tick line').attr('stroke', '#334155');
    gY.selectAll('.tick text')
      .attr('fill', '#94A3B8')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    // Interactive Hover Overlay
    const focusLine = g
      .append('line')
      .attr('stroke', '#94A3B8')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '2,2')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .style('display', 'none');

    const focusDot = g
      .append('circle')
      .attr('r', 4.5)
      .attr('fill', medianColor)
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.5)
      .style('display', 'none');

    const overlay = g
      .append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair');

    overlay
      .on('mousemove', (event) => {
        const [mx] = d3.pointer(event);
        const step = Math.round(xScale.invert(mx));
        const clampedStep = Math.max(0, Math.min(points.length - 1, step));
        const pt = points[clampedStep];
        if (!pt) return;

        setHoveredPoint(pt);
        const xPos = xScale(clampedStep);
        const yPos = yScale(pt.p50);

        focusLine.attr('x1', xPos).attr('x2', xPos).style('display', null);
        focusDot.attr('cx', xPos).attr('cy', yPos).style('display', null);
      })
      .on('mouseleave', () => {
        setHoveredPoint(null);
        focusLine.style('display', 'none');
        focusDot.style('display', 'none');
      });
  }, [forecast, showSamplePaths, compact, containerWidth]);

  const p50Change = useMemo(() => {
    if (!forecast || !forecast.forecastPoints.length) return 0;
    const end = forecast.forecastPoints[forecast.forecastPoints.length - 1].p50;
    const base = forecast.currentPrice || effectiveCurrentPrice;
    return Number((((end - base) / base) * 100).toFixed(2));
  }, [forecast, effectiveCurrentPrice]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-none overflow-hidden">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 bg-slate-950 border-b border-slate-800 gap-2">
        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs font-mono font-bold tracking-wider text-slate-100 uppercase">
            Kronos Neural Trajectory
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-indigo-950 text-indigo-300 border border-indigo-800">
            {forecast?.source === 'KRONOS_PYTHON_BRIDGE' ? 'PYTHON GPU BRIDGE' : 'QUANT MONTE CARLO (500)'}
          </span>
          <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
            {forecast?.latencyMs || 12}ms
          </span>
        </div>

        {/* Controls: Asset Switcher, Timeframe & Horizon */}
        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
          {/* Quick Asset Switcher */}
          <div className="flex bg-slate-900 border border-slate-800 p-0.5 overflow-x-auto scrollbar-none max-w-full">
            {[
              { id: 'XAUUSD', label: 'GOLD' },
              { id: 'US100', label: 'NQ' },
              { id: 'US30', label: 'DOW' },
              { id: 'EURUSD', label: 'EUR' },
              { id: 'GBPUSD', label: 'GBP' },
              { id: 'USDJPY', label: 'JPY' },
              { id: 'DXY', label: 'DXY' },
              { id: 'BTCUSD', label: 'BTC' }
            ].map((a) => {
              const q = getLiveMarketQuote(a.id);
              const isSelected = normalizeKronosSymbol(selectedAsset) === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedAsset(a.id)}
                  className={`px-2 py-0.5 text-[10px] font-mono font-bold transition-colors flex items-center gap-1 shrink-0 ${
                    isSelected
                      ? 'bg-indigo-900/90 text-indigo-200 border-b border-indigo-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{a.label}</span>
                  <span className="text-[9px] font-normal opacity-80">
                    {a.id === 'EURUSD' || a.id === 'GBPUSD'
                      ? q.price.toFixed(4)
                      : a.id === 'USDJPY' || a.id === 'DXY'
                      ? q.price.toFixed(2)
                      : Math.round(q.price)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Timeframe Pills */}
          <div className="flex bg-slate-900 border border-slate-800 p-0.5">
            {(['5m', '15m', '1h', '4h', '1D'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-0.5 text-[10px] font-mono transition-colors ${
                  timeframe === tf
                    ? 'bg-slate-800 text-slate-100 font-bold border-b border-indigo-500'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Horizon Bars */}
          <div className="flex bg-slate-900 border border-slate-800 p-0.5">
            {([12, 24, 48] as const).map((hb) => (
              <button
                key={hb}
                onClick={() => setHorizonBars(hb)}
                className={`px-1.5 py-0.5 text-[10px] font-mono transition-colors ${
                  horizonBars === hb
                    ? 'bg-slate-800 text-cyan-300 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {hb}b
              </button>
            ))}
          </div>

          {/* Sample Paths Toggle */}
          <button
            onClick={() => setShowSamplePaths(!showSamplePaths)}
            className={`px-2 py-1 text-[10px] font-mono border transition-colors ${
              showSamplePaths
                ? 'bg-indigo-950/60 border-indigo-700 text-indigo-300'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title="Toggle individual Monte Carlo simulation paths"
          >
            Paths
          </button>

          {/* Refresh / Re-sample */}
          <button
            onClick={loadForecast}
            disabled={loading}
            className="px-2 py-1 text-[10px] font-mono bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            title="Re-sample 500 Monte Carlo paths"
          >
            {loading ? '...' : '↻ Sample'}
          </button>
        </div>
      </div>

      {/* Trajectory Canvas Container */}
      <div ref={containerRef} className="relative w-full bg-slate-950/60 p-1">
        <svg ref={svgRef} className="w-full select-none" />

        {/* Dynamic Hover Tooltip HUD */}
        {hoveredPoint && (
          <div className="absolute top-3 left-4 bg-slate-950/90 border border-slate-700 px-2.5 py-1.5 text-[11px] font-mono text-slate-200 shadow-xl pointer-events-none backdrop-blur-sm z-10">
            <div className="text-[10px] text-slate-400 border-b border-slate-800 pb-1 mb-1 flex justify-between gap-3">
              <span>STEP {hoveredPoint.step}</span>
              <span className="text-slate-300 font-bold">{hoveredPoint.timeLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
              <span className="text-slate-400">Median (P50):</span>
              <span className="text-right font-bold text-slate-100">{formatKronosPrice(selectedAsset, hoveredPoint.p50)}</span>

              <span className="text-indigo-400">P90 Ceiling:</span>
              <span className="text-right text-indigo-300 font-bold">{formatKronosPrice(selectedAsset, hoveredPoint.p90)}</span>

              <span className="text-indigo-400">P10 Floor:</span>
              <span className="text-right text-indigo-300 font-bold">{formatKronosPrice(selectedAsset, hoveredPoint.p10)}</span>

              <span className="text-slate-400">Delta vs Spot:</span>
              <span
                className={`text-right font-bold ${
                  hoveredPoint.p50 >= effectiveCurrentPrice ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {hoveredPoint.p50 >= effectiveCurrentPrice ? '+' : ''}
                {(((hoveredPoint.p50 - effectiveCurrentPrice) / effectiveCurrentPrice) * 100).toFixed(2)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Institutional Telemetry HUD */}
      {forecast && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-px bg-slate-800 border-t border-slate-800 text-[11px] font-mono">
          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Median Target</div>
            <div className="text-slate-100 font-bold text-sm">
              {formatKronosPrice(selectedAsset, forecast.metrics.medianTargetPrice)}
            </div>
            <div className={`text-[10px] ${p50Change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {p50Change >= 0 ? '+' : ''}
              {p50Change}% ({forecast.horizonBars}b)
            </div>
          </div>

          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">P10 - P90 Corridor</div>
            <div className="text-indigo-300 font-bold">
              {formatKronosPrice(selectedAsset, forecast.metrics.p10FloorPrice, true)} – {formatKronosPrice(selectedAsset, forecast.metrics.p90CeilingPrice, true)}
            </div>
            <div className="text-[10px] text-slate-400">
              Width: {formatKronosPrice(selectedAsset, forecast.metrics.p90CeilingPrice - forecast.metrics.p10FloorPrice, true)}
            </div>
          </div>

          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Sweep Probability</div>
            <div
              className={`font-bold ${
                forecast.metrics.sweepProbabilityPct > 65
                  ? 'text-rose-400'
                  : forecast.metrics.sweepProbabilityPct > 45
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {forecast.metrics.sweepProbabilityPct}% Odds
            </div>
            <div className="text-[10px] text-slate-400">First 3 Bars Wick Risk</div>
          </div>

          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Noise Band</div>
            <div className="text-slate-200 font-bold">
              ±{forecast.metrics.noiseThresholdPips} pips
            </div>
            <div className="text-[10px] text-slate-400">Random Walk Zone</div>
          </div>

          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Safe SL Placement</div>
            <div className="text-amber-300 font-bold">
              {formatKronosPrice(selectedAsset, forecast.metrics.recommendedSafeStopLoss)}
            </div>
            {onSelectSafeStopLoss && (
              <button
                onClick={() => onSelectSafeStopLoss(forecast.metrics.recommendedSafeStopLoss)}
                className="text-[9px] text-indigo-400 hover:text-indigo-200 underline mt-0.5 block"
              >
                Apply to Ticket
              </button>
            )}
          </div>

          <div className="bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400 uppercase">Breakout Odds</div>
            <div className="flex items-center space-x-1.5 text-xs font-bold">
              <span className="text-emerald-400">▲{forecast.metrics.bullishBreakoutProbPct}%</span>
              <span className="text-slate-500">/</span>
              <span className="text-rose-400">▼{forecast.metrics.bearishBreakoutProbPct}%</span>
            </div>
            <div className="text-[10px] text-cyan-400 truncate">
              {forecast.metrics.regimeVolatilityState}
            </div>
          </div>
        </div>
      )}

      {/* Context Summary Banner */}
      {forecast && (
        <div className="px-3 py-1.5 bg-slate-950 border-t border-slate-900 text-[10px] font-mono text-slate-400 flex items-center justify-between">
          <span className="truncate pr-2">
            Conditioned on <span className="text-slate-200">{regime}</span> regime | Bias:{' '}
            <span
              className={
                macroBias === 'Bullish'
                  ? 'text-emerald-400 font-bold'
                  : macroBias === 'Bearish'
                  ? 'text-rose-400 font-bold'
                  : 'text-slate-300'
              }
            >
              {macroBias}
            </span>{' '}
            (Surprise Delta: {surpriseDelta >= 0 ? `+${surpriseDelta}` : surpriseDelta})
          </span>
          <span className="text-slate-500 flex-shrink-0">
            {forecast.modelVariant} • {forecast.forecastPoints.length} steps
          </span>
        </div>
      )}
    </div>
  );
};
