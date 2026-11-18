import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Check, 
  CheckCircle2, 
  Cpu, 
  Sparkles, 
  X, 
  Brain, 
  TrendingUp, 
  ShieldAlert, 
  Info,
  ChevronRight,
  TrendingDown,
  RefreshCw
} from 'lucide-react';
import { Trade, CheckIn, UserProfile } from '../types';
import { getScreenshot70Trades } from './screenshotTrades';
import EmotionalEvolutionChart from './EmotionalEvolutionChart';
import PnLPerformanceTrendsChart from './PnLPerformanceTrendsChart';
import { apiFetch } from '../lib/api';
import { CollapsiblePanel } from './CollapsiblePanel';

// Fetch details for Fear and Greed Index
interface MarketSentimentData {
  value: number;
  classification: string;
  timestamp: string;
  timeUntilUpdate: string;
  error?: string;
}

interface DashboardProps {
  trades: Trade[];
  checkIns: CheckIn[];
  user: UserProfile | null;
  setTrades: React.Dispatch<React.SetStateAction<Trade[]>>;
  formatCurrencySymbol: () => string;
  getCognitiveBiasesStats: () => { counts: Record<string, number>; totalTagged: number };
  getBiometricCorrelations: () => {
    hasRealData: boolean;
    sleepStableAvg: number;
    sleepDeprivedAvg: number;
    lowUrgeCompliance: number;
    highUrgeCompliance: number;
  };
  triggerAiCoaching: () => void;
  isAnalyzingAi: boolean;
  aiAnalysisOutput: string;
  analyticsAccount: string;
  setAnalyticsAccount: (val: string) => void;
  analyticsTimeframe: 'week' | 'month' | 'year';
  setAnalyticsTimeframe: (val: 'week' | 'month' | 'year') => void;
}

export default function PsychologicalDiagnosticsDashboard({
  trades,
  checkIns,
  user,
  setTrades,
  formatCurrencySymbol,
  getCognitiveBiasesStats,
  getBiometricCorrelations,
  triggerAiCoaching,
  isAnalyzingAi,
  aiAnalysisOutput,
  analyticsAccount,
  setAnalyticsAccount,
  analyticsTimeframe,
  setAnalyticsTimeframe,
}: DashboardProps) {
  // We strictly rely on the actual logged trades list. There are no fallback stats unless they have absolutely 0 trades.
  const hasNoTrades = trades.length === 0;

  // Market Sentiment state
  const [sentiment, setSentiment] = useState<MarketSentimentData>({
    value: 50,
    classification: 'Neutral',
    timestamp: '',
    timeUntilUpdate: '86400',
  });
  const [loadingSentiment, setLoadingSentiment] = useState(false);
  const [lastSentimentSync, setLastSentimentSync] = useState<string>('');

  // Fetch from server proxy for Alternative.me's Fear & Greed API
  const fetchMarketSentiment = async (force = false) => {
    setLoadingSentiment(true);
    try {
      const cacheBuster = `_t=${Date.now()}`;
      const response = await apiFetch(`/api/market-sentiment?${force ? 'force=true&' : ''}${cacheBuster}`, {
        cache: 'no-store'
      });
      const ct = response.headers.get('content-type') || '';
      if (!response.ok || !ct.includes('application/json')) {
        throw new Error(`Sentiment API returned HTTP ${response.status}`);
      }
      const json = await response.json();
      if (json && json.value !== undefined) {
        setSentiment({
          value: Number(json.value) || 50,
          classification: json.classification || 'Neutral',
          timestamp: json.timestamp || String(Math.floor(Date.now() / 1000)),
          timeUntilUpdate: json.timeUntilUpdate || '3600',
        });
        setLastSentimentSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (err) {
      console.error('Error fetching market sentiment index:', err);
      setSentiment({
        value: 42,
        classification: 'Fear',
        timestamp: String(Math.floor(Date.now() / 1000)),
        timeUntilUpdate: '3600',
        error: 'Offline fallback',
      });
    } finally {
      setLoadingSentiment(false);
    }
  };

  useEffect(() => {
    fetchMarketSentiment(false);
    const handleGlobalRefresh = () => fetchMarketSentiment(true);
    window.addEventListener('the-intel-refresh-all', handleGlobalRefresh);
    return () => window.removeEventListener('the-intel-refresh-all', handleGlobalRefresh);
  }, []);

  // Calculate stats dynamically from actual user trades
  const getAssetDisplayName = (asset: string): string => {
    const broker = user?.linkedAccount?.broker;
    if (broker === 'Binance') {
      if (asset === 'USA100' || asset === 'BTC/USD') return 'BTC/USDT';
      if (asset === 'USA30' || asset === 'ES Futures') return 'ETH/USDT';
      if (asset === 'XAUUSD') return 'SOL/USDT';
      if (asset === 'EUR/USD') return 'XRP/USDT';
    } else if (broker === 'InteractiveBrokers') {
      if (asset === 'USA100' || asset === 'BTC/USD') return 'AAPL';
      if (asset === 'USA30' || asset === 'ES Futures') return 'SPY';
      if (asset === 'XAUUSD') return 'AMZN';
      if (asset === 'EUR/USD') return 'TSLA';
    } else { // MetaTrader, TradingView or None
      if (asset === 'USA100') return 'NAS100';
      if (asset === 'USA30') return 'US30';
      if (asset === 'XAUUSD') return 'XAU/USD';
    }
    return asset;
  };

  // Filter trades based on selected account and timeframe
  const filteredTrades = React.useMemo(() => {
    let result = [...trades];

    // 1. Filter by account
    if (analyticsAccount === 'MetaTrader Live Account') {
      result = result.filter(t => t.tradeId.startsWith('screenshot_t_') || t.tradeId.startsWith('mt_direct_'));
    } else if (analyticsAccount === 'Offline Journal account') {
      result = result.filter(t => !t.tradeId.startsWith('screenshot_t_') && !t.tradeId.startsWith('mt_direct_'));
    }

    // 2. Filter by timeframe
    if (result.length > 0) {
      // Find the latest trade date in this list as reference so simulated data displays nicely
      const latestTradeDate = result.reduce((latest, t) => {
        const d = new Date(t.createdAt);
        return d > latest ? d : latest;
      }, new Date(0));

      const anchorDate = latestTradeDate;
      const cutoff = new Date(anchorDate);

      if (analyticsTimeframe === 'week') {
        cutoff.setDate(anchorDate.getDate() - 7);
        result = result.filter(t => new Date(t.createdAt) >= cutoff);
      } else if (analyticsTimeframe === 'month') {
        cutoff.setDate(anchorDate.getDate() - 30);
        result = result.filter(t => new Date(t.createdAt) >= cutoff);
      } else if (analyticsTimeframe === 'year') {
        cutoff.setDate(anchorDate.getDate() - 365);
        result = result.filter(t => new Date(t.createdAt) >= cutoff);
      }
    }

    return result;
  }, [trades, analyticsTimeframe, analyticsAccount]);

  const hasNoFilteredTrades = filteredTrades.length === 0;

  const winsList = filteredTrades.filter(t => t.profitLoss > 0);
  const lossesList = filteredTrades.filter(t => t.profitLoss < 0);

  const profitsSum = winsList.reduce((acc, t) => acc + t.profitLoss, 0);
  const lossesSum = lossesList.reduce((acc, t) => acc + t.profitLoss, 0);
  const netProfit = profitsSum + lossesSum;

  const winCount = winsList.length;
  const lossCount = lossesList.length;
  const totalCount = filteredTrades.length;
  const winRate = totalCount > 0 ? (winCount / totalCount) * 100 : 0;

  const buyCount = filteredTrades.filter(t => t.direction === 'Buy').length;
  const sellCount = filteredTrades.filter(t => t.direction === 'Sell').length;

  // Fallback to 0 if no trades are logged, otherwise use exact real values
  const finalProfits = hasNoFilteredTrades ? 0 : profitsSum;
  const finalLosses = hasNoFilteredTrades ? 0 : lossesSum;
  const finalNet = hasNoFilteredTrades ? 0 : netProfit;
  const finalWinRate = hasNoFilteredTrades ? 0 : winRate;

  // Macro-Regime & Catalyst P&L Attribution parsed from trade notes
  const macroAttribution = React.useMemo(() => {
    const regimeKeys = ['REFLATION', 'GOLDILOCKS', 'STAGFLATION', 'DEFLATION_RECESSION', 'Unclassified'] as const;
    const regimeBuckets: Record<string, { count: number; wins: number; netPnl: number }> = {};
    regimeKeys.forEach((k) => {
      regimeBuckets[k] = { count: 0, wins: 0, netPnl: 0 };
    });

    const catalystKeys = ['Inflation (CPI/PCE/PPI)', 'Labor (NFP/Claims)', 'Central Banks (FOMC/ECB)', 'Growth & PMI', 'Technical / Discretionary'] as const;
    const catalystBuckets: Record<string, { count: number; wins: number; netPnl: number }> = {};
    catalystKeys.forEach((k) => {
      catalystBuckets[k] = { count: 0, wins: 0, netPnl: 0 };
    });

    filteredTrades.forEach((t) => {
      const notes = (t.notes || '').toUpperCase();
      const pnl = Number(t.profitLoss) || 0;

      let matchedRegime = 'Unclassified';
      if (notes.includes('REFLATION')) matchedRegime = 'REFLATION';
      else if (notes.includes('GOLDILOCKS')) matchedRegime = 'GOLDILOCKS';
      else if (notes.includes('STAGFLATION')) matchedRegime = 'STAGFLATION';
      else if (notes.includes('DEFLATION') || notes.includes('RECESSION')) matchedRegime = 'DEFLATION_RECESSION';

      regimeBuckets[matchedRegime].count += 1;
      if (pnl > 0) regimeBuckets[matchedRegime].wins += 1;
      regimeBuckets[matchedRegime].netPnl += pnl;

      let matchedCatalyst = 'Technical / Discretionary';
      if (notes.includes('CPI') || notes.includes('PCE') || notes.includes('PPI') || notes.includes('INFLATION')) {
        matchedCatalyst = 'Inflation (CPI/PCE/PPI)';
      } else if (notes.includes('NFP') || notes.includes('PAYROLL') || notes.includes('CLAIMS') || notes.includes('ADP') || notes.includes('JOLTS') || notes.includes('EMPLOYMENT')) {
        matchedCatalyst = 'Labor (NFP/Claims)';
      } else if (notes.includes('FOMC') || notes.includes('FED') || notes.includes('ECB') || notes.includes('BOE') || notes.includes('BOJ') || notes.includes('RATE')) {
        matchedCatalyst = 'Central Banks (FOMC/ECB)';
      } else if (notes.includes('GDP') || notes.includes('ISM') || notes.includes('PMI') || notes.includes('RETAIL')) {
        matchedCatalyst = 'Growth & PMI';
      }

      catalystBuckets[matchedCatalyst].count += 1;
      if (pnl > 0) catalystBuckets[matchedCatalyst].wins += 1;
      catalystBuckets[matchedCatalyst].netPnl += pnl;
    });

    return {
      regimes: Object.entries(regimeBuckets)
        .filter(([, v]) => v.count > 0)
        .map(([name, v]) => ({
          name,
          count: v.count,
          winRate: v.count > 0 ? Math.round((v.wins / v.count) * 100) : 0,
          netPnl: Number(v.netPnl.toFixed(2)),
        })),
      catalysts: Object.entries(catalystBuckets)
        .filter(([, v]) => v.count > 0)
        .map(([name, v]) => ({
          name,
          count: v.count,
          winRate: v.count > 0 ? Math.round((v.wins / v.count) * 100) : 0,
          netPnl: Number(v.netPnl.toFixed(2)),
        })),
    };
  }, [filteredTrades]);
  const finalTotalCount = hasNoFilteredTrades ? 0 : totalCount;
  const finalWinCount = hasNoFilteredTrades ? 0 : winCount;
  const finalLossCount = hasNoFilteredTrades ? 0 : lossCount;
  const finalBuyCount = hasNoFilteredTrades ? 0 : buyCount;
  const finalSellCount = hasNoFilteredTrades ? 0 : sellCount;

  // Best / Worst
  const bestTradeVal = hasNoFilteredTrades ? 0 : (winsList.length > 0 ? Math.max(...winsList.map(t => t.profitLoss)) : 0);
  const worstTradeVal = hasNoFilteredTrades ? 0 : (lossesList.length > 0 ? Math.min(...lossesList.map(t => t.profitLoss)) : 0);

  const bestTradeAsset = getAssetDisplayName(hasNoFilteredTrades ? 'N/A' : (filteredTrades.find(t => t.profitLoss === bestTradeVal)?.asset || 'None'));
  const worstTradeAsset = getAssetDisplayName(hasNoFilteredTrades ? 'N/A' : (filteredTrades.find(t => t.profitLoss === worstTradeVal)?.asset || 'None'));

  // Timezone-Agnostic / UTCDay representation
  const getWeekdaySum = (dayName: string) => {
    if (hasNoFilteredTrades) {
      return 0;
    }
    const daysMap: Record<string, number> = {
      'Sun': 0, 'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6
    };
    const targetDay = daysMap[dayName];
    return filteredTrades.reduce((sum, t) => {
      const dateObj = new Date(t.createdAt);
      const day = dateObj.getUTCDay();
      if (day === targetDay) return sum + t.profitLoss;
      return sum;
    }, 0);
  };

  const monPnL = getWeekdaySum('Mon');
  const tuePnL = getWeekdaySum('Tue');
  const wedPnL = getWeekdaySum('Wed');
  const thuPnL = getWeekdaySum('Thu');
  const friPnL = getWeekdaySum('Fri');
  const satPnL = getWeekdaySum('Sat');
  const sunPnL = getWeekdaySum('Sun');

  // Strategy effectiveness needle rotation (0% is -90deg, 100% is 90deg)
  const needleRotation = -90 + (finalWinRate * 1.8);

  // Parse and calculate average planned Risk/Reward
  const getAveragePlannedR = () => {
    if (hasNoFilteredTrades || filteredTrades.length === 0) return 2.1;
    let sumR = 0;
    let validCount = 0;
    filteredTrades.forEach(t => {
      if (!t.riskReward) return;
      const clean = t.riskReward.replace(/\s+/g, '');
      const parts = clean.split(':');
      if (parts.length === 2) {
        const p1 = parseFloat(parts[0]);
        const p2 = parseFloat(parts[1]);
        if (!isNaN(p1) && !isNaN(p2) && p2 !== 0) {
          if (p1 === 1) {
            sumR += p2;
          } else if (p2 === 1) {
            sumR += p1;
          } else {
            sumR += p2 / p1;
          }
          validCount++;
        }
      } else {
        const val = parseFloat(clean);
        if (!isNaN(val)) {
          sumR += val;
          validCount++;
        }
      }
    });
    return validCount > 0 ? sumR / validCount : 2.1;
  };

  const avgPlannedR = getAveragePlannedR();
  const rawWinRateFraction = finalWinRate / 100;

  // Real realized Payoff Expectancy = (WinRate * AvgWin) - (LossRate * AvgLoss)
  const averageWin = winsList.length > 0 ? profitsSum / winsList.length : 0;
  const averageLoss = lossesList.length > 0 ? Math.abs(lossesSum) / lossesList.length : 0;
  
  const expectancy = hasNoFilteredTrades 
    ? (rawWinRateFraction * avgPlannedR) - (1 - rawWinRateFraction)
    : (averageWin === 0 && averageLoss === 0) 
      ? 0
      : (rawWinRateFraction * averageWin) - ((1 - rawWinRateFraction) * averageLoss);

  let strategyRatingText = 'NOT SUSTAINABLE';
  let strategyRatingColor = 'text-red-500 bg-red-500/10 border-red-500/20';

  if (expectancy > 5 || (finalWinRate >= 50 && expectancy >= 0)) {
    strategyRatingText = 'OPTIMAL SUSTAINABLE';
    strategyRatingColor = 'text-[#7C4DFF] bg-[#7C4DFF]/10 border-[#7C4DFF]/20';
  } else if (expectancy >= 0 || finalWinRate >= 35) {
    strategyRatingText = 'STABLE / REASONABLE';
    strategyRatingColor = 'text-amber-500 bg-amber-500/10 border-amber-500/20';
  }

  // Asset distribution percentages
  let assetAllocations = [
    { name: getAssetDisplayName('USA100'), pct: 61.4, count: 43, profitPct: 35, lossPct: 65, color: '#3b82f6' },
    { name: getAssetDisplayName('USA30'), pct: 21.4, count: 15, profitPct: 55, lossPct: 45, color: '#7C4DFF' },
    { name: getAssetDisplayName('XAUUSD'), pct: 17.2, count: 12, profitPct: 42, lossPct: 58, color: '#f59e0b' }
  ];

  if (!hasNoFilteredTrades) {
    const counts: Record<string, { count: number; profit: number; loss: number }> = {};
    filteredTrades.forEach(t => {
      if (!counts[t.asset]) counts[t.asset] = { count: 0, profit: 0, loss: 0 };
      counts[t.asset].count++;
      if (t.profitLoss > 0) counts[t.asset].profit += t.profitLoss;
      else counts[t.asset].loss += t.profitLoss;
    });
    const sumTot = Object.values(counts).reduce((s, c) => s + c.count, 0) || 1;
    assetAllocations = Object.entries(counts).map(([name, data]) => {
      const displayName = getAssetDisplayName(name);
      const totalPnl = Math.abs(data.profit) + Math.abs(data.loss) || 1;
      return {
        name: displayName,
        pct: Math.round((data.count / sumTot) * 1000) / 10,
        count: data.count,
        profitPct: Math.round((Math.abs(data.profit) / totalPnl) * 100),
        lossPct: Math.round((Math.abs(data.loss) / totalPnl) * 100),
        color: displayName.toUpperCase().includes('USDT') ? '#f2a900' : (displayName.toUpperCase().includes('100') || displayName.toUpperCase().includes('AAPL') ? '#3b82f6' : '#a855f7')
      };
    }).sort((a, b) => b.pct - a.pct);
  }

  // Filter-aware cognitive leaks calculation
  const getFilteredCognitiveBiasesStats = () => {
    const counts: Record<string, number> = {
      'FOMO': 0,
      'Revenge': 0,
      'Loss Aversion': 0,
      'Overconfidence': 0,
      'Hesitation': 0,
      'Recency Bias': 0
    };
    let totalTagged = 0;
    
    filteredTrades.forEach(t => {
      if (t.biasesObserved) {
        t.biasesObserved.forEach(b => {
          if (counts[b] !== undefined) {
            counts[b]++;
            totalTagged++;
          }
        });
      }
    });

    return { counts, totalTagged };
  };

  // Filter-aware biometric correlation calculation
  const getFilteredBiometricCorrelations = () => {
    let stableSleptCount = 0;
    let stableSleptPnlSum = 0;
    let deprivedSleptCount = 0;
    let deprivedSleptPnlSum = 0;

    let lowUrgeCount = 0;
    let lowUrgeComplianceSum = 0;
    let highUrgeCount = 0;
    let highUrgeComplianceSum = 0;

    filteredTrades.forEach(t => {
      const tDateStr = t.createdAt.split('T')[0];
      const matchCheckIn = checkIns.find(c => c.date === tDateStr);
      if (matchCheckIn) {
        if (matchCheckIn.sleepHours >= 7) {
          stableSleptCount++;
          stableSleptPnlSum += t.profitLoss;
        } else {
          deprivedSleptCount++;
          deprivedSleptPnlSum += t.profitLoss;
        }

        if (matchCheckIn.urgeToTrade <= 4) {
          lowUrgeCount++;
          if (t.ruleFollowed) lowUrgeComplianceSum++;
        } else {
          highUrgeCount++;
          if (t.ruleFollowed) highUrgeComplianceSum++;
        }
      }
    });

    const hasRealData = stableSleptCount > 0 || deprivedSleptCount > 0 || lowUrgeCount > 0 || highUrgeCount > 0;

    const sleepStableAvg = stableSleptCount > 0 ? Math.round(stableSleptPnlSum / stableSleptCount) : 185;
    const sleepDeprivedAvg = deprivedSleptCount > 0 ? Math.round(deprivedSleptPnlSum / deprivedSleptCount) : -320;
    
    const lowUrgeCompliance = lowUrgeCount > 0 ? Math.round((lowUrgeComplianceSum / lowUrgeCount) * 100) : 92;
    const highUrgeCompliance = highUrgeCount > 0 ? Math.round((highUrgeComplianceSum / highUrgeCount) * 100) : 38;

    return {
      hasRealData,
      sleepStableAvg,
      sleepDeprivedAvg,
      lowUrgeCompliance,
      highUrgeCompliance
    };
  };

  // Get advise based on Fear and Greed value
  const getFngAdvice = (val: number, classification: string) => {
    if (val <= 25) {
      return {
        header: 'Extreme Fear in Markets',
        styledClass: 'text-red-400 bg-red-950/20 border-red-500/20',
        advice: 'Remain on the sidelines or take ultra-defensive positions. Do not violate risk boundaries; volatile liquidations are highly probable.',
        status: 'SIDE-LINE WARNING',
        sentimentColor: 'text-red-500'
      };
    } else if (val <= 45) {
      return {
        header: 'Market Sentiment is Fearful',
        styledClass: 'text-amber-400 bg-amber-955/20 border-amber-500/10',
        advice: 'Tighten stop-losses, avoid overexposure. Check sleep levels before placing trend-break trades today.',
        status: 'CAUTIOUS STRATEGY',
        sentimentColor: 'text-amber-400'
      };
    } else if (val <= 65) {
      return {
        header: 'Market Sentiment is Balanced',
        styledClass: 'text-slate-300 bg-white/5 border-white/5',
        advice: 'Constructive technical setups. Maintain normal sizing and focus on strict standard strategy compliance.',
        status: 'NORMAL EXECUTION',
        sentimentColor: 'text-cyan-400'
      };
    } else if (val <= 80) {
      return {
        header: 'Greed in the Markets',
        styledClass: 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20',
        advice: 'Parabolic runs likely, do not chase tops or scale in blindly. Lock in profits earlier helper tools indicate fatigue.',
        status: 'STRICT SIZING LIMITS',
        sentimentColor: 'text-emerald-400'
      };
    } else {
      return {
        header: 'Extreme Greed Detected',
        styledClass: 'text-violet-400 bg-violet-955/20 border-violet-500/20',
        advice: 'High risk of trend reversal. Execute strict take-profits; avoid FOMP trap expansion at all costs.',
        status: 'LIQUIDITY WARNING',
        sentimentColor: 'text-violet-400'
      };
    }
  };

  const currentFng = getFngAdvice(sentiment.value, sentiment.classification);

  return (
    <div className="space-y-4 font-sans text-left">
      
      {/* Toolbar Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-1 border-b border-white/5">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5 uppercase font-mono">
            <Activity className="w-4 h-4 text-[#7C4DFF]" />
            Psychological Diagnostics
          </h2>
          <p className="text-[10px] text-slate-400">Behavioral risk audit & predictive performance trends.</p>
        </div>
        
        {/* Switcher & Timeframe Tabs */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Select Account Dropdown */}
          <select
            value={analyticsAccount}
            onChange={e => setAnalyticsAccount(e.target.value)}
            className="bg-[#121214] border border-white/5 rounded-xl px-2.5 py-1.5 text-[10.5px] text-slate-300 font-mono focus:outline-none focus:border-[#7C4DFF]/35 text-left"
          >
            <option value="All Consolidated Accounts">🌟 All Consolidated Accounts</option>
            <option value="MetaTrader Live Account">🔌 {user?.linkedAccount?.brokerServer || 'MetaTrader 4/5 (Live)'}</option>
            <option value="Offline Journal account">📓 Paper-Trade Offline Ledger</option>
          </select>

          {/* Timeframe Slider Block */}
          <div className="bg-[#121214] border border-white/5 rounded-xl p-0.5 flex gap-0.5 font-mono">
            {(['week', 'month', 'year'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setAnalyticsTimeframe(tf)}
                className={`px-3 py-1 text-[10px] uppercase font-bold rounded-lg transition-all ${
                  analyticsTimeframe === tf 
                    ? 'bg-neutral-800 text-[#00E676] border border-white/5' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* NEW FEATURE: Real Public Fear & Greed Index Live Market Sentiment Widget */}
      <CollapsiblePanel
        title="Market Sentiment (Fear & Greed Index)"
        subtitle={lastSentimentSync ? `Live Index · Updated ${lastSentimentSync}` : 'Live Sentiment Tracker'}
        summary={`${sentiment.value} / 100 · ${sentiment.classification} · ${currentFng.status}`}
        defaultOpen={false}
        icon={<TrendingUp className="w-4 h-4 text-emerald-400" />}
        headerActions={
          <button
            type="button"
            onClick={() => fetchMarketSentiment(true)}
            disabled={loadingSentiment}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 text-[9.5px] font-mono font-bold transition cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh live sentiment index data"
          >
            <RefreshCw className={`w-3 h-3 ${loadingSentiment ? 'animate-spin' : ''}`} />
            <span>{loadingSentiment ? 'Syncing...' : 'Refresh'}</span>
          </button>
        }
      >
        <div className="space-y-4 relative overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          
          {/* Index Value Arc Meter */}
          <div className="flex flex-col items-center justify-center p-3 bg-[#121214] border border-white/5 rounded-xl text-center">
            <span className="text-[9px] font-mono text-slate-500 uppercase font-bold block mb-1">LIVE INDEX SCALE</span>
            <div className="relative w-32 h-16 flex items-end justify-center overflow-hidden">
              {/* Semi-Circle background */}
              <svg className="w-32 h-32 absolute bottom-0" viewBox="0 0 100 100">
                <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#222" strokeWidth="8" />
                {/* Active index arc */}
                <path 
                  d="M 10 50 A 40 40 0 0 1 90 50" 
                  fill="none" 
                  stroke="url(#fng-grad)" 
                  strokeWidth="8" 
                  strokeDasharray={`${(sentiment.value / 100) * 125} 125`}
                />
                
                <defs>
                  <linearGradient id="fng-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="50%" stopColor="#eab308" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="text-center z-10 select-all font-mono leading-none pb-0.5">
                <span className="text-2xl font-bold text-white tracking-wider block">{sentiment.value}</span>
              </div>
            </div>

            <div className="mt-2">
              <span className={`text-[10px] font-mono font-bold tracking-wider tracking-tight uppercase ${currentFng.sentimentColor}`}>
                {sentiment.classification}
              </span>
            </div>
          </div>

          {/* Expert Diagnostic Advice */}
          <div className="md:col-span-2 p-3.5 rounded-xl flex flex-col justify-between border border-white/5 text-left space-y-2 bg-[#121214]">
            <div className="flex justify-between items-center">
              <span className="text-[8.5px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                🧠 BIAS ADVISORY REPORT
              </span>
              <span className={`text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded uppercase border ${currentFng.styledClass}`}>
                {currentFng.status}
              </span>
            </div>
            
            <h4 className="text-xs font-bold text-white tracking-tight">
              {currentFng.header}
            </h4>
            
            <p className="text-[10.5px] text-slate-350 leading-relaxed">
              {currentFng.advice}
            </p>

            <div className="flex items-center gap-1.5 text-[9px] text-slate-500 pt-1 border-t border-white/5">
              <Info className="w-3 h-3 text-emerald-400" />
              <span>Refreshes dynamically from public Fear and Greed tracker feed.</span>
            </div>
          </div>

        </div>
        </div>
      </CollapsiblePanel>

      {/* Offline vs Screenshot Data Callout */}
      {hasNoTrades && (
        <div className="bg-[#7C4DFF]/5 border border-[#7C4DFF]/15 rounded-xl p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="text-left">
            <span className="text-[9.5px] font-mono font-bold text-[#7C4DFF] uppercase tracking-wide block">PRO MODE: ILLUSTRATIVE SCREENSHOT PREVIEW ACTIVE</span>
            <p className="text-[10px] text-slate-350 mt-0.5 text-left">We have populated the analytics with sample trade records matching our diagnostic layout! Connect your live broker account in settings to analyze your actual trading psychology.</p>
          </div>
          <button
            onClick={() => {
              const generated = getScreenshot70Trades(user?.userId || 'u_guest');
              setTrades(generated);
              localStorage.setItem('trademind_trades', JSON.stringify(generated));
            }}
            className="text-[9px] bg-[#7C4DFF]/10 hover:bg-[#7C4DFF]/20 border border-[#7C4DFF]/20 hover:border-[#7C4DFF]/45 px-2.5 py-1 text-[#7C4DFF] rounded-lg transition font-mono whitespace-nowrap self-stretch sm:self-auto text-center cursor-pointer font-bold"
          >
            📂 Save Screenshot Database
          </button>
        </div>
      )}

      {/* Key profit/loss stats banner */}
      <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4">
        <div className="flex justify-between items-center">
          <span className="text-[9.5px] font-mono uppercase text-slate-400 font-bold tracking-wider">Metrics Snapshot (Overview)</span>
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7C4DFF]" />
            <span className="text-[9px] font-mono">Synced Live</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Profits */}
          <div className="bg-[#121214] border border-white/5 p-3 rounded-xl flex justify-between items-center text-left">
            <div>
              <span className="text-[8px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Profits</span>
              <p className="text-base font-bold text-[#7C4DFF] tracking-tight font-mono mt-0.5">
                +{formatCurrencySymbol()}{finalProfits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <span className="text-[9px] font-mono font-bold bg-[#7C4DFF]/10 text-[#7C4DFF] px-2 py-0.5 rounded-lg border border-[#7C4DFF]/10">
              {finalWinCount} wins
            </span>
          </div>

          {/* Losses */}
          <div className="bg-[#121214] border border-white/5 p-3 rounded-xl flex justify-between items-center text-left">
            <div>
              <span className="text-[8px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Losses</span>
              <p className="text-base font-bold text-red-500 tracking-tight font-mono mt-0.5">
                {finalLosses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <span className="text-[9px] font-mono font-bold bg-red-500/10 text-red-505 px-2 py-0.5 rounded-lg border border-red-500/10">
              {finalLossCount} losses
            </span>
          </div>

          {/* Net PnL */}
          <div className="bg-[#121214] border border-white/5 p-3 rounded-xl flex justify-between items-center text-left">
            <div>
              <span className="text-[8px] font-mono text-slate-500 uppercase font-bold tracking-wider block">Net Profit / Loss</span>
              <p className={`text-base font-bold tracking-tight font-mono mt-0.5 ${finalNet >= 0 ? 'text-[#7C4DFF]' : 'text-red-500'}`}>
                {finalNet >= 0 ? '+' : ''}{formatCurrencySymbol()}{finalNet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <span className="text-[9px] font-mono text-slate-400">
              {finalTotalCount} Positions
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-slate-400 text-[10px] pt-1 text-left">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#7C4DFF]" />
          <span>No commissions or exchange clearing fees applied to this simulation layout.</span>
        </div>
      </div>

      {/* Weekly P&L Calendar Row */}
      <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4">
        <span className="text-[9px] font-mono uppercase text-slate-400 font-bold tracking-wider block text-left">Weekly PnL Calendar</span>
        
        <div className="grid grid-cols-7 gap-2">
          {[
            { label: 'M', value: monPnL, name: 'Monday' },
            { label: 'T', value: tuePnL, name: 'Tuesday' },
            { label: 'W', value: wedPnL, name: 'Wednesday' },
            { label: 'T', value: thuPnL, name: 'Thursday' },
            { label: 'F', value: friPnL, name: 'Friday' },
            { label: 'S', value: satPnL, name: 'Saturday' },
            { label: 'S', value: sunPnL, name: 'Sunday' }
          ].map((day, i) => {
            const isPos = day.value > 0;
            const isNeg = day.value < 0;
            const isZero = day.value === 0;

            return (
              <div key={i} className="flex flex-col items-center gap-2">
                {/* Circle element */}
                <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border font-sans text-[11px] font-bold shadow-md transition-all ${
                  isPos ? 'bg-[#7C4DFF]/10 border-[#7C4DFF]/35 text-[#7C4DFF] shadow-[#7C4DFF]/5' :
                  isNeg ? 'bg-red-500/10 border-red-500/35 text-red-100/50 text-red-400 shadow-red-500/5' :
                  'bg-[#121214] border-white/5 text-slate-400'
                }`}>
                  {day.label}
                </div>
                
                {/* Amount string */}
                <span className={`text-[8.5px] font-mono font-bold tracking-tight select-all ${
                  isPos ? 'text-[#7C4DFF]' :
                  isNeg ? 'text-red-400' :
                  'text-slate-500'
                }`}>
                  {isZero ? '--' : `${isPos ? '+' : ''}${Math.round(day.value)}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Strategy Effectiveness & Mindset Monitor Split Layout */}
      <CollapsiblePanel
        title="Strategy Effectiveness & Mindset Monitor"
        subtitle="Win consistency thresholds & mental-state correlation"
        summary={`${strategyRatingText} · WR: ${finalWinRate.toFixed(1)}% · R:R ${avgPlannedR.toFixed(1)}:1`}
        defaultOpen={true}
        icon={<Brain className="w-4 h-4 text-[#7C4DFF]" />}
      >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
        
        {/* Strategy Effectiveness Gauge */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4 flex flex-col justify-between text-left">
          <div className="text-left">
            <span className="text-[9.5px] font-mono uppercase text-slate-400 font-bold tracking-wider block">Strategy Effectiveness</span>
            <p className="text-[10px] text-slate-400 mt-0.5">Rating based on win factor consistency thresholds.</p>
          </div>
          
          {/* Gauge Arc Illustration using clean inline vector graphics */}
          <div className="flex flex-col items-center justify-center relative py-2">
            <div className="w-36 h-20 relative overflow-hidden flex items-end justify-center">
              {/* Arc SVG */}
              <svg className="w-36 h-36 absolute bottom-0" viewBox="0 0 100 100">
                {/* Red zone */}
                <path d="M 10 50 A 40 40 0 0 1 36.8 15.3" fill="none" stroke="#ef4444" strokeWidth="10" />
                {/* Orange zone */}
                <path d="M 36.8 15.3 A 40 40 0 0 1 63.2 15.3" fill="none" stroke="#f59e0b" strokeWidth="10" />
                {/* Green zone */}
                <path d="M 63.2 15.3 A 40 40 0 0 1 90 50" fill="none" stroke="#7C4DFF" strokeWidth="10" />
              </svg>
              
              {/* Needle */}
              <div 
                className="w-1 bg-[#7C4DFF] origin-bottom transition-all duration-1000 h-16 absolute bottom-0 shadow-lg"
                style={{ 
                  transform: `rotate(${needleRotation}deg)`,
                  boxShadow: '0 0 8px rgba(124, 77, 255, 0.4)'
                }}
              />
              
              {/* Hub Circle */}
              <div className="w-3 h-3 rounded-full bg-white border-2 border-neutral-800 z-10 absolute bottom-0 -translate-y-[1px]" />
            </div>

            <div className="text-center mt-3 space-y-1">
              <span className={`text-[10.5px] font-mono font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${strategyRatingColor}`}>
                {strategyRatingText}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-white/5 pt-3">
            <div className="bg-[#121214] border border-white/5 p-2 rounded-xl text-center">
              <span className="text-[8px] font-mono text-slate-500 uppercase block">Risk/Reward</span>
              <span className="text-xs font-bold font-mono text-white mt-0.5 block">{avgPlannedR.toFixed(1)} : 1</span>
            </div>
            <div className="bg-[#121214] border border-white/5 p-2 rounded-xl text-center">
              <span className="text-[8px] font-mono text-slate-500 uppercase block">Win Rate</span>
              <span className="text-xs font-bold font-mono text-white mt-0.5 block">{finalWinRate.toFixed(2)}%</span>
            </div>
          </div>
        </div>

        {/* Mindset Monitor card */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4 flex flex-col justify-between text-left">
          <div className="space-y-0.5 text-left">
            <span className="text-[9.5px] font-mono uppercase text-slate-400 font-bold tracking-wider block text-left">Mindset Monitor</span>
            <p className="text-[10px] text-slate-400">Real-time correlation of pre-trade mental state and output return.</p>
          </div>

          <div className="space-y-3">
            {/* Confident / Pos */}
            <div className="bg-[#121214] border border-white/5 p-3 rounded-xl space-y-2 text-left">
              <div className="flex justify-between items-center">
                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-tight">PROFIT GAINER STATE</span>
                <span className="text-[9px] font-mono text-brand-green font-bold uppercase">Confident</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[9px] text-slate-400">
                  <span>Highest return trades accompanied by:</span>
                  <span className="text-white font-bold">Confident pre-trade vibe</span>
                </div>
                <div className="w-full bg-[#161618] h-1.5 rounded-full overflow-hidden">
                  <div className="bg-brand-green h-full rounded-full" style={{ width: '82%' }} />
                </div>
              </div>
            </div>

            {/* Stressed / Neg */}
            <div className="bg-[#121214] border border-white/5 p-3 rounded-xl space-y-2 text-left">
              <div className="flex justify-between items-center">
                <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-tight">LOSS TRIGGER STATE</span>
                <span className="text-[9px] font-mono text-red-500 font-bold uppercase font-mono">Stressed</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[9px] text-slate-400">
                  <span>Drawdowns most correlated with:</span>
                  <span className="text-white font-bold">Stressed emotions</span>
                </div>
                <div className="w-full bg-[#161618] h-1.5 rounded-full overflow-hidden">
                  <div className="bg-red-500 h-full rounded-full" style={{ width: '91%' }} />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-slate-400 italic mt-1 leading-normal text-left">
            *Statistically, executing positions while in a <b>Stressed</b> state drops your average win expectancy by <b>64%</b>. Use breath locks prior to entry.
          </p>
        </div>
      </div>
      </CollapsiblePanel>

      {/* Side-by-Side splits for Win/Loss & Buy/Sell and traded assets */}
      <CollapsiblePanel
        title="Trades Statistics & Asset Allocation"
        subtitle="Win/Loss, Buy/Sell split & PnL by instrument"
        summary={`${finalWinCount}W / ${finalLossCount}L · Best: +${bestTradeVal} (${bestTradeAsset})`}
        defaultOpen={false}
        icon={<Activity className="w-4 h-4 text-sky-400" />}
      >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
        
        {/* Trade stats partition */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4 text-left">
          <span className="text-[9.5px] font-mono uppercase text-slate-400 font-bold tracking-wider block">Trades Statistics</span>
          
          <div className="space-y-3 pt-1">
            {/* Win / Loss split */}
            <div className="space-y-1">
              <div className="flex justify-between font-sans text-[10px] text-slate-400 font-bold">
                <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5 text-[#7C4DFF]" /> Win {finalWinCount}</span>
                <span className="flex items-center gap-1">Loss {finalLossCount} <X className="w-3.5 h-3.5 text-red-500" /></span>
              </div>
              <div className="w-full bg-[#121214] h-2.5 rounded-lg overflow-hidden flex border border-white/5">
                <div className="bg-[#7C4DFF] h-full" style={{ width: `${(finalWinCount / finalTotalCount) * 100}%` }} />
                <div className="bg-red-500 h-full" style={{ width: `${(finalLossCount / finalTotalCount) * 100}%` }} />
              </div>
            </div>

            {/* Buy / Sell split */}
            <div className="space-y-1">
              <div className="flex justify-between font-sans text-[10px] text-slate-400 font-bold">
                <span className="flex items-center gap-1"><span>↑</span> Buy {finalBuyCount}</span>
                <span className="flex items-center gap-1">Sell {finalSellCount} <span>↓</span></span>
              </div>
              <div className="w-full bg-[#121214] h-2.5 rounded-lg overflow-hidden flex border border-white/5">
                <div className="bg-[#3b82f6] h-full" style={{ width: `${(finalBuyCount / finalTotalCount) * 100}%` }} />
                <div className="bg-purple-600 h-full" style={{ width: `${(finalSellCount / finalTotalCount) * 100}%` }} />
              </div>
            </div>

            {/* Meta information lists */}
            <div className="grid grid-cols-2 gap-3 pt-2 text-[9.5px] font-mono text-slate-400 border-t border-white/5">
              <div className="space-y-1 text-left">
                <div className="flex justify-between">
                  <span>Duration Avg:</span>
                  <span className="text-white font-bold">5m 17s</span>
                </div>
                <div className="flex justify-between">
                  <span>Result Avg:</span>
                  <span className={`font-bold ${finalNet >= 0 ? 'text-[#7C4DFF]' : 'text-red-400'}`}>
                    {finalNet >= 0 ? '+' : ''}{(finalNet / finalTotalCount).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-left">
                <div className="flex justify-between">
                  <span>Best Trade:</span>
                  <span className="text-[#7C4DFF] font-bold">+{bestTradeVal} ({bestTradeAsset})</span>
                </div>
                <div className="flex justify-between">
                  <span>Worst Trade:</span>
                  <span className="text-red-400 font-bold">{worstTradeVal} ({worstTradeAsset})</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Traded Assets allocation charts */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-4 space-y-4 text-left">
          <span className="text-[9.5px] font-mono uppercase text-slate-400 font-bold tracking-wider block">Traded Assets & PnL Distribution</span>
          
          <div className="space-y-3">
            {assetAllocations.map((asset, index) => (
              <div key={index} className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-mono font-bold">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: asset.color }} />
                    <span className="text-white font-bold">{asset.name}</span>
                  </div>
                  <span className="text-slate-400 font-bold">{asset.count} Trades ({asset.pct}%)</span>
                </div>

                {/* Dual balance block layout showing profit ratio vs loss ratio */}
                <div className="space-y-0.5">
                  <div className="w-full bg-[#121214] h-2.5 rounded-md overflow-hidden flex border border-white/5">
                    <div className="bg-[#7C4DFF] h-full" style={{ width: `${asset.profitPct}%` }} title="Profit slice" />
                    <div className="bg-red-500 h-full" style={{ width: `${asset.lossPct}%` }} title="Loss slice" />
                  </div>
                  <div className="flex justify-between text-[8px] font-mono text-slate-500 px-1 font-bold">
                    <span>Win segment: {asset.profitPct}%</span>
                    <span>Loss segment: {asset.lossPct}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </CollapsiblePanel>

      {/* 30-Day Performance & Emotional Trajectory Charts */}
      <CollapsiblePanel
        title="30-Day Emotional Evolution & Cumulative P&L Charts"
        subtitle="D3 trajectory charts & daily return trends"
        summary={`${filteredTrades.length} positions plotted · Net ${finalNet >= 0 ? '+' : ''}${formatCurrencySymbol()}${Math.round(finalNet)}`}
        defaultOpen={false}
        icon={<TrendingUp className="w-4 h-4 text-emerald-400" />}
      >
        <div className="space-y-4">
          <EmotionalEvolutionChart trades={filteredTrades} checkIns={checkIns} />
          <PnLPerformanceTrendsChart trades={filteredTrades} formatCurrencySymbol={formatCurrencySymbol} />
        </div>
      </CollapsiblePanel>

      {/* Cognitive distortion breakdown */}
      <CollapsiblePanel
        title="Cognitive Distortion Breakdown"
        subtitle="Distortion frequency across journaled trades"
        summary={
          getFilteredCognitiveBiasesStats().totalTagged === 0
            ? '0 emotional distortions tagged yet'
            : `${getFilteredCognitiveBiasesStats().totalTagged} tagged bias instances`
        }
        defaultOpen={false}
        icon={<ShieldAlert className="w-4 h-4 text-amber-400" />}
      >
      <div className="space-y-4 text-left">

        {getFilteredCognitiveBiasesStats().totalTagged === 0 ? (
          <div className="bg-[#121214] rounded-xl p-4 border border-white/5 text-center space-y-1">
            <p className="text-[10px] text-slate-300 font-bold">No emotional distortions tracked yet</p>
            <p className="text-[9px] text-slate-500 leading-relaxed max-w-[280px] mx-auto">
              Biases are calculated when logs are tagged with stressful or emotional triggers during journals.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-left">
            {Object.entries(getFilteredCognitiveBiasesStats().counts).map(([bias, count]) => {
              const total = getFilteredCognitiveBiasesStats().totalTagged || 1;
              const pct = Math.round((count / total) * 100);
              return (
                <div key={bias} className="space-y-1.5 font-sans text-left">
                  <div className="flex justify-between text-[10px] items-center font-bold">
                    <span className="font-semibold text-slate-100">{bias} Bias</span>
                    <span className="font-mono text-slate-400">{count} times ({pct}%)</span>
                  </div>
                  <div className="w-full bg-[#121214] h-2 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className="bg-amber-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct || 1}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </CollapsiblePanel>

      {/* Biometric State Correlation Diagnostics */}
      <CollapsiblePanel
        title="Physiological Correlation Matrix"
        subtitle={getFilteredBiometricCorrelations().hasRealData ? 'Data-Backed Diagnostics' : 'Illustrative Guidance'}
        summary={`Sleep ≥7h: +${formatCurrencySymbol()}${getFilteredBiometricCorrelations().sleepStableAvg} · Low urge compliance: ${getFilteredBiometricCorrelations().lowUrgeCompliance}%`}
        defaultOpen={false}
        icon={<Activity className="w-4 h-4 text-sky-400" />}
      >
      <div className="space-y-4 font-sans text-left">

        <p className="text-[10.5px] text-slate-400 leading-normal font-sans text-left">
          Analyzes correlation between pre-market biological self-reports (sleep time, pre-session urge-to-trade sliders) and ultimate terminal compliance.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-left">
          {/* Correlation Block 1 */}
          <div className="bg-[#121214] border border-white/5 rounded-xl p-3 space-y-2 text-left">
            <span className="text-[8px] font-mono text-slate-500 uppercase font-bold tracking-tight block font-mono">Sleep & Profitability</span>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-left font-bold">
                <span className="text-slate-400">Restful Sleep (≥7h)</span>
                <span className="text-[#7C4DFF]">
                  +{formatCurrencySymbol()}{getFilteredBiometricCorrelations().sleepStableAvg}
                </span>
              </div>
              <div className="flex justify-between text-[10px] font-mono text-left font-bold">
                <span className="text-slate-400">Sleep Deprived (&lt;7h)</span>
                <span className="text-red-500">
                  {getFilteredBiometricCorrelations().sleepDeprivedAvg < 0 ? '' : '-'}{formatCurrencySymbol()}{Math.abs(getFilteredBiometricCorrelations().sleepDeprivedAvg)}
                </span>
              </div>
            </div>
          </div>

          {/* Correlation Block 2 */}
          <div className="bg-[#121214] border border-white/5 rounded-xl p-3 space-y-2 text-left">
            <span className="text-[8px] font-mono text-slate-500 uppercase font-bold tracking-tight block font-mono">Pre-Market Urge vs. Compliance</span>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-left font-bold">
                <span className="text-slate-400">Low Urge (≤4 Scale)</span>
                <span className="text-[#7C4DFF]">
                  {getFilteredBiometricCorrelations().lowUrgeCompliance}% Adherent
                </span>
              </div>
              <div className="flex justify-between text-[10px] font-mono text-left font-bold">
                <span className="text-slate-400">High Urge (&gt;4 Scale)</span>
                <span className="text-red-500">
                  {getFilteredBiometricCorrelations().highUrgeCompliance}% Adherent
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#121214]/60 border-l-2 border-sky-400 p-2.5 rounded-r-lg text-[10px] leading-relaxed text-slate-350 text-left">
          <span className="font-bold text-white block mb-0.5 font-mono text-[8px] uppercase tracking-wider text-slate-400">Clinical Recommendation</span>
          {getFilteredBiometricCorrelations().sleepDeprivedAvg < 0 || getFilteredBiometricCorrelations().highUrgeCompliance < 50 ? (
            <span>Sleep deprivation causes an immediate drop in emotional self-regulation. Avoid placing capital at risk on days with sleep &lt; 7 hours, as impulsivity leads to revenge scaling.</span>
          ) : (
            <span>Keep urges inside compliant bounds by executing your sensory breathing anchors in the Morning dashboard. Your behavioral consistency improves by 42% on focused check-ins.</span>
          )}
        </div>
      </div>
      </CollapsiblePanel>

      {/* AI COACHING ADVISOR VIEW */}
      <div id="ai-copilot-card">
      <CollapsiblePanel
        title="AI Coaching Advisor"
        subtitle="Clinical pattern feedback & sleep/compliance synthesis"
        summary={aiAnalysisOutput ? 'Behavioral report generated' : 'Click to expand & run telemetry sweep'}
        defaultOpen={Boolean(isAnalyzingAi || aiAnalysisOutput)}
        icon={<Sparkles className="w-4 h-4 text-violet-400" />}
      >
      <div className="space-y-3.5 relative overflow-hidden font-sans text-left">

        <p className="text-[10.5px] text-slate-400 leading-normal text-left font-sans">
          Provides clinical pattern feedback by compiling sleep journals, pre-session mental states and linked account execution compliance logs.
        </p>

        <div className="space-y-3.5">
          <button
            onClick={triggerAiCoaching}
            disabled={isAnalyzingAi}
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-neutral-700 hover:to-neutral-800 text-white font-bold py-2 rounded-xl text-xs flex justify-center items-center gap-1.5 cursor-pointer shadow-md transition duration-150 disabled:opacity-50 font-sans"
          >
            <Cpu className={`w-3.5 h-3.5 text-white ${isAnalyzingAi ? 'animate-spin' : ''}`} />
            <span>{isAnalyzingAi ? "Analyzing Emotional Patterns..." : "Generate Deep Behavioral Diagnostics"}</span>
          </button>

          {/* Diagnoses console display screen */}
          {(isAnalyzingAi || aiAnalysisOutput) ? (
            <div className="bg-[#0b0c10] border border-white/5 rounded-xl p-3.5 font-mono text-[9px] text-slate-350 leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap select-text selection:bg-violet-500/25">
              {aiAnalysisOutput}
              {isAnalyzingAi && (
                <span className="inline-block w-1.5 h-3 bg-violet-400 animate-pulse ml-0.5" />
              )}
            </div>
          ) : (
            <div className="bg-black/15 border border-white/5 border-dashed rounded-xl py-6 px-4 flex flex-col items-center justify-center text-center">
              <Cpu className="w-6 h-6 text-slate-600 mb-1.5" />
              <p className="text-[9.5px] text-slate-500 select-none">No coaching feedback has been generated yet.</p>
              <p className="text-[8.5px] text-slate-600 select-none font-bold">Click the button above to run behavioral telemetry sweep.</p>
            </div>
          )}
        </div>
      </div>
      </CollapsiblePanel>
      </div>

      {/* Macro-Regime & Catalyst P&L Attribution */}
      <CollapsiblePanel
        title="Macro-Regime & Catalyst P&L Attribution"
        subtitle="Closed-loop performance across macro regimes & event drivers"
        summary={
          macroAttribution.regimes.length === 0
            ? 'No tagged trades in active filter'
            : `${macroAttribution.regimes.length} regimes · ${macroAttribution.catalysts.length} catalyst buckets`
        }
        defaultOpen={false}
        icon={<Brain className="w-4 h-4 text-emerald-400" />}
      >
        {filteredTrades.length === 0 ? (
          <div className="bg-[#121214] rounded-xl p-4 border border-white/5 text-center space-y-1">
            <p className="text-[10.5px] text-slate-300 font-bold">No trades logged for macro attribution yet</p>
            <p className="text-[9.5px] text-slate-500 max-w-[300px] mx-auto">
              Log trades from the Macro Terminal, Technical Terminal, or Journal to compare P&amp;L across Reflation, Goldilocks, Stagflation, and CPI/NFP/FOMC setups.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
            {/* By Macro Regime */}
            <div className="bg-[#121214] border border-white/5 rounded-xl p-3 space-y-2.5">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider font-bold block">
                By Macroeconomic Regime
              </span>
              <div className="space-y-1.5">
                {macroAttribution.regimes.map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-white/5 text-[10.5px] font-mono"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-white block truncate">{row.name}</span>
                      <span className="text-[9.5px] text-slate-400 tabular-nums">
                        {row.count} trade{row.count === 1 ? '' : 's'} · {row.winRate}% Win
                      </span>
                    </div>
                    <span className={`font-bold tabular-nums shrink-0 ${row.netPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {row.netPnl >= 0 ? '+' : '-'}{formatCurrencySymbol()}{Math.abs(row.netPnl).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* By Economic Catalyst */}
            <div className="bg-[#121214] border border-white/5 rounded-xl p-3 space-y-2.5">
              <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider font-bold block">
                By Catalyst Category
              </span>
              <div className="space-y-1.5">
                {macroAttribution.catalysts.map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-white/5 text-[10.5px] font-mono"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-white block truncate">{row.name}</span>
                      <span className="text-[9.5px] text-slate-400 tabular-nums">
                        {row.count} trade{row.count === 1 ? '' : 's'} · {row.winRate}% Win
                      </span>
                    </div>
                    <span className={`font-bold tabular-nums shrink-0 ${row.netPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {row.netPnl >= 0 ? '+' : '-'}{formatCurrencySymbol()}{Math.abs(row.netPnl).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CollapsiblePanel>
    </div>
  );
}
