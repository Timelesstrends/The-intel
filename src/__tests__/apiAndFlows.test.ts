import { describe, it, expect, vi, afterEach } from 'vitest';
import { Capacitor } from '@capacitor/core';
import {
  updateTradeInList,
  buildWorkspaceBackup,
  parseWorkspaceBackup,
  resolvePlanLinkedRiskSettings,
  DEFAULT_PERSISTED_MACRO_STATE,
} from '../lib/cloudSyncService';
import { apiFetch, getApiUrl } from '../lib/api';
import { requestMacroAiIntel } from '../lib/macroAiService';
import { CheckIn, Trade, TradingPlan } from '../types';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

  it('falls back to hosted backend when static/SPA host serves HTML for public macro telemetry GET', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('<!doctype html><html></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, calendarCount: 534 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch('/api/macro-terminal-feed');
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe(getApiUrl('/api/macro-terminal-feed'));
    expect(String(fetchMock.mock.calls[1][0])).toMatch(
      /^https:\/\/ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325\.europe-west2\.run\.app\/api\/macro-terminal-feed$/
    );
    const body = await res.json();
    expect(body.calendarCount).toBe(534);
  });

  it('falls back to hosted backend when static host returns 404/HTML for stateless public AI POST routes', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, intel: 'Live Gemini analysis', isFallback: false }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch('/api/gemini/macro-intel', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'daily_macro_dispatch', payload: {} }),
    });
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toMatch(
      /^https:\/\/ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325\.europe-west2\.run\.app\/api\/gemini\/macro-intel$/
    );
    const body = await res.json();
    expect(body.intel).toBe('Live Gemini analysis');
  });

  it('propagates real backend AI errors cleanly in requestMacroAiIntel instead of returning static fallback templates', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY is not configured on the backend server.',
          code: 'GEMINI_API_KEY_MISSING',
        }),
        { status: 503, headers: { 'content-type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await requestMacroAiIntel('daily_macro_dispatch', { activeRegime: 'REFLATION' });
    expect(result.success).toBe(false);
    expect(result.intel).toBe('');
    expect(result.isFallback).toBe(false);
    expect(result.error).toContain('GEMINI_API_KEY');
  });

  it('routes all API paths to remote backend on native Capacitor Android (https://localhost) WebViews', () => {
    vi.stubGlobal('window', { location: { protocol: 'https:', hostname: 'localhost' } });
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

    expect(getApiUrl('/api/behavioral-diagnostics')).toBe(
      'https://ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325.europe-west2.run.app/api/behavioral-diagnostics'
    );
  });

  it('does not redirect private/POST requests to public telemetry fallback', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response('Not found', { status: 404 })
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiFetch('/api/journal', { method: 'POST', body: '{}' });
    expect(res.status).toBe(404);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
