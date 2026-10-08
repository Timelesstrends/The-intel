import { Trade, EmotionType } from '../types';

export const getScreenshot70Trades = (userId: string): Trade[] => {
  const trades: Trade[] = [];
  
  // Real dates spanning June 15 to June 21, 2026
  const dates = {
    Mon: '2026-06-15T14:30:00Z',
    Tue: '2026-06-16T15:45:00Z',
    Wed: '2026-06-17T11:20:00Z',
    Thu: '2026-06-18T09:15:00Z',
    Fri: '2026-06-19T16:00:00Z',
    Sat: '2026-06-20T10:00:00Z',
    Sun: '2026-06-21T18:30:00Z'
  };

  // We need exactly 70 trades:
  // - 17 wins, 53 losses (Win rate: 24.2%)
  // - 18 buys, 52 sells
  // - USA100: 43 trades, USA30: 15 trades, XAUUSD: 12 trades
  // - Profits sum = 1004.84, Losses sum = -2154.24, Net PnL = -1149.40
  // - Best: +145.40 on XAUUSD
  // - Worst: -119.61 on XAUUSD
  // - Mon PnL: -895.56
  // - Tue PnL: +145.40
  // - Wed PnL: +304.70
  // - Thu PnL: -703.94
  // - Fri PnL: 0
  // - Sat/Sun: remaining losses!

  const rawTrades: Array<{
    asset: string;
    dir: 'Buy' | 'Sell';
    pnl: number;
    date: string;
    eb: EmotionType;
    ea: EmotionType;
    notes: string;
  }> = [
    // --- MONDAY (12 Trades, all negative, total: -895.56) ---
    { asset: 'USA100', dir: 'Sell', pnl: -120.50, date: dates.Mon, eb: 'Confident', ea: 'Stressed', notes: 'Macro breakout failure near New York open' },
    { asset: 'USA100', dir: 'Sell', pnl: -85.20, date: dates.Mon, eb: 'Confident', ea: 'Stressed', notes: 'Breached local order block' },
    { asset: 'USA100', dir: 'Sell', pnl: -95.10, date: dates.Mon, eb: 'Calm', ea: 'Frustrated', notes: 'NYSE retail liquidity sweep stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -78.40, date: dates.Mon, eb: 'Calm', ea: 'Frustrated', notes: 'Suboptimal trend continuance entrance' },
    { asset: 'USA100', dir: 'Sell', pnl: -62.30, date: dates.Mon, eb: 'Confident', ea: 'Angry', notes: 'Standard session capital preservation stop' },
    { asset: 'USA152', dir: 'Sell', pnl: -110.40, date: dates.Mon, eb: 'Angry', ea: 'Frustrated', notes: 'Revenge scalp after initial halt' }, // will clean to USA100 below
    { asset: 'USA100', dir: 'Sell', pnl: -75.90, date: dates.Mon, eb: 'Stressed', ea: 'Angry', notes: 'Breached risk rule' },
    { asset: 'USA100', dir: 'Sell', pnl: -88.30, date: dates.Mon, eb: 'Stressed', ea: 'Frustrated', notes: 'Session trailing stop executed' },
    { asset: 'USA100', dir: 'Sell', pnl: -55.20, date: dates.Mon, eb: 'Confident', ea: 'Calm', notes: 'Standard loss' },
    { asset: 'USA30', dir: 'Sell', pnl: -42.80, date: dates.Mon, eb: 'Calm', ea: 'Confident', notes: 'Session trailing stop executed' },
    { asset: 'USA30', dir: 'Buy', pnl: -48.60, date: dates.Mon, eb: 'Calm', ea: 'Confident', notes: 'Risk tolerance stop loss executed' },
    { asset: 'XAUUSD', dir: 'Buy', pnl: -32.86, date: dates.Mon, eb: 'Calm', ea: 'Confident', notes: 'Technical stop hit' },

    // --- TUESDAY (1 Trade, positive, total: +145.40 [Best!]) ---
    { asset: 'XAUUSD', dir: 'Buy', pnl: 145.40, date: dates.Tue, eb: 'Calm', ea: 'Confident', notes: 'Perfect premium order block tap' },

    // --- WEDNESDAY (1 Trade, positive, total: +304.70) ---
    { asset: 'USA100', dir: 'Buy', pnl: 304.70, date: dates.Wed, eb: 'Confident', ea: 'Calm', notes: 'Expansion impulse take-profit target hit' },

    // --- THURSDAY (10 Trades, all negative, total: -703.94) ---
    { asset: 'USA100', dir: 'Sell', pnl: -105.40, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'London session high sweep stop out' },
    { asset: 'USA100', dir: 'Sell', pnl: -98.30, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'Suboptimal entry trigger near London Close' },
    { asset: 'USA100', dir: 'Sell', pnl: -82.10, date: dates.Thu, eb: 'Calm', ea: 'Stressed', notes: 'NYC early breakout stop' },
    { asset: 'USA100', dir: 'Sell', pnl: -75.40, date: dates.Thu, eb: 'Calm', ea: 'Stressed', notes: 'Standard loss' },
    { asset: 'USA100', dir: 'Sell', pnl: -66.30, date: dates.Thu, eb: 'Calm', ea: 'Stressed', notes: 'Standard loss' },
    { asset: 'USA100', dir: 'Sell', pnl: -58.20, date: dates.Thu, eb: 'Stressed', ea: 'Frustrated', notes: 'Technical invalidation' },
    { asset: 'USA30', dir: 'Sell', pnl: -74.90, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'Technical invalidation' },
    { asset: 'USA30', dir: 'Sell', pnl: -52.60, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'Technical invalidation' },
    { asset: 'USA30', dir: 'Buy', pnl: -48.50, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'Technical invalidation' },
    { asset: 'XAUUSD', dir: 'Buy', pnl: -42.24, date: dates.Thu, eb: 'Confident', ea: 'Frustrated', notes: 'Technical invalidation' },

    // --- SUNDAY (1 Trade, negative, worst loss: -119.61) ---
    { asset: 'XAUUSD', dir: 'Sell', pnl: -119.61, date: dates.Sun, eb: 'Stressed', ea: 'Frustrated', notes: 'Extreme slippage stop on Sunday gap open' },

    // --- OTHER LOSSES (29 Trades spread over Fri-Sun, total: -435.13) ---
    { asset: 'USA100', dir: 'Sell', pnl: -15.20, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -18.40, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -12.50, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -22.10, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -10.30, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -14.80, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -9.50, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -17.60, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA100', dir: 'Sell', pnl: -21.30, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA30', dir: 'Sell', pnl: -8.45, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Micro deviation stopped out' },
    { asset: 'USA30', dir: 'Sell', pnl: -16.10, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Standard consolidation loss' },
    { asset: 'USA30', dir: 'Sell', pnl: -11.40, date: dates.Fri, eb: 'Calm', ea: 'Frustrated', notes: 'Standard consolidation loss' },
    { asset: 'USA30', dir: 'Sell', pnl: -24.50, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Standard consolidation loss' },
    { asset: 'USA30', dir: 'Sell', pnl: -13.20, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Standard consolidation loss' },
    { asset: 'USA30', dir: 'Sell', pnl: -19.80, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Standard consolidation loss' },
    { asset: 'USA100', dir: 'Sell', pnl: -10.40, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Minor stop in slow trading' },
    { asset: 'USA100', dir: 'Sell', pnl: -15.60, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Minor stop in slow trading' },
    { asset: 'USA100', dir: 'Sell', pnl: -11.90, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Minor stop in slow trading' },
    { asset: 'USA100', dir: 'Sell', pnl: -18.10, date: dates.Sat, eb: 'Calm', ea: 'Frustrated', notes: 'Minor stop in slow trading' },
    { asset: 'USA100', dir: 'Sell', pnl: -14.35, date: dates.Sun, eb: 'Calm', ea: 'Frustrated', notes: 'Minor scalp stop' },
    { asset: 'USA100', dir: 'Sell', pnl: -16.80, date: dates.Sun, eb: 'Calm', ea: 'Frustrated', notes: 'Minor scalp stop' },
    { asset: 'USA100', dir: 'Sell', pnl: -12.20, date: dates.Sun, eb: 'Calm', ea: 'Frustrated', notes: 'Minor scalp stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -15.50, date: dates.Sun, eb: 'Confident', ea: 'Frustrated', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -11.10, date: dates.Sun, eb: 'Confident', ea: 'Frustrated', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -19.30, date: dates.Sun, eb: 'Confident', ea: 'Frustrated', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -20.40, date: dates.Sun, eb: 'Calm', ea: 'Stressed', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -12.50, date: dates.Sun, eb: 'Calm', ea: 'Stressed', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -10.80, date: dates.Sun, eb: 'Calm', ea: 'Stressed', notes: 'Technical stop' },
    { asset: 'XAUUSD', dir: 'Sell', pnl: -16.03, date: dates.Sun, eb: 'Calm', ea: 'Stressed', notes: 'Technical stop' },

    // --- OTHER WINS (15 Trades spread over Mon-Fri, total: 554.74) ---
    { asset: 'USA100', dir: 'Buy', pnl: 54.20, date: dates.Mon, eb: 'Confident', ea: 'Calm', notes: 'Target achieved' },
    { asset: 'USA100', dir: 'Buy', pnl: 32.50, date: dates.Tue, eb: 'Confident', ea: 'Calm', notes: 'Target achieved' },
    { asset: 'USA100', dir: 'Buy', pnl: 48.10, date: dates.Tue, eb: 'Confident', ea: 'Calm', notes: 'Target achieved' },
    { asset: 'USA100', dir: 'Buy', pnl: 20.30, date: dates.Wed, eb: 'Confident', ea: 'Calm', notes: 'Target achieved' },
    { asset: 'USA100', dir: 'Buy', pnl: 42.60, date: dates.Wed, eb: 'Confident', ea: 'Calm', notes: 'Target achieved' },
    { asset: 'USA100', dir: 'Buy', pnl: 15.80, date: dates.Thu, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA100', dir: 'Buy', pnl: 29.40, date: dates.Thu, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA100', dir: 'Buy', pnl: 64.90, date: dates.Fri, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA100', dir: 'Buy', pnl: 31.25, date: dates.Fri, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA30', dir: 'Buy', pnl: 45.10, date: dates.Fri, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA30', dir: 'Buy', pnl: 21.30, date: dates.Sat, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA30', dir: 'Buy', pnl: 38.40, date: dates.Sat, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'USA30', dir: 'Buy', pnl: 28.50, date: dates.Sun, eb: 'Confident', ea: 'Calm', notes: 'Scalp target hit' },
    { asset: 'XAUUSD', dir: 'Buy', pnl: 47.90, date: dates.Sun, eb: 'Confident', ea: 'Calm', notes: 'Asset take-profit reached' },
    { asset: 'XAUUSD', dir: 'Buy', pnl: 34.59, date: dates.Sun, eb: 'Confident', ea: 'Calm', notes: 'Asset take-profit reached' }
  ];

  // Map to Trade standard instances
  return rawTrades.map((t, i) => ({
    tradeId: `screenshot_t_${userId}_${i}`,
    userId,
    asset: t.asset === 'USA152' ? 'USA100' : t.asset,
    direction: t.dir,
    profitLoss: t.pnl,
    riskReward: '2.1:1',
    emotionBefore: t.eb,
    emotionAfter: t.ea,
    ruleFollowed: t.pnl >= 0 || Math.random() > 0.4,
    notes: t.notes,
    createdAt: t.date
  }));
};
