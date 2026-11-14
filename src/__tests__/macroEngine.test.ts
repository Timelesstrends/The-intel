import { describe, it, expect } from 'vitest';
import { resolveUnifiedAssetDirection } from '../lib/macroBiasStore';
import { computeStructureFromBars, DailyCandleBar } from '../lib/dailyMarketStructure';
import { mergeTradesLists } from '../lib/cloudSyncService';
import { getNextCriticalCountdown, parseEventReleaseTimestamp } from '../lib/eventAlertScheduler';
import { computeEventMacroAnalysis, INITIAL_MACRO_EVENTS, MacroNewsEvent } from '../data/macroProtocolData';
import { Trade } from '../types';

describe('The Intel Macro & Market Structure Engine', () => {
  it('resolves aligned Sell bias on XAU/USD when Reflation, strong USD, and Bearish Gold event bias align', () => {
    const res = resolveUnifiedAssetDirection('XAU/USD', {
      activeRegime: 'REFLATION',
      realYieldBps: 5,
      dxyPct: 0.45,
      goldPct: -0.75,
      eventGoldBias: 'Bearish',
    });

    expect(res.direction).toBe('Sell');
    expect(res.macroBias).toBe('Bearish');
    expect(res.score).toBeLessThanOrEqual(-2);
    expect(res.conviction).toBeGreaterThanOrEqual(70);
  });

  it('resolves inverse correlation between EUR/USD (Sell) and USD/JPY (Buy) on strong USD shock', () => {
    const eurRes = resolveUnifiedAssetDirection('EUR/USD', {
      activeRegime: 'REFLATION',
      dxyPct: 0.4,
      realYieldBps: 4,
      us2yChangeBps: 6,
      eventUsdBias: 'Bullish',
    });
    const jpyRes = resolveUnifiedAssetDirection('USD/JPY', {
      activeRegime: 'REFLATION',
      dxyPct: 0.4,
      realYieldBps: 4,
      us2yChangeBps: 6,
      eventUsdBias: 'Bullish',
    });

    expect(eurRes.direction).toBe('Sell');
    expect(jpyRes.direction).toBe('Buy');
  });

  it('prevents Gold Buy signal when eventGoldBias is Bearish and DXY is positive', () => {
    const res = resolveUnifiedAssetDirection('XAU/USD', {
      activeRegime: 'STAGFLATION',
      realYieldBps: -6,
      dxyPct: 0.1,
      goldPct: 0.6,
      eventGoldBias: 'Bearish',
    });

    expect(res.direction).not.toBe('Buy');
  });

  it('computes hot CPI surprise and incorporates custom macro score overrides deterministically', () => {
    const cpiEvent = INITIAL_MACRO_EVENTS.find((e) => e.code === 'CPI') || INITIAL_MACRO_EVENTS[0];
    const baseAnalysis = computeEventMacroAnalysis(cpiEvent, cpiEvent.forecast + 0.3);
    const overriddenAnalysis = computeEventMacroAnalysis(cpiEvent, cpiEvent.forecast + 0.3, {
      inflation: -2,
      fed: -2,
      realYields: -2,
    });

    expect(baseAnalysis.surpriseDirection).toBe('POSITIVE_BEAT');
    expect(overriddenAnalysis.totalScore).not.toBe(baseAnalysis.totalScore);
    expect(overriddenAnalysis.defaultMacroScores.inflation).toBe(-2);
  });

  it('detects authentic 3-candle Bullish and Bearish Fair Value Gaps (FVG), BSL/SSL, and VWAP from OHLCV bars', () => {
    const bars: DailyCandleBar[] = [
      { time: 'Nov 1', timestamp: 1, open: 100, high: 102, low: 99, close: 101, volume: 10000, vwap: 100.5 },
      { time: 'Nov 2', timestamp: 2, open: 101, high: 110, low: 100.5, close: 109, volume: 22000, vwap: 104.2 },
      // Bullish FVG: candle3.low (106) > candle1.high (102)
      { time: 'Nov 3', timestamp: 3, open: 109, high: 112, low: 106, close: 111, volume: 18000, vwap: 106.8 },
      { time: 'Nov 4', timestamp: 4, open: 111, high: 111.5, low: 108, close: 108.5, volume: 15000, vwap: 107.4 },
      { time: 'Nov 5', timestamp: 5, open: 108.5, high: 109, low: 98, close: 99, volume: 25000, vwap: 104.0 },
      // Bearish FVG: candle3.high (103) < candle1.low (108)
      { time: 'Nov 6', timestamp: 6, open: 99, high: 103, low: 97, close: 102, volume: 16000, vwap: 103.1 },
    ];

    const structure = computeStructureFromBars('XAUUSD', bars, 102);

    expect(structure.sessionHigh).toBe(112);
    expect(structure.sessionLow).toBe(97);
    expect(structure.currentVwap).toBe(103.1);
    expect(structure.structureState).toBe('BEARISH_ORDER_FLOW');
    expect(structure.bullishFvg?.bottom).toBe(102);
    expect(structure.bullishFvg?.top).toBe(106);
    expect(structure.bearishFvg?.top).toBe(108);
    expect(structure.bearishFvg?.bottom).toBe(103);
  });

  it('merges local and cloud trades deduplicating by tradeId while preserving realized P&L', () => {
    const localTrades: Trade[] = [
      {
        tradeId: 't_1',
        userId: 'u_test',
        asset: 'XAU/USD',
        direction: 'Sell',
        profitLoss: 0,
        riskReward: '1:2',
        emotionBefore: 'Calm',
        emotionAfter: 'Calm',
        ruleFollowed: true,
        notes: 'Initial log',
        createdAt: '2026-11-12T10:00:00Z',
      },
      {
        tradeId: 't_2',
        userId: 'u_test',
        asset: 'EUR/USD',
        direction: 'Buy',
        profitLoss: 250,
        riskReward: '1:2.5',
        emotionBefore: 'Confident',
        emotionAfter: 'Calm',
        ruleFollowed: true,
        notes: 'New local trade',
        createdAt: '2026-11-13T09:00:00Z',
      },
    ];

    const cloudTrades: Trade[] = [
      {
        tradeId: 't_1',
        userId: 'u_test',
        asset: 'XAU/USD',
        direction: 'Sell',
        profitLoss: 1500,
        riskReward: '1:3',
        emotionBefore: 'Calm',
        emotionAfter: 'Confident',
        ruleFollowed: true,
        notes: 'Closed in profit on cloud journal',
        createdAt: '2026-11-12T10:00:00Z',
      },
    ];

    const merged = mergeTradesLists(cloudTrades, localTrades);

    expect(merged).toHaveLength(2);
    expect(merged[0].tradeId).toBe('t_2'); // newest first
    const t1 = merged.find((t) => t.tradeId === 't_1');
    expect(t1?.profitLoss).toBe(1500);
    expect(t1?.notes).toContain('Closed in profit');
  });

  it('parses catalyst timestamps and triggers 15m alert & 5m terminal lock countdown windows accurately', () => {
    const ts = parseEventReleaseTimestamp('2026-11-18', '08:30 EST');
    expect(ts).not.toBeNull();

    const baseEvt = INITIAL_MACRO_EVENTS[0];
    const events: MacroNewsEvent[] = [
      {
        ...baseEvt,
        id: 'evt_test_high',
        title: 'Test High Impact',
        date: '2026-11-18',
        releaseTime: '08:30 EST',
        importance: 'High',
        status: 'UPCOMING',
      },
      {
        ...baseEvt,
        id: 'evt_test_crit',
        title: 'Test Critical FOMC',
        date: '2026-11-19',
        releaseTime: '14:00 EST',
        importance: 'Critical',
        status: 'UPCOMING',
      },
    ];

    const critTarget = parseEventReleaseTimestamp('2026-11-19', '14:00 EST')!;
    // 4 minutes before Critical release
    const countdown = getNextCriticalCountdown(events, critTarget - 4 * 60 * 1000, 15);

    expect(countdown?.event.id).toBe('evt_test_crit');
    expect(countdown?.isWithinAlertWindow).toBe(true);
    expect(countdown?.isWithinLockWindow).toBe(true);
    expect(countdown?.formattedCountdown).toBe('00:04:00');
  });
});
