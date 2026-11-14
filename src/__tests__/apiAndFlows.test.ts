import { describe, it, expect } from 'vitest';
import {
  updateTradeInList,
  buildWorkspaceBackup,
  parseWorkspaceBackup,
  resolvePlanLinkedRiskSettings,
  DEFAULT_PERSISTED_MACRO_STATE,
} from '../lib/cloudSyncService';
import { CheckIn, Trade, TradingPlan } from '../types';

describe('The Intel Journal Lifecycle, Backup & Risk Flows', () => {
  it('closes an open $0 setup cleanly with updateTradeInList while preserving newest-first sort order', () => {
    const initialTrades: Trade[] = [
      {
        tradeId: 't_older',
        userId: 'u_test',
        asset: 'XAU/USD',
        direction: 'Sell',
        profitLoss: 0,
        riskReward: '1:2',
        emotionBefore: 'Calm',
        emotionAfter: 'Calm',
        ruleFollowed: true,
        notes: 'Logged from Macro Terminal at liquidity sweep.',
        createdAt: '2026-11-12T08:00:00.000Z',
      },
      {
        tradeId: 't_newer',
        userId: 'u_test',
        asset: 'EUR/USD',
        direction: 'Buy',
        profitLoss: 320,
        riskReward: '1:2.5',
        emotionBefore: 'Confident',
        emotionAfter: 'Confident',
        ruleFollowed: true,
        notes: 'London open impulse continuation.',
        createdAt: '2026-11-13T08:00:00.000Z',
      },
    ];

    const closedOlder: Trade = {
      ...initialTrades[0],
      profitLoss: 940.5,
      riskReward: '1:3.1',
      emotionAfter: 'Confident',
      ruleFollowed: true,
      notes: 'Closed TP2 after US02Y + NFP confirmation.',
    };

    const updated = updateTradeInList(initialTrades, closedOlder);

    expect(updated).toHaveLength(2);
    expect(updated[0].tradeId).toBe('t_newer');
    const updatedOlder = updated.find((t) => t.tradeId === 't_older');
    expect(updatedOlder?.profitLoss).toBe(940.5);
    expect(updatedOlder?.riskReward).toBe('1:3.1');
    expect(updatedOlder?.notes).toContain('Closed TP2');
  });

  it('roundtrips full workspace backup JSON including trades, checkIns, tradingPlan, and macroState', () => {
    const trades: Trade[] = [
      {
        tradeId: 't_backup_1',
        userId: 'u_test',
        asset: 'NAS100',
        direction: 'Buy',
        profitLoss: 615,
        riskReward: '1:2',
        emotionBefore: 'Calm',
        emotionAfter: 'Confident',
        ruleFollowed: true,
        notes: 'Disinflation risk-on rotation.',
        createdAt: '2026-11-13T14:30:00.000Z',
      },
    ];

    const checkIns: CheckIn[] = [
      {
        id: 'ci_1',
        userId: 'u_test',
        date: '2026-11-13',
        sleepHours: 7.5,
        sleepQuality: 8,
        stressLevel: 3,
        urgeToTrade: 4,
        readinessScore: 86,
        statusColor: 'Green',
        explanation: 'High readiness.',
        timestamp: '2026-11-13T07:00:00.000Z',
      },
    ];

    const tradingPlan: TradingPlan = {
      tradingStyle: { duration: 'Intraday', rules: ['Wait for 15m close'] },
      entryExit: { tools: 'FVG + VWAP', rules: ['Confirm yield alignment'] },
      myGoal: { monthlyTarget: '$3000', currency: 'USD', rules: ['Max 2 trades/day'] },
      riskManagement: { minRiskReward: '1:2', maxDrawdown: '3%', riskPerTrade: '1%', currency: 'USD', rules: ['1% per trade on $50,000'] },
      psychology: { rules: ['Never revenge trade'] },
      goldenRules: { rules: ['Protect capital first'] },
    };

    const backup = buildWorkspaceBackup({
      trades,
      checkIns,
      tradingPlan,
      uid: 'u_test',
    });

    const json = JSON.stringify(backup);
    const restored = parseWorkspaceBackup(json);

    expect(restored.version).toBe(1);
    expect(restored.trades).toHaveLength(1);
    expect(restored.trades[0].asset).toBe('NAS100');
    expect(restored.checkIns).toHaveLength(1);
    expect(restored.checkIns[0].readinessScore).toBe(86);
    expect(restored.tradingPlan?.myGoal.monthlyTarget).toBe('$3000');
    expect(restored.macroState.accountSize).toBe(DEFAULT_PERSISTED_MACRO_STATE.accountSize);
  });

  it('rejects malformed or incomplete backup payloads clearly', () => {
    expect(() => parseWorkspaceBackup('not valid json')).toThrow();
    expect(() => parseWorkspaceBackup(JSON.stringify({ version: 1, trades: [] }))).toThrow(
      /missing required trades or checkIns/i
    );
  });

  it('resolves safe default plan-linked risk settings outside browser storage', () => {
    const settings = resolvePlanLinkedRiskSettings();
    expect(settings.accountSize).toBeGreaterThan(0);
    expect(settings.riskPercent).toBeGreaterThan(0);
    expect(settings.maxDailyLossDollars).toBeGreaterThan(0);
  });
});
