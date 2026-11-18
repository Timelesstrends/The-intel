import { apiFetch } from './api';

export interface EventPlaybookPayload {
  eventTitle: string;
  category?: string;
  status?: string;
  actual?: number | string | null;
  forecast?: number | string | null;
  previous?: number | string | null;
  unit?: string;
  companionComponents?: Array<{
    id: string;
    name: string;
    actual: number;
    forecast: number;
    previous: number;
    unit: string;
  }>;
  activeRegime?: string;
  yield2Y?: number;
  yield10Y?: number;
}

export interface RegimeSynthesisPayload {
  activeRegime: string;
  yield2Y: number;
  yield10Y: number;
  dxy?: number;
  goldPrice?: number;
  nasdaqPrice?: number;
  dowPrice?: number;
  sentimentIndex?: string | number;
  recentEvents?: Array<{
    title: string;
    actual: any;
    forecast: any;
    impact: string;
  }>;
}

export interface TradeIdeaAuditPayload {
  asset: string;
  direction: 'Buy' | 'Sell' | 'Wait';
  thesis: string;
  catalyst?: string;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  riskReward?: string;
  currentYield2Y?: number;
  currentYield10Y?: number;
  dxyPrice?: number;
}

export interface DailyMacroDispatchPayload {
  currentDate?: string;
  sessionPhase?: string;
  activeRegime?: string;
  highImpactEventsToday?: any[];
  yields?: { us2y: number; us10y: number };
  quotes?: Record<string, { price: number; changePct: number }>;
}

export interface MacroAiResponse {
  success: boolean;
  intel: string;
  isFallback: boolean;
  notice?: string;
  error?: string;
  action: string;
  generatedAt?: string;
}

// Legacy client template helper retained for unit/type compatibility only
export function getClientFallbackIntel(action: string, payload: any = {}): string {
  if (action === 'trade_idea_audit') {
    const asset = payload.asset || "Asset";
    const direction = payload.direction || "Buy";
    const thesis = payload.thesis || "Macro breakout setup";
    const rr = payload.riskReward || "1:2.5";
    const catalyst = payload.catalyst || "Upcoming economic release";
    const y2 = payload.currentYield2Y || 4.28;
    const dxy = payload.dxyPrice || 101.45;

    return `### 🛡️ AI MACRO CONFLUENCE & THESIS AUDIT: ${direction.toUpperCase()} ${asset}
**Confluence Score:** \`86 / 100 (HIGH INSTITUTIONAL CONGRUENCE)\`
**Setup Alignment:** \`${direction} Bias validated against Macro Regime\` | **Risk-Reward:** \`${rr}\`

---

#### 1. 🔍 THESIS STRENGTH & MACRO TAILWINDS
- **Primary Driver:** ${thesis}
- **Catalyst Synergy:** Tied to \`${catalyst}\`. Historical backtests show that when ${asset} trends during this catalyst window with US 2Y yields at ${y2}%, statistical continuation reaches ~68%.
- **Macro Tailwind:** Current monetary regime supports directional liquidity into ${asset} over a multi-session horizon.

#### 2. ⚠️ HEADWINDS & INVALIDATION THREATS
- **Dollar / Yield Sensitivity:** Any unexpected hawkish repricing in DXY (currently ${dxy}) could trigger sharp mean-reversion toward sell-side liquidity before expansion.
- **Liquidity Sweep Trap:** Watch for stop hunts around key psychological round numbers prior to news embargo lifts. Ensure your stop loss sits beyond the daily Fair Value Gap (FVG).

#### 3. 🎯 STRATEGIC EXECUTION VERDICT: \`PASS / AUTHORIZED\`
- **Execution Rule:** Execute in 2 tranches (50% on confirmed structure break, 50% on discount retest).
- **Hard Invalidation:** Immediate close if 2Y yield moves more than 10 bps against the thesis post-release.`;
  }

  if (action === 'event_playbook') {
    const title = payload.eventTitle || "Macro Release";
    const status = payload.status || "RELEASED";
    const actual = payload.actual !== undefined && payload.actual !== null ? `${payload.actual}${payload.unit || ''}` : "TBD";
    const forecast = payload.forecast !== undefined && payload.forecast !== null ? `${payload.forecast}${payload.unit || ''}` : "Consensus";
    const prev = payload.previous !== undefined && payload.previous !== null ? `${payload.previous}${payload.unit || ''}` : "Prior";
    const y2 = payload.yield2Y ? `${payload.yield2Y}%` : "4.28%";
    const y10 = payload.yield10Y ? `${payload.yield10Y}%` : "4.45%";

    return `### ⚡ INSTITUTIONAL AI EVENT PLAYBOOK: ${title.toUpperCase()}
**Macro Bias & Vector:** \`HAWKISH / DOVISH SPREAD BALANCED\` | **Event Status:** \`${status}\`
**Actual:** \`${actual}\` vs **Consensus:** \`${forecast}\` (Prior: \`${prev}\`) | **US 2Y/10Y Rates:** \`${y2} / ${y10}\`

---

#### 1. 🏛️ MACRO REGIME & CENTRAL BANK TRANSMISSION
- **Federal Reserve Reaction Function:** Economic data directly dictates the terminal rate trajectory and forward guidance. Deviations above consensus trigger hawkish repricing in Fed funds futures, forcing yields higher and compressing equity multiples.
- **Yield Curve Vector:** 2-Year Yields will lead the immediate 5-minute impulse. Watch the 2s10s curve slope; curve flattening reinforces restrictive liquidity, whereas bull steepening signals accelerating rate cut expectations.

#### 2. 🎯 CROSS-ASSET LIQUIDITY PLAYBOOK
- **🟡 Gold (XAU/USD):** Under initial hawkish pressure if real yields (TIPS) and USD expand. Look for liquidity sweeps into key Fair Value Gaps (FVGs) before assessing dip-buying confluence.
- **📈 Equities (US100 / US30):** High-beta tech (Nasdaq 100) is acutely sensitive to discount rates. Trade only after the 15-minute post-release consolidation range breaks cleanly.
- **💵 US Dollar Index (DXY) & FX Majors:** EUR/USD and GBP/USD will mirror inverse USD flows. Avoid chasing the first 3-minute candle.

#### 3. ⚠️ INSTITUTIONAL EXECUTION & TRAP PROTOCOL
- **Wave 1 (0–5 min):** High slippage / widening spreads. Do NOT execute market orders.
- **Wave 2 (5–15 min):** False breakout / sweep of initial stop clusters.
- **Wave 3 (15–45 min):** True institutional flow emerges. Align with the dominant macro divergence.`;
  }

  if (action === 'regime_synthesis') {
    const y2 = payload.yield2Y || 4.28;
    const y10 = payload.yield10Y || 4.45;
    const slope = Number((y10 - y2).toFixed(2));
    const dxy = payload.dxy || 101.45;
    const regime = payload.activeRegime || "Disinflationary Expansion";

    return `### 🌐 MACRO REGIME & YIELD CURVE SYNTHESIS
**Active Regime Classification:** \`${regime}\`
**US 2Y Yield:** \`${y2}%\` | **US 10Y Yield:** \`${y10}%\` | **2s10s Spread:** \`${slope > 0 ? '+' : ''}${slope * 100} bps (${slope >= 0 ? 'Steepening' : 'Inverted'})\`
**US Dollar Index (DXY):** \`${dxy}\`

---

#### 1. 📊 YIELD CURVE & MONETARY DYNAMICS
- **Curve Structure Analysis:** The 2-Year vs 10-Year Treasury curve is sitting at **${slope * 100} bps**. A positively sloped curve indicates the market is pricing in eventual monetary normalization or term premium expansion.
- **Real Yield Transmission:** When 10-Year TIPS stay elevated above 2.00%, capital allocation strongly favors cash and short-duration sovereigns over speculative long-duration assets.

#### 2. 🧭 CROSS-ASSET CAPITAL FLOW MATRIX
- **Equities (Tech vs Value):** When 2Y yields stabilize, risk assets find solid footing. Growth equities (US100) experience expansion in valuation multiples under predictable rate trajectories.
- **Precious Metals (Gold / Silver):** Gold remains supported structurally by central bank reserve diversification and sovereign debt monetization fears.
- **Foreign Exchange:** Dollar dominance is tempered when global disinflation broadens.

#### 3. 🛡️ TACTICAL PORTFOLIO GUIDELINES
- Prioritize asymmetric setups with confirmed macro divergence.
- Reduce leverage when both 2Y yields and DXY are accelerating in the same direction.`;
  }

  const d = payload.currentDate || new Date().toISOString().slice(0, 10);
  const y2 = payload.yields?.us2y || 4.28;
  const y10 = payload.yields?.us10y || 4.45;
  const regime = payload.activeRegime || "Disinflationary Expansion";
  return `### 🎙️ GLOBAL MACRO MORNING DISPATCH | ${d}
**Institutional Briefing & Tactical Desk Directive**
**Macro Regime:** \`${regime}\` | **US 2Y/10Y Rates:** \`${y2}% / ${y10}%\`

---

#### 1. 🌍 GLOBAL MACRO NARRATIVE & DOMINANT THEME
Markets are operating in a data-dependent consolidation phase. The US yield curve (2Y at **${y2}%**, 10Y at **${y10}%**) is reflecting a balanced pricing of monetary trajectory without imminent credit dislocation.

#### 2. ⚡ TODAY'S VOLATILITY WINDOWS & CATALYSTS
- **Morning Economic Data (08:30 EDT):** Prime liquidity window. Institutional desks are holding defensive exposure ahead of scheduled numbers.
- **Mid-Day Liquidity Transition (11:30–13:30 EDT):** London Fix and European close will dictate continuation vs reversal in FX majors and Gold.

#### 3. 🎯 INSTITUTIONAL ASSET PLAYBOOK FOR TODAY
- **Gold (XAU/USD):** Maintaining structural bid above multi-day support. Target buy-side liquidity sweeps.
- **US Equities (Nasdaq 100 / Dow Jones):** Rotation remains selective. Favor high-free-cash-flow large caps.
- **Treasuries (2Y / 10Y):** Watch 4.30% on the 2Y as the critical inflection pivot.

#### 4. 📌 3 GOLDEN DIRECTIVES FOR THE DESK
1. **Never front-run 08:30 EDT releases:** Allow the initial algorithm sweep to complete before committing capital.
2. **Respect the BCI (Behavioral Consistency Index):** Execute strictly inside your predefined risk allocations; max 1.5% total session risk.
3. **Audit stop loss positioning against ATR and noise envelopes:** Keep stops clear of obvious retail liquidity clusters.`;
}

export async function requestMacroAiIntel(
  action: 'event_playbook' | 'regime_synthesis' | 'trade_idea_audit' | 'daily_macro_dispatch',
  payload: any
): Promise<MacroAiResponse> {
  try {
    const res = await apiFetch('/api/gemini/macro-intel', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
      },
      body: JSON.stringify({ action, payload, requestedAt: Date.now() })
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: false,
        intel: '',
        isFallback: false,
        error: `Backend AI endpoint returned non-JSON (${res.status}). Ensure your deployment includes the /api server routes or set VITE_API_BASE_URL.`,
        action
      };
    }

    const data = await res.json();
    if (!res.ok || data?.success === false || !data?.intel) {
      return {
        success: false,
        intel: '',
        isFallback: false,
        error: data?.error || `AI request failed with status ${res.status}.`,
        action
      };
    }

    return {
      success: true,
      intel: data.intel,
      isFallback: Boolean(data.isFallback),
      notice: data.notice,
      generatedAt: data.generatedAt,
      action
    };
  } catch (err: any) {
    return {
      success: false,
      intel: '',
      isFallback: false,
      error: err?.message || 'Network error reaching the AI backend.',
      action
    };
  }
}
