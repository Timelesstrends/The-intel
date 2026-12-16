import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import { TrendingUp, TrendingDown, Clock, BarChart3, Info, Calendar } from 'lucide-react';
import { Trade } from '../types';

interface PnLPerformanceTrendsChartProps {
  trades: Trade[];
  formatCurrencySymbol: () => string;
}

interface DayPnLData {
  date: Date;
  dateStr: string;
  label: string;
  dayPnL: number;
  cumulativePnL: number;
  winCount: number;
  lossCount: number;
  totalTrades: number;
  hasRealTrades: boolean;
}

export default function PnLPerformanceTrendsChart({
  trades,
  formatCurrencySymbol
}: PnLPerformanceTrendsChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [isLightMode, setIsLightMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('light-theme')
  );

  useEffect(() => {
    const syncTheme = () => {
      setIsLightMode(document.documentElement.classList.contains('light-theme'));
    };
    window.addEventListener('trademind-theme-changed', syncTheme);
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      window.removeEventListener('trademind-theme-changed', syncTheme);
      obs.disconnect();
    };
  }, []);

  const hasNoRealTrades = trades.length === 0;

  // --- COMPUTE 30 DAYS HISTORICAL PNL & CUMULATIVE TRENDS ---
  const getThirtyDayPnLData = (): DayPnLData[] => {
    const dates: Date[] = [];
    const oneDay = 24 * 60 * 60 * 1000;
    const today = new Date();
    
    // Create last 30 days in chronological order
    for (let i = 29; i >= 0; i--) {
      dates.push(new Date(today.getTime() - i * oneDay));
    }

    let runningCumulative = 0;

    return dates.map((dateObj, index) => {
      const dateStr = dateObj.toISOString().split('T')[0];
      const dayTrades = trades.filter(t => t.createdAt.split('T')[0] === dateStr);

      let dayPnL = 0;
      let winCount = 0;
      let lossCount = 0;
      let totalTrades = dayTrades.length;

      if (totalTrades > 0) {
        dayPnL = dayTrades.reduce((sum, t) => sum + t.profitLoss, 0);
        winCount = dayTrades.filter(t => t.profitLoss > 0).length;
        lossCount = dayTrades.filter(t => t.profitLoss < 0).length;
      } else if (hasNoRealTrades) {
         // Create a highly elegant and realistic synthetic P&L graph for demo purposes
         // Generates a steady progression with moderate drawdowns to showcase professional analytics
         const dateSeed = parseInt(dateStr.replace(/-/g, '')) % 100;
         // Generate base wave oscillation
         const cycleValue = 45 * Math.sin(index * 0.42) + 25 * Math.cos(index * 0.85);
         // Dynamic daily win/loss behavior
         const noiseResult = (dateSeed % 110) - 45; // results between -45 and +65
         
         const isSimulatedTradeDate = index % 3 !== 0 || index > 20; // 70% active days
         if (isSimulatedTradeDate) {
           dayPnL = Math.round(cycleValue + noiseResult + (index * 1.5));
           totalTrades = Math.max(1, (dateSeed % 4) + 1);
           winCount = dayPnL > 0 ? Math.ceil(totalTrades * 0.6) : Math.floor(totalTrades * 0.3);
           lossCount = totalTrades - winCount;
         } else {
           dayPnL = 0;
           totalTrades = 0;
           winCount = 0;
           lossCount = 0;
         }
      }

      runningCumulative += dayPnL;

      const dMonth = dateObj.toLocaleDateString('en-US', { month: 'short' });
      const dDay = dateObj.toLocaleDateString('en-US', { day: 'numeric' });

      return {
        date: dateObj,
        dateStr,
        label: `${dMonth} ${dDay}`,
        dayPnL,
        cumulativePnL: runningCumulative,
        winCount,
        lossCount,
        totalTrades,
        hasRealTrades: totalTrades > 0
      };
    });
  };

  const chartData = getThirtyDayPnLData();

  // Highlight key operational telemetry
  const totalNetResult = chartData[chartData.length - 1].cumulativePnL;
  const dailyPnLVals = chartData.map(d => d.dayPnL);
  const bestDay = Math.max(...dailyPnLVals, 0);
  const worstDay = Math.min(...dailyPnLVals, 0);
  
  // Calculate average daily result of active trading days
  const activeDays = chartData.filter(d => d.totalTrades > 0);
  const avgActiveDailyResult = activeDays.length > 0 
    ? activeDays.reduce((sum, d) => sum + d.dayPnL, 0) / activeDays.length 
    : 0;

  // Track Container Width using ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        if (entry.contentRect.width) {
          setContainerWidth(Math.max(280, entry.contentRect.width));
        }
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Use D3 to render the core data visualization layer
  useEffect(() => {
    if (!svgRef.current || chartData.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous layouts

    // Dimensions setup
    const height = 220;
    const margin = { top: 15, right: 15, bottom: 25, left: 45 };
    const width = containerWidth;
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // SCALES
    const xScale = d3.scaleTime()
      .domain(d3.extent(chartData, d => d.date) as [Date, Date])
      .range([0, chartWidth]);

    const cMax = d3.max(chartData, d => d.cumulativePnL) || 100;
    const cMin = d3.min(chartData, d => d.cumulativePnL) || -100;
    const cBuffer = Math.max(100, (cMax - cMin) * 0.15);
    
    const yCumulativeScale = d3.scaleLinear()
      .domain([cMin - cBuffer, cMax + cBuffer])
      .range([chartHeight, 0]);

    // Daily scale for bars (separate dual scale or balanced representation)
    const dMax = d3.max(chartData, d => Math.abs(d.dayPnL)) || 50;
    const yDailyScale = d3.scaleLinear()
      .domain([-dMax * 2, dMax * 2]) // Centered layout so bars reside elegant in the lower/mid region
      .range([chartHeight, 0]);

    // MAIN GROUP
    const mainGroup = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // DEFINE GRADIENTS
    const defs = svg.append('defs');

    // Positive Cumulative Area Gradient
    defs.append('linearGradient')
      .attr('id', 'cumulative-area-grad-pos')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%')
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#7C4DFF', opacity: 0.18 },
        { offset: '100%', color: '#7C4DFF', opacity: 0.0 }
      ])
      .enter().append('stop')
      .attr('offset', d => d.offset)
      .attr('stop-color', d => d.color)
      .attr('stop-opacity', d => d.opacity);

    // Negative Cumulative Area Gradient  
    defs.append('linearGradient')
      .attr('id', 'cumulative-area-grad-neg')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%')
      .selectAll('stop')
      .data([
        { offset: '0%', color: '#ef4444', opacity: 0.0 },
        { offset: '100%', color: '#ef4444', opacity: 0.18 }
      ])
      .enter().append('stop')
      .attr('offset', d => d.offset)
      .attr('stop-color', d => d.color)
      .attr('stop-opacity', d => d.opacity);

    // HORIZONTAL GRID LINES
    const yTicks = yCumulativeScale.ticks(5);
    mainGroup.append('g')
      .attr('class', 'grid-lines')
      .selectAll('line')
      .data(yTicks)
      .enter().append('line')
      .attr('x1', 0)
      .attr('x2', chartWidth)
      .attr('y1', d => yCumulativeScale(d))
      .attr('y2', d => yCumulativeScale(d))
      .attr('stroke', isLightMode ? '#0F172A' : '#ffffff')
      .attr('stroke-opacity', isLightMode ? 0.08 : 0.03)
      .attr('stroke-width', 0.75)
      .attr('stroke-dasharray', '2 4');

    // CENTER BASELINE FOR CUMULATIVE PNL (0 line)
    mainGroup.append('line')
      .attr('x1', 0)
      .attr('x2', chartWidth)
      .attr('y1', yCumulativeScale(0))
      .attr('y2', yCumulativeScale(0))
      .attr('stroke', isLightMode ? '#64748B' : '#ffffff')
      .attr('stroke-opacity', isLightMode ? 0.35 : 0.15)
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '1 2');

    // DRAW DAILY PNL BARS (BACKGROUND SEMI-TRANSPARENT LAYERS)
    const barWidth = Math.max(2, (chartWidth / chartData.length) * 0.45);
    
    mainGroup.append('g')
      .attr('class', 'daily-bars')
      .selectAll('rect')
      .data(chartData)
      .enter().append('rect')
      .attr('x', d => xScale(d.date) - barWidth / 2)
      .attr('y', d => d.dayPnL >= 0 ? yDailyScale(d.dayPnL) : yDailyScale(0))
      .attr('width', barWidth)
      .attr('height', d => Math.max(1, Math.abs(yDailyScale(d.dayPnL) - yDailyScale(0))))
      .attr('fill', d => d.dayPnL >= 0 ? '#7C4DFF' : '#ef4444')
      .attr('fill-opacity', 0.35)
      .attr('rx', 1.5);

    // DRAW CUMULATIVE SHADED AREAS 
    // Area Generator (Cumulative Curve)
    const cumulativeArea = d3.area<DayPnLData>()
      .x(d => xScale(d.date))
      .y0(yCumulativeScale(0))
      .y1(d => yCumulativeScale(d.cumulativePnL))
      .curve(d3.curveMonotoneX);

    // We split or render the cumulative area
    mainGroup.append('path')
      .datum(chartData)
      .attr('fill', totalNetResult >= 0 ? 'url(#cumulative-area-grad-pos)' : 'url(#cumulative-area-grad-neg)')
      .attr('d', cumulativeArea);

    // DRAW CUMULATIVE PATH LINE (HIGH CONTRAST)
    const cumulativeLine = d3.line<DayPnLData>()
      .x(d => xScale(d.date))
      .y(d => yCumulativeScale(d.cumulativePnL))
      .curve(d3.curveMonotoneX);

    mainGroup.append('path')
      .datum(chartData)
      .attr('fill', 'none')
      .attr('stroke', totalNetResult >= 0 ? '#7C4DFF' : '#ef4444')
      .attr('stroke-width', 2.25)
      .attr('stroke-linecap', 'round')
      .attr('d', cumulativeLine);

    // AXES
    // X Axis
    const xAxis = d3.axisBottom(xScale)
      .ticks(Math.min(6, Math.floor(containerWidth / 90)))
      .tickFormat(d => d3.timeFormat('%b %d')(d as Date));

    mainGroup.append('g')
      .attr('transform', `translate(0, ${chartHeight})`)
      .attr('class', 'x-axis')
      .call(xAxis)
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('.tick text')
        .attr('fill', '#64748b')
        .attr('font-size', '8.5px')
        .attr('font-family', 'var(--font-mono)')
        .attr('dy', '8px')
      )
      .call(g => g.selectAll('.tick line')
        .attr('stroke', '#334155')
        .attr('stroke-opacity', 0.3)
      );

    // Y Axis (Left, Cumulative PnL)
    const formatCurrencyCompact = (v: number) => {
      const symbol = formatCurrencySymbol();
      const sign = v >= 0 ? '+' : '-';
      const absV = Math.abs(v);
      if (absV >= 1000) {
        return `${sign}${symbol}${(absV / 1000).toFixed(1)}k`;
      }
      return `${sign}${symbol}${absV}`;
    };

    const yAxisLeft = d3.axisLeft(yCumulativeScale)
      .ticks(4)
      .tickFormat(d => formatCurrencyCompact(d as number));

    mainGroup.append('g')
      .attr('class', 'y-axis-left')
      .call(yAxisLeft)
      .call(g => g.select('.domain').remove())
      .call(g => g.selectAll('.tick text')
        .attr('fill', '#94a3b8')
        .attr('font-size', '8px')
        .attr('font-family', 'var(--font-mono)')
      )
      .call(g => g.selectAll('.tick line').remove());

    // DRAW CORRESPONDING HOT-DYNAMICS INTERACTIVE CURSOR LINE & NODE
    if (hoveredIdx !== null && hoveredIdx < chartData.length) {
      const d = chartData[hoveredIdx];
      const cx = xScale(d.date);
      const cy = yCumulativeScale(d.cumulativePnL);

      // Vertical helper guide line
      mainGroup.append('line')
        .attr('x1', cx)
        .attr('x2', cx)
        .attr('y1', 0)
        .attr('y2', chartHeight)
        .attr('stroke', isLightMode ? '#475569' : '#ffffff')
        .attr('stroke-width', 0.75)
        .attr('stroke-dasharray', '2.5 2.5')
        .attr('stroke-opacity', 0.4);

      // Cumulative Node Dot
      mainGroup.append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', 5.5)
        .attr('fill', d.cumulativePnL >= 0 ? '#7C4DFF' : '#ef4444')
        .attr('stroke', isLightMode ? '#0F172A' : '#ffffff')
        .attr('stroke-width', 1.5)
        .style('box-shadow', '0 0 10px rgba(124,77,255,0.5)');

      // Highlight active daily bar on hover with overlay border
      mainGroup.append('rect')
        .attr('x', cx - barWidth / 2 - 1)
        .attr('y', d.dayPnL >= 0 ? yDailyScale(d.dayPnL) - 1 : yDailyScale(0) - 1)
        .attr('width', barWidth + 2)
        .attr('height', Math.max(1, Math.abs(yDailyScale(d.dayPnL) - yDailyScale(0))) + 2)
        .attr('fill', 'none')
        .attr('stroke', isLightMode ? '#0F172A' : '#ffffff')
        .attr('stroke-width', 0.75)
        .attr('stroke-opacity', 0.85);
    }

  }, [chartData, containerWidth, hoveredIdx, isLightMode]);

  // Interactive event listener to locate the closest day based on mouse positioning
  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement> | React.TouchEvent<SVGSVGElement>) => {
    if (!svgRef.current || chartData.length === 0) return;

    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    
    let clientX = 0;
    if ('touches' in event) {
      if (event.touches.length > 0) {
        clientX = event.touches[0].clientX;
      } else return;
    } else {
      clientX = event.clientX;
    }

    const marginX = 45; // corresponds to margin.left
    const localX = clientX - rect.left - marginX;
    const chartWidth = containerWidth - marginX - 15; // margin.left + margin.right

    if (localX < 0 || localX > chartWidth) {
      setHoveredIdx(null);
      return;
    }

    // Map proportional spacing back to nearest 30 days index
    const ratio = localX / chartWidth;
    const idx = Math.min(chartData.length - 1, Math.max(0, Math.round(ratio * (chartData.length - 1))));
    setHoveredIdx(idx);
  };

  const activeFocusDay = hoveredIdx !== null ? chartData[hoveredIdx] : null;

  return (
    <div id="pnl-performance-trends-section" className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4 font-sans text-left relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-0 left-0 w-32 h-32 bg-[#7C4DFF]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header and Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-1 border-b border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#7C4DFF]" />
            <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">30-Day P&L Trends & Equity Growth</h3>
          </div>
          <p className="text-[10px] text-slate-400">Continuous D3 performance telemetry tracking cumulative yield delta.</p>
        </div>
        
        {/* Dynamic Badge indicating data source */}
        <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase ${
          !hasNoRealTrades 
            ? 'text-[#7C4DFF] bg-[#7C4DFF]/10 border-[#7C4DFF]/20' 
            : 'text-amber-500 bg-amber-500/10 border-amber-500/20'
        }`}>
          {!hasNoRealTrades ? "Synced Broker Ledger" : "Illustrative Growth Model"}
        </span>
      </div>

      {/* High-Impact Institutional Performance Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        
        {/* Metric 1 */}
        <div className="bg-[#121214] border border-white/5 rounded-xl p-2.5 text-left">
          <span className="text-[7.5px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Net Account Delta</span>
          <p className={`text-sm font-bold font-mono tracking-tight mt-0.5 ${totalNetResult >= 0 ? 'text-[#7C4DFF]' : 'text-red-500'}`}>
            {totalNetResult >= 0 ? '+' : ''}{formatCurrencySymbol()}{totalNetResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#121214] border border-white/5 rounded-xl p-2.5 text-left">
          <span className="text-[7.5px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Peak Equity Value</span>
          <p className="text-sm font-bold font-mono tracking-tight text-white mt-0.5">
            +{formatCurrencySymbol()}{(Math.max(...chartData.map(d => d.cumulativePnL)) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#121214] border border-white/5 rounded-xl p-2.5 text-left">
          <span className="text-[7.5px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Daily Active expectancy</span>
          <p className={`text-sm font-bold font-mono tracking-tight mt-0.5 ${avgActiveDailyResult >= 0 ? 'text-[#7C4DFF]' : 'text-red-500'}`}>
            {avgActiveDailyResult >= 0 ? '+' : ''}{formatCurrencySymbol()}{avgActiveDailyResult.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#121214] border border-white/5 rounded-xl p-2.5 text-left">
          <span className="text-[7.5px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Profit expect factor</span>
          <p className="text-sm font-bold font-mono tracking-tight text-[#7C4DFF] mt-0.5">
            {(() => {
              const totalGain = dailyPnLVals.filter(v => v > 0).reduce((sum, v) => sum + v, 0);
              const totalLoss = Math.abs(dailyPnLVals.filter(v => v < 0).reduce((sum, v) => sum + v, 0)) || 1;
              const factor = totalGain / totalLoss;
              return factor > 10 ? '10.0+' : factor.toFixed(2);
            })()}
          </p>
        </div>
      </div>

      {/* Visual Chart Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[8.5px] font-mono text-slate-500 pt-1">
        <label className="uppercase font-bold tracking-widest text-[8px] text-slate-450">CHART METRICS:</label>
        <span className="flex items-center gap-1.5 text-slate-350">
          <span className="w-2 h-2 rounded bg-[#7C4DFF]/30 border border-[#7C4DFF]/70" />
          <span>Cumulative Profit Yield (Equity Horizon)</span>
        </span>
        <span className="flex items-center gap-1.5 text-slate-350">
          <span className="w-1.5 h-3.5 bg-[#7C4DFF]/65 rounded-sm" />
          <span className="w-1.5 h-2 bg-[#ef4444]/65 rounded-sm -ml-0.5" />
          <span>Daily Scaled P&L Bars</span>
        </span>
        <span className="text-[7.5px] text-slate-500 italic ml-auto flex items-center gap-1">
          <Clock className="w-3 h-3 text-slate-500" />
          Last 30 Calendar Days
        </span>
      </div>

      {/* D3 Render Node Container */}
      <div 
        ref={containerRef} 
        className="relative bg-[#161618] rounded-2xl border border-white/5 p-3 select-none h-[225px]"
      >
        <svg
          ref={svgRef}
          className="w-full h-full cursor-crosshair touch-none"
          onMouseMove={handleMouseMove}
          onTouchMove={handleMouseMove}
          onMouseLeave={() => setHoveredIdx(null)}
          onTouchEnd={() => setHoveredIdx(null)}
        />

        {/* Tooltip Overlay displayed inside the D3 canvas bounds */}
        {hoveredIdx !== null && activeFocusDay && (
          <div
            className="absolute z-20 bg-[#0c0c0e]/95 border border-white/10 rounded-xl p-3 shadow-2xl space-y-1.5 w-48 pointer-events-none transition-all duration-75 text-left font-sans"
            style={{
              top: '50%',
              transform: 'translateY(-50%)',
              left: (hoveredIdx / chartData.length) * containerWidth > containerWidth / 2 
                ? `${((hoveredIdx / chartData.length) * containerWidth) - 215}px` 
                : `${((hoveredIdx / chartData.length) * containerWidth) + 55}px`
            }}
          >
            {/* Header: Date and Sync status */}
            <div className="flex justify-between items-center text-[9px] border-b border-white/5 pb-1 select-none font-mono">
              <span className="text-white font-bold">{activeFocusDay.label}</span>
              {activeFocusDay.hasRealTrades ? (
                <span className="bg-[#7C4DFF]/10 text-[#7C4DFF] text-[7px] px-1.5 py-0.25 rounded font-bold uppercase border border-[#7C4DFF]/25">
                  Synced
                </span>
              ) : (
                <span className="text-slate-500 text-[7px] uppercase font-bold">
                  Simulated
                </span>
              )}
            </div>

            {/* Content stats */}
            <div className="space-y-1 text-[8.5px] leading-relaxed">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Daily P&L Result:</span>
                <span className={`font-bold font-mono ${activeFocusDay.dayPnL > 0 ? 'text-[#00E676]' : activeFocusDay.dayPnL < 0 ? 'text-red-400' : 'text-slate-400'}`}>
                  {activeFocusDay.dayPnL > 0 ? '+' : ''}{formatCurrencySymbol()}{activeFocusDay.dayPnL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              
              <div className="flex justify-between items-center pb-1 border-b border-white/5">
                <span className="text-slate-400">Cumulative Growth:</span>
                <span className={`font-bold font-mono ${activeFocusDay.cumulativePnL >= 0 ? 'text-[#00E676]' : 'text-red-400'}`}>
                  {activeFocusDay.cumulativePnL >= 0 ? '+' : ''}{formatCurrencySymbol()}{activeFocusDay.cumulativePnL.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              {activeFocusDay.totalTrades > 0 ? (
                <div className="space-y-0.5 font-mono pt-0.5 text-[7.5px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Total Executions:</span>
                    <span className="text-white font-bold">{activeFocusDay.totalTrades}</span>
                  </div>
                  <div className="flex justify-between text-[#7C4DFF]/85">
                    <span>Winners / Success:</span>
                    <span>{activeFocusDay.winCount} trades</span>
                  </div>
                  <div className="flex justify-between text-red-400/85">
                    <span>Loss Drawdowns:</span>
                    <span>{activeFocusDay.lossCount} trades</span>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 text-[8px] italic pt-1 text-left">
                  No active session/trades logged on this calendar date.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Advisory explanation footer box */}
      <div className="bg-[#161618] border border-white/5 rounded-xl p-3 flex gap-2.5 items-start">
        <Info className="w-4 h-4 text-[#7C4DFF] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="text-[9.5px] font-bold text-white block uppercase font-mono">Statistical Behavioral Diagnostics:</span>
          <p className="text-[9px] text-slate-400 leading-normal">
            Your cumulative P&L growth is tightly correlated with strict adherence to behavioral boundaries (maintaining BCI above 70%). Check your session logs on high drawdown days—such as {chartData[chartData.indexOf(chartData.find(d => d.dayPnL === worstDay)!) || 0]?.label || 'the largest drawdown target'}—to verify if psychological bias compliances were violated.
          </p>
        </div>
      </div>
    </div>
  );
}
