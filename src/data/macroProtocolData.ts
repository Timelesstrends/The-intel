export type MacroRegimeId = 'GOLDILOCKS' | 'REFLATION' | 'STAGFLATION' | 'DEFLATION_RECESSION';

export interface MacroRegimeInfo {
  id: MacroRegimeId;
  name: string;
  growthDirection: 'UP' | 'DOWN';
  inflationDirection: 'UP' | 'DOWN';
  summary: string;
  fedPosture: string;
  bestFor: string[];
  avoid: string[];
  color: string;
  tradingApproach: string;
}

export interface SubComponentPrint {
  id: string;
  name: string;
  actual: number;
  forecast: number;
  previous: number;
  unit: string;
  weight: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  higherIsHawkish: boolean;
  interpretationNote: string;
}

export interface CrossMarketQuote {
  symbol: string;
  name: string;
  category: 'YIELD' | 'FX' | 'COMMODITY' | 'INDEX';
  before: number;
  after: number;
  change: number;
  changeUnit: 'bps' | '%' | 'pts';
  direction: 'UP' | 'DOWN' | 'FLAT';
}

export type EventCategory =
  | 'Inflation'
  | 'Employment'
  | 'Economic Growth'
  | 'Consumer Activity'
  | 'Manufacturing'
  | 'Monetary Policy'
  | 'Interest Rates';

export type ImportanceLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface MacroNewsEvent {
  id: string;
  code:
    | 'CPI'
    | 'PCE'
    | 'PPI'
    | 'FOMC'
    | 'NFP'
    | 'ISM_MFG'
    | 'ISM_SVC'
    | 'ADP'
    | 'GDP'
    | 'RETAIL'
    | 'CLAIMS'
    | 'MICHIGAN'
    | 'JOLTS'
    | 'ECB'
    | 'BOE'
    | 'BOJ'
    | 'CUSTOM';
  title: string;
  shortName: string;
  date: string; // YYYY-MM-DD
  releaseTime: string; // HH:mm EST/EDT
  country: 'USD' | 'EUR' | 'GBP' | 'JPY';
  importance: ImportanceLevel;
  category: EventCategory;
  status: 'RELEASED' | 'UPCOMING' | 'LIVE_NOW';
  actual: number | null;
  forecast: number;
  whisperNumber: number;
  previous: number;
  revisedPrevious?: number;
  unit: string;
  period?: string;
  sourceAgency?: string;
  isLiveSynced?: boolean;
  higherIsHawkish: boolean;
  threeMonthTrend: 'COOLING' | 'ACCELERATING' | 'STABLE' | 'VOLATILE';
  historicalPrints: { label: string; actual: number; forecast: number }[];
  marketPositioning: {
    skewDescription: string;
    crowdedSide: 'HAWKISH_USD_LONG' | 'DOVISH_CUTS_PRICED' | 'BALANCED' | 'RISK_ON_EQUITIES';
    convictionPercent: number;
    fedCutProbBefore: number;
    fedCutProbAfter: number;
  };
  components: SubComponentPrint[];
  crossMarket: {
    us2y: { before: number; after: number };
    us10y: { before: number; after: number };
    realYield10y: { before: number; after: number };
    dxy: { before: number; after: number };
    gold: { before: number; after: number };
    nasdaq: { before: number; after: number };
    us30: { before: number; after: number };
  };
  fomcExtras?: {
    statementChanges: string[];
    dotPlotMedian2026: number;
    dotPlotPrior2026: number;
    powellTone: 'HAWKISH' | 'DOVISH' | 'BALANCED_PATIENT';
    qtStatus: string;
  };
}

export interface ScenarioForecast {
  id: 'A' | 'B' | 'C';
  label: string;
  posture: 'Hawkish / Risk-Off' | 'Neutral / In-Line' | 'Dovish / Risk-On';
  expectedResult: string;
  economicInterpretation: string;
  fedInterpretation: string;
  yieldReaction: string;
  usdReaction: string;
  goldReaction: string;
  nasdaqReaction: string;
  us30Reaction: string;
  probability: number;
  isTriggered: boolean;
}

export interface MacroScoreBreakdown {
  inflation: number; // -2 to +2 (Positive = Risk-On / Bullish Gold & Nasdaq / Dovish Fed; Negative = Hawkish Fed / Risk-Off)
  growth: number;
  employment: number;
  fed: number;
  rateExpectations: number;
  yield2y: number;
  yield10y: number;
  realYields: number;
  usd: number;
  technicalStructure: number;
}

export interface SnapshotAnalysisResult {
  event: MacroNewsEvent;
  effectiveActual: number;
  surpriseDelta: number;
  surprisePercent: number;
  surpriseDirection: 'POSITIVE_BEAT' | 'NEGATIVE_MISS' | 'IN_LINE';
  surpriseMagnitude: 'Small' | 'Moderate' | 'Large' | 'Extreme';
  headlineVsComponentsVerdict: 'CONFIRMED' | 'CONFLICTING_DIVERGENCE' | 'REVISION_TRAP';
  componentSurpriseDriver: string;
  underlyingSignal: 'More Hawkish' | 'More Dovish' | 'Neutral' | 'Conflicting';
  inflationImplication: 'Inflation is accelerating' | 'Inflation is cooling' | 'Inflation is stable';
  growthImplication: 'Growth accelerating' | 'Growth slowing' | 'Growth stable';
  employmentImplication: 'Labour market strengthening' | 'Labour market weakening' | 'Labour market stable';
  impliedRegime: MacroRegimeId;
  fedBias: 'Strongly Hawkish' | 'Hawkish' | 'Neutral' | 'Dovish' | 'Strongly Dovish';
  materiallyChangesFedPath: 'Yes' | 'No' | 'Unclear';
  fedPathChangeExplanation: string;
  yieldCurveState: 'Steepening' | 'Flattening' | 'No significant change';
  treasuryConfirmation: 'Strong' | 'Moderate' | 'Weak' | 'Conflicting';
  usdConfirmation: 'Strong' | 'Moderate' | 'Weak' | 'Conflicting';
  crossMarketConfirmation: 'Strong confirmation' | 'Moderate confirmation' | 'Conflicting signals';
  marketReactionVsFundamental: 'Confirmed' | 'Partially confirmed' | 'Contradicted';
  contradictionReasons: string[];
  assetBiases: {
    usd: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
    gold: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
    nasdaq: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
    us30: 'Bullish' | 'Bearish' | 'Neutral' | 'Conflicted';
  };
  scenarios: ScenarioForecast[];
  secondOrderChain: string[];
  fourteenQuestions: { step: number; question: string; answer: string; status: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'WARNING' }[];
  defaultMacroScores: MacroScoreBreakdown;
  totalScore: number; // -20 to +20
  scoreInterpretation: string;
  recommendedAction: 'Long' | 'Short' | 'Wait' | 'No Trade';
  confidencePercent: number;
  invalidationCriteria: {
    macro: string;
    yields: string;
    usd: string;
    technical: string;
  };
}

export const MACRO_REGIMES: Record<MacroRegimeId, MacroRegimeInfo> = {
  GOLDILOCKS: {
    id: 'GOLDILOCKS',
    name: 'Regime 1: Goldilocks (Soft Landing)',
    growthDirection: 'UP',
    inflationDirection: 'DOWN',
    summary: 'Economy growing steadily without overheating while disinflation continues.',
    fedPosture: 'Fed on hold or cutting gradually toward neutral',
    bestFor: ['Nasdaq / Growth Stocks', 'US30 / Equities', 'Corporate Credit'],
    avoid: ['Long-Duration Bonds', 'Defensive Cash', 'Short Equities'],
    color: '#22C55E',
    tradingApproach: 'Buy dips in Nasdaq/US100 & cyclical risk assets on cool inflation prints; fade USD spikes.'
  },
  REFLATION: {
    id: 'REFLATION',
    name: 'Regime 2: Reflation (No Landing / Overheating)',
    growthDirection: 'UP',
    inflationDirection: 'UP',
    summary: 'Economy accelerating alongside rising price pressures; demand-pull inflation.',
    fedPosture: 'Fed pausing cuts, hawkish hold, or hiking rates',
    bestFor: ['USD (DXY)', 'Commodities', 'Value Stocks / Energy'],
    avoid: ['Long-Duration Treasury Bonds', 'High-Multiple Growth Stocks'],
    color: '#F59E0B',
    tradingApproach: 'Follow rising 2Y/10Y yields into long USD setups; pressure on Gold and Nasdaq when real yields surge.'
  },
  STAGFLATION: {
    id: 'STAGFLATION',
    name: 'Regime 3: Stagflation (Policy Trap)',
    growthDirection: 'DOWN',
    inflationDirection: 'UP',
    summary: 'Economy slowing & labor weakening, but inflation remains sticky and elevated.',
    fedPosture: 'Fed trapped — cannot cut aggressively despite growth weakness',
    bestFor: ['Gold (XAUUSD)', 'Hard Commodities', 'Cash / Short-Term T-Bills'],
    avoid: ['Equities (Nasdaq & US30)', 'Long-Duration Bonds (both get crushed)'],
    color: '#EF4444',
    tradingApproach: 'Gold is the premier stagflation hedge; sell rallies in Nasdaq as margins and multiples compress.'
  },
  DEFLATION_RECESSION: {
    id: 'DEFLATION_RECESSION',
    name: 'Regime 4: Deflation / Recession (Hard Landing)',
    growthDirection: 'DOWN',
    inflationDirection: 'DOWN',
    summary: 'Economic contraction, collapsing payrolls, and falling consumer/producer prices.',
    fedPosture: 'Fed cutting rates aggressively to stimulate demand',
    bestFor: ['Long-Duration Treasury Bonds', 'Gold (Safe Haven + Lower Real Yields)', 'Growth Stocks (once cuts stabilize)'],
    avoid: ['Industrial Commodities', 'Cyclical Stocks', 'High-Yield Credit'],
    color: '#38BDF8',
    tradingApproach: 'Long Treasuries (Yields↓↓) and Gold; watch for initial equity liquidation before Fed easing floor.'
  }
};

export interface CoreIndicatorGuide {
  id: string;
  code: string;
  title: string;
  alsoCalled: string;
  measures: string;
  derivedVia: string;
  whyTradersCare: string;
  usualEffect: string;
  watchComponents: string[];
  tradingRelationshipHot: string;
  tradingRelationshipCool: string;
  proNotes: string[];
  keyQuestion: string;
  checklistQuestions: { section?: string; items: string[] }[];
}

export const CORE_INDICATOR_GUIDES: CoreIndicatorGuide[] = [
  {
    id: 'PCE',
    code: 'PCE',
    title: 'PCE — Personal Consumption Expenditures Price Index',
    alsoCalled: "Core PCE, Fed's Preferred Inflation Gauge",
    measures: 'The change in prices of goods and services purchased by consumers (dynamic basket).',
    derivedVia: 'Bureau of Economic Analysis (BEA) using GDP report data.',
    whyTradersCare: 'The Federal Reserve targets 2% PCE inflation, not CPI. PCE uses a dynamic basket that accounts for consumer substitution and broader healthcare scope, running 0.3–0.5% lower than CPI.',
    usualEffect: 'Actual > Forecast = Bullish USD / Bearish Gold & Nasdaq',
    watchComponents: [
      'Core PCE MoM & YoY (Excludes food and energy — #1 Fed metric)',
      'Headline PCE MoM & YoY',
      'Supercore PCE Services ex-Housing',
      'Real PCE (Inflation-adjusted consumer spending)'
    ],
    tradingRelationshipHot: 'PCE ↑ → Fed hawkishness ↑ → Treasury yields ↑ → USD ↑ → Gold ↓ / Nasdaq ↓',
    tradingRelationshipCool: 'PCE ↓ → Fed dovishness ↑ → Treasury yields ↓ → USD ↓ → Gold ↑ / Nasdaq ↑',
    proNotes: [
      'PCE uses a DYNAMIC basket (changes with consumer behavior), whereas CPI uses a FIXED basket.',
      'A hot PCE print when earlier CPI was cool can violently REVERSE market positioning.'
    ],
    keyQuestion: 'Is Core PCE moving the Fed closer to or further away from its 2.0% policy objective?',
    checklistQuestions: [
      {
        section: 'Inflation & PCE Core Audit',
        items: [
          'Is Core PCE rising, falling, or stable relative to the 2.0% Fed target?',
          'Did Core PCE MoM beat or miss the 0.2% annualized target pace?',
          'Is inflation coming from goods, services, energy, or housing?',
          'Is Real PCE (inflation-adjusted spending) showing consumer resilience or exhaustion?',
          'Does this print confirm or reverse the earlier monthly CPI signal?'
        ]
      }
    ]
  },
  {
    id: 'CPI',
    code: 'CPI',
    title: 'CPI — Consumer Price Index',
    alsoCalled: 'Consumer Inflation, Headline & Core CPI',
    measures: 'Change in prices paid by urban consumers for a fixed basket of goods and services.',
    derivedVia: 'U.S. Bureau of Labor Statistics (BLS) across Food, Energy, Housing, Transportation, Medical Care, Recreation.',
    whyTradersCare: 'CPI is released earlier in the month than PCE and causes the largest immediate repricing of Fed rate expectations.',
    usualEffect: 'Actual > Forecast = Generally good for USD; Actual < Forecast = Generally bad for USD',
    watchComponents: [
      'Core CPI m/m & y/y (Excludes volatile food & energy)',
      'Headline CPI m/m & y/y',
      'Shelter / Owners Equivalent Rent (OER)',
      'Services inflation',
      'Supercore CPI (Core Services ex-Housing)'
    ],
    tradingRelationshipHot: 'CPI ↑ → Fed cut expectations ↓ → Treasury yields ↑ → USD ↑ → Gold ↓ / Nasdaq ↓',
    tradingRelationshipCool: 'CPI ↓ → Fed cut expectations ↑ → Treasury yields ↓ → USD ↓ → Gold ↑ / Nasdaq ↑',
    proNotes: [
      'Never trade "CPI high = sell Gold" blindly. Memorize: "What did this data do to expectations for future Fed policy?"',
      'Hot CPI after 3 months of cooling produces a much bigger reaction than Hot CPI after 3 months of hot prints.'
    ],
    keyQuestion: 'Did CPI materially change the expected path of Federal Reserve policy?',
    checklistQuestions: [
      {
        section: 'Before the Release',
        items: [
          'What is the consensus forecast for Headline and Core CPI (MoM & YoY)?',
          'What is the recent 3-month CPI trend?',
          'What are markets pricing for the next Fed meeting (CME FedWatch)?',
          'What are 2Y and 10Y Treasury yields doing before the release?',
          'Is USD or Gold/Nasdaq already heavily positioned for a particular outcome?'
        ]
      },
      {
        section: 'After the Release',
        items: [
          'Did Headline CPI and Core CPI beat or miss expectations?',
          'Which specific component caused the surprise (Shelter, Services, Energy, Core Goods)?',
          'Is the underlying inflation trend improving or re-accelerating?',
          'Did 2Y/10Y Treasury yields and DXY confirm the CPI signal?'
        ]
      }
    ]
  },
  {
    id: 'PPI',
    code: 'PPI',
    title: 'PPI — Producer Price Index',
    alsoCalled: 'Producer Prices, Wholesale Inflation',
    measures: 'Change in prices received by domestic producers for their goods, construction, and services.',
    derivedVia: 'BLS survey of wholesale and producer prices across major industries.',
    whyTradersCare: 'PPI measures upstream inflationary pressure before it reaches consumers and feeds directly into components of Core PCE (portfolio management, airfares, healthcare).',
    usualEffect: 'Actual > Forecast = Good for USD; Actual < Forecast = Bad for USD',
    watchComponents: [
      'Headline PPI m/m & y/y',
      'Core PPI m/m & y/y',
      'Services margins & PCE-feeding sub-components (Healthcare, Financial Services, Airline fares)',
      'Intermediate input costs'
    ],
    tradingRelationshipHot: 'Higher PPI → Upstream inflation concern ↑ → Fed cut expectations ↓ → Yields ↑ → USD ↑ → Gold/Nasdaq ↓',
    tradingRelationshipCool: 'Cooler PPI → Margin relief & disinflation pipeline → Fed cut expectations ↑ → Yields ↓ → USD ↓ → Gold/Nasdaq ↑',
    proNotes: [
      'The market trades the surprise and how PPI sub-components feed into the upcoming Core PCE calculation.',
      'Check if producers are able to pass higher input costs onto consumers or if margins are compressing.'
    ],
    keyQuestion: 'Does PPI suggest that future consumer inflation (CPI/PCE) is likely to become hotter or cooler?',
    checklistQuestions: [
      {
        section: 'PPI Pipeline Audit',
        items: [
          'Did Headline and Core PPI beat or miss expectations?',
          'Is PPI confirming or contradicting the recent CPI release?',
          'Are input costs increasing in PCE-relevant service industries?',
          'Did Treasury yields and USD react in alignment with the print?'
        ]
      }
    ]
  },
  {
    id: 'FOMC',
    code: 'FOMC',
    title: 'FOMC — Federal Open Market Committee & Rate Decision',
    alsoCalled: 'Fed Decision, Federal Funds Rate Target Range',
    measures: 'Monetary policy decision of the Federal Reserve, forward guidance, Dot Plot projections, and balance sheet policy (QT/QE).',
    derivedVia: 'Eight scheduled meetings per year by voting Federal Reserve members.',
    whyTradersCare: 'The FOMC sets the price of money. Markets react less to the expected rate decision and far more to signals about future policy (Statement redlines, Dot Plot, Powell press conference).',
    usualEffect: 'Hawkish FOMC = Bullish USD / Bearish Gold & Nasdaq; Dovish FOMC = Bearish USD / Bullish Gold & Nasdaq',
    watchComponents: [
      'Federal Funds Rate Decision (Hike, Cut, or Hold vs priced expectation)',
      'FOMC Statement language changes (Inflation, Employment, Financial Conditions)',
      'Summary of Economic Projections (SEP) & Median Dot Plot',
      'Chair Powell Press Conference Q&A tone',
      'Balance Sheet QT slowdown / taper signals'
    ],
    tradingRelationshipHot: 'Hawkish Fed → 2Y/Real Yields ↑ → USD ↑ → Gold ↓ / Nasdaq ↓',
    tradingRelationshipCool: 'Dovish Fed → 2Y/Real Yields ↓ → USD ↓ → Gold ↑ / Nasdaq ↑',
    proNotes: [
      '"Data dependent" = Fed keeping options open.',
      '"Restrictive for extended period" = Hawkish.',
      '"Appropriately restrictive" = Near peak / preparing for neutral.',
      '"Patient approach" = No rush to move.',
      'Watch QT slowdown/taper signals and Financial Conditions (credit spreads, VIX, DXY).'
    ],
    keyQuestion: "Was the Fed's overall message more hawkish or dovish than the market had already priced in?",
    checklistQuestions: [
      {
        section: 'Rate Decision & Statement',
        items: [
          'Did the Fed hike, cut, or hold — and was the vote unanimous?',
          'Did the Fed change its inflation, employment, or growth language in the Statement?',
          'Did it mention financial conditions or alter forward guidance?'
        ]
      },
      {
        section: 'Dot Plot & Powell Press Conference',
        items: [
          'Did the median Dot Plot rate projection change for the current and next year?',
          'Did Powell emphasize inflation risk or employment downside during Q&A?',
          'Did Powell push back against market rate-cut expectations?',
          'Did 2Y yields, 10Y yields, and USD sustain the initial FOMC move after the press conference?'
        ]
      }
    ]
  },
  {
    id: 'YIELDS',
    code: 'YIELDS',
    title: 'Bonds & U.S. Treasury Yields (2Y, 10Y, TIPS Real Yields)',
    alsoCalled: 'Government Bonds, 2Y Note, 10Y Benchmark, 10Y TIPS Real Yield',
    measures: 'The return investors demand to hold U.S. government debt; inverse to Treasury bond prices.',
    derivedVia: 'Real-time secondary Treasury bond market trading across T-Bills, Notes (2–10Y), Bonds (30Y), and TIPS.',
    whyTradersCare: 'Treasury yields are the bridge between Fed policy and asset prices. 2Y Yield = "What does the market think the Fed will do?" 10Y Yield = "What does the market think the longer-term growth/inflation picture looks like?" Real Yield = Nominal Yield − Inflation Expectations.',
    usualEffect: 'Bond Selling → Bond Price ↓ → Yields ↑ → USD ↑ → Gold ↓ / Nasdaq ↓',
    watchComponents: [
      '2-Year Treasury Yield (Ultra-sensitive to Fed policy rate path)',
      '10-Year Treasury Yield (Growth + Inflation expectations + Term premium)',
      '10-Year Real Yield / TIPS (Approximately -0.8 inverse correlation with Gold)',
      '2s10s Yield Curve Slope (Bull/Bear Steepening vs Flattening)'
    ],
    tradingRelationshipHot: 'Real Yields ↑ → Opportunity cost of non-yielding assets rises → Gold ↓ & High-duration Nasdaq ↓',
    tradingRelationshipCool: 'Real Yields ↓ → Lower discount rate & lower opportunity cost → Gold ↑ & Nasdaq ↑',
    proNotes: [
      'Bond Price ↑ → Yield ↓ | Bond Price ↓ → Yield ↑.',
      'For Gold specifically, 10Y Real Yields (TIPS) matter far more than nominal yields (-0.8 correlation), though central bank buying or geopolitical risk can cause temporary divergence.'
    ],
    keyQuestion: "What information is the Treasury bond market pricing that other markets haven't priced yet?",
    checklistQuestions: [
      {
        section: 'Treasury & Yield Confirmation',
        items: [
          'Are Treasury bonds being bought (Yields ↓) or sold (Yields ↑)?',
          'Is the 2Y moving more than the 10Y (Fed policy repricing vs long-term growth/fiscal)?',
          'Are 10Y Real Yields (TIPS) confirming the move?',
          'Is the yield curve steepening or flattening?',
          'Are USD, Gold, and Nasdaq confirming the Treasury yield move?'
        ]
      }
    ]
  },
  {
    id: 'ISM_MFG',
    code: 'ISM',
    title: 'ISM PMI — Purchasing Managers Index (Manufacturing & Services)',
    alsoCalled: 'ISM Report On Business, Diffusion Index',
    measures: 'Timely monthly operating momentum across U.S. business activity.',
    derivedVia: 'Monthly survey of ~300 purchasing and supply-management executives.',
    whyTradersCare: 'Purchasing managers see real-time changes in orders, production, hiring, and input prices before lagging GDP data. 50.0 is the expansion/contraction threshold.',
    usualEffect: 'Above 50 = Expansion; Below 50 = Contraction. Actual > Forecast = Good for USD.',
    watchComponents: [
      'Headline PMI (Above 50 = Expansion, Below 50 = Contraction)',
      'Prices Paid (Direct real-time business inflation pressure)',
      'New Orders (Forward-looking future activity)',
      'Employment (Labor demand inside factories/services)',
      'Production & Supplier Deliveries'
    ],
    tradingRelationshipHot: 'PMI > 50 + Prices Paid surging → Reflation / Hawkish Fed → Yields ↑ → USD ↑',
    tradingRelationshipCool: 'PMI > 50 + Prices Paid falling → Goldilocks expansion → Yields ↓/Stable → Nasdaq ↑',
    proNotes: [
      'A PMI of 52 with Prices Paid exploding produces a very different market reaction from a PMI of 52 with Prices Paid collapsing.',
      'PMI < 50 with Prices Paid surging is a classic Stagflation warning signal.'
    ],
    keyQuestion: 'Is the economy getting stronger or weaker — and is that happening alongside rising or falling inflation pressure?',
    checklistQuestions: [
      {
        section: 'ISM Sub-Component Breakdown',
        items: [
          'Is Headline PMI above or below the 50.0 expansion threshold?',
          'Are New Orders (future activity) and Employment increasing or contracting?',
          'Are Prices Paid accelerating (inflation risk) or cooling (disinflation)?',
          'Is the economy expanding while inflation falls (Goldilocks) or contracting while inflation rises (Stagflation)?'
        ]
      }
    ]
  },
  {
    id: 'ADP',
    code: 'ADP',
    title: 'ADP National Employment Report',
    alsoCalled: 'ADP Private Payrolls',
    measures: 'Estimated monthly change in U.S. private-sector employment.',
    derivedVia: 'Anonymized payroll data from ADP client businesses.',
    whyTradersCare: 'Provides an early Wednesday preview of private labor conditions two days before the official Friday NFP release.',
    usualEffect: 'Actual > Forecast = Good for USD; Actual < Forecast = Bad for USD',
    watchComponents: [
      'Headline Private Payroll Change',
      'Small vs Large Business Hiring breakdown',
      'Job Stayers vs Job Changers annual pay growth',
      'Service-providing vs Goods-producing sector split'
    ],
    tradingRelationshipHot: 'Strong ADP → Labor resilience → Higher yields & USD support heading into NFP',
    tradingRelationshipCool: 'Weak ADP → Cooling private hiring → Lower yields & USD pressure',
    proNotes: [
      "Don't treat ADP as a guaranteed NFP predictor. The two datasets measure different things (excludes government jobs) and can diverge significantly."
    ],
    keyQuestion: 'Does ADP suggest the private labor market is stronger or weaker than the market currently believes?',
    checklistQuestions: [
      {
        section: 'ADP Pre-NFP Audit',
        items: [
          'Did private employment beat or miss expectations, and how large was the surprise?',
          'Does ADP confirm or contradict recent Initial Jobless Claims and ISM Employment?',
          'Are wages for job stayers and job changers accelerating or decelerating?'
        ]
      }
    ]
  },
  {
    id: 'NFP',
    code: 'NFP',
    title: 'NFP — Non-Farm Payrolls (Employment Situation)',
    alsoCalled: 'Nonfarm Payrolls, Employment Change, Jobs Report',
    measures: 'Monthly change in employed people (excluding farm workers), Unemployment Rate, and Average Hourly Earnings.',
    derivedVia: 'BLS dual survey (Establishment Survey for payrolls/wages + Household Survey for unemployment/participation).',
    whyTradersCare: 'Employment drives the macro loop: Jobs → Income → Consumer Spending → Economic Growth & Inflation. It is half of the Fed’s Dual Mandate.',
    usualEffect: 'Actual > Forecast = Good for USD; Actual < Forecast = Bad for USD (subject to Unemployment & Wage quality)',
    watchComponents: [
      'Headline Non-Farm Payrolls Change (k)',
      'Unemployment Rate (%) — Household survey',
      'Average Hourly Earnings m/m & y/y (Wage inflation pressure)',
      'Prior 2-Month Net Payroll Revisions',
      'Labor-Force Participation Rate & Average Weekly Hours Worked'
    ],
    tradingRelationshipHot: 'NFP Beats + Unemployment Falls + Wages Rise → Tight Labor → Hawkish Fed → Yields ↑ → USD ↑ → Gold/Nasdaq ↓',
    tradingRelationshipCool: 'NFP Misses + Unemployment Rises + Wages Cool → Easing Labor → Dovish Fed → Yields ↓ → USD ↓ → Gold ↑',
    proNotes: [
      'Never trade the headline NFP number alone! Example: NFP beats massively, BUT Unemployment rises, prior month is revised down -60k, and Wage Growth falls = Dovish/Mixed reversal.',
      'Watch Modern Labor Divergences: (1) NFP Strong + Quits Falling = Workers stuck; (2) NFP Weak + Wages Strong = Labor still tight; (3) NFP Strong + Hours Worked Declining = Employers hoarding, not expanding.',
      'Key Distinction: Gradual cooling = Soft Landing = Risk Assets ↑. Collapse = Recession = Risk Assets ↓ initially.'
    ],
    keyQuestion: 'Is the labor market strong enough to keep the Fed restrictive, or weak enough to justify rate cuts (and is it cooling gradually or collapsing)?',
    checklistQuestions: [
      {
        section: 'Payrolls, Revisions & Unemployment',
        items: [
          'Did Headline NFP beat or miss expectations, and how large was the 2-month net revision?',
          'Did the Unemployment Rate rise or fall, and did Participation change?',
          'Did Average Hourly Earnings (m/m & y/y) beat or miss expectations?'
        ]
      },
      {
        section: 'Employment Quality & Market Confirmation',
        items: [
          'Are jobs being created in private full-time sectors, or driven by government/part-time jobs?',
          'Is the labor market cooling gradually (Goldilocks) or collapsing (Recession)?',
          'Did 2Y yields, 10Y yields, and DXY confirm the initial post-NFP spike after the first 5-minute liquidity sweep?'
        ]
      }
    ]
  }
];

export interface ConflictingSignalScenario {
  id: string;
  title: string;
  cpiState: 'HOT' | 'COOL';
  nfpState: 'STRONG' | 'WEAK';
  regimeDiagnosis: string;
  regimeId: MacroRegimeId;
  fedDilemma: string;
  marketReactions: {
    yields: { direction: string; note: string };
    usd: { direction: string; note: string };
    gold: { direction: string; note: string };
    nasdaq: { direction: string; note: string };
    us30: { direction: string; note: string };
  };
  bestTradeSetup: string;
}

export const CONFLICTING_SIGNAL_SCENARIOS: ConflictingSignalScenario[] = [
  {
    id: 'HOT_CPI_WEAK_NFP',
    title: 'Scenario 1: Hot CPI + Weak NFP',
    cpiState: 'HOT',
    nfpState: 'WEAK',
    regimeDiagnosis: 'Stagflation Risk (The Trap)',
    regimeId: 'STAGFLATION',
    fedDilemma: 'Inflation is high, but the economy and labor market are weakening. The Fed is trapped between fighting inflation and preventing a recession.',
    marketReactions: {
      yields: { direction: 'Mixed / Volatile', note: '2Y sticky (inflation↑) vs 10Y capped (growth↓)' },
      usd: { direction: 'Mixed / Choppy', note: 'Hawkish Fed floor vs weakening U.S. growth outlook' },
      gold: { direction: '↑↑ Strong Bullish', note: 'Premier stagflation hedge + safe-haven inflows' },
      nasdaq: { direction: '↓↓ Strong Bearish', note: 'Worst environment: sticky discount rates + falling earnings growth' },
      us30: { direction: '↓ Bearish', note: 'Cyclical margin compression and demand slowdown' }
    },
    bestTradeSetup: 'Long Gold (XAUUSD) on dips & Short Nasdaq (US100) rallies; avoid chasing DXY in the middle.'
  },
  {
    id: 'COOL_CPI_STRONG_NFP',
    title: 'Scenario 2: Cool CPI + Strong NFP',
    cpiState: 'COOL',
    nfpState: 'STRONG',
    regimeDiagnosis: 'Goldilocks / Soft Landing',
    regimeId: 'GOLDILOCKS',
    fedDilemma: 'Ideal outcome: Disinflation allows the Fed to cut rates gradually toward neutral while strong employment supports corporate earnings.',
    marketReactions: {
      yields: { direction: '↓ Lower / Stable', note: 'Gradual rate cuts priced despite resilient labor' },
      usd: { direction: '↓ Bearish', note: 'Dovish Fed trajectory + global risk-on flows' },
      gold: { direction: '↑ Bullish', note: 'Supported by lower real yields and softer USD' },
      nasdaq: { direction: '↑↑ Strong Bullish', note: 'Best-case scenario: lower yields + strong consumer demand' },
      us30: { direction: '↑↑ Bullish', note: 'Broad economic expansion benefits industrials and financials' }
    },
    bestTradeSetup: 'High-conviction Long Nasdaq (US100) & US30; Short DXY on pullbacks.'
  },
  {
    id: 'HOT_CPI_STRONG_NFP',
    title: 'Scenario 3: Hot CPI + Strong NFP',
    cpiState: 'HOT',
    nfpState: 'STRONG',
    regimeDiagnosis: 'Overheating / No Landing (Reflation)',
    regimeId: 'REFLATION',
    fedDilemma: 'Both inflation and employment are running hot. The Fed must price out rate cuts and stay restrictive for an extended period (or hike).',
    marketReactions: {
      yields: { direction: '↑↑ Strong Surge', note: 'Aggressive repricing of higher-for-longer Fed rates' },
      usd: { direction: '↑↑ Strong Bullish', note: 'U.S. yield advantage + hawkish Fed repricing' },
      gold: { direction: '↓↓ Bearish', note: 'Crushed by surging 10Y Real Yields (opportunity cost)' },
      nasdaq: { direction: '↓↓ Bearish', note: 'Valuation compression from surging discount rates' },
      us30: { direction: '↓ Mixed / Bearish', note: 'Strong growth offset by tight financial conditions' }
    },
    bestTradeSetup: 'Long USD (DXY) across majors; Short Gold (XAUUSD) & Nasdaq when 2Y/Real Yields break higher.'
  },
  {
    id: 'COOL_CPI_WEAK_NFP',
    title: 'Scenario 4: Cool CPI + Weak NFP',
    cpiState: 'COOL',
    nfpState: 'WEAK',
    regimeDiagnosis: 'Recession / Hard Landing (Deflation)',
    regimeId: 'DEFLATION_RECESSION',
    fedDilemma: 'Demand is contracting rapidly. Inflation is falling because the economy is breaking; Fed must pivot to aggressive 50bp+ rate cuts.',
    marketReactions: {
      yields: { direction: '↓↓ Sharp Drop', note: 'Bond rally as traders front-run aggressive Fed rate cuts' },
      usd: { direction: '↓ Bearish', note: 'Rapidly falling U.S. rate expectations' },
      gold: { direction: '↑↑ Bullish', note: 'Safe-haven demand + plunging real yields' },
      nasdaq: { direction: '↓ Then ↑', note: 'Falls initially on recession fear, then rallies once Fed liquidity hits' },
      us30: { direction: '↓↓ Bearish', note: 'Cyclical earnings contraction hits Dow components' }
    },
    bestTradeSetup: 'Long Gold (XAUUSD) & Long Treasury Bonds (Yields↓↓); wait for initial equity flush before buying Nasdaq.'
  }
];

export const INITIAL_MACRO_EVENTS: MacroNewsEvent[] = [
  {
    id: 'evt_ism_mfg_upcoming',
    code: 'ISM_MFG',
    title: 'U.S. ISM Manufacturing PMI & Prices Paid Report (Oct Scheduled)',
    shortName: 'ISM Manufacturing (Oct Upcoming)',
    date: '2026-11-02',
    releaseTime: '10:00 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Manufacturing',
    status: 'UPCOMING',
    actual: null,
    forecast: 54.5,
    whisperNumber: 54.8,
    previous: 54.5,
    unit: 'Index',
    period: 'Oct',
    sourceAgency: 'Institute for Supply Management',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'May', actual: 52.4, forecast: 52.0 },
      { label: 'Jun', actual: 53.1, forecast: 52.8 },
      { label: 'Jul', actual: 53.8, forecast: 53.5 },
      { label: 'Aug', actual: 54.6, forecast: 54.2 },
      { label: 'Sep', actual: 54.5, forecast: 55.0 },
      { label: 'Oct (Est)', actual: 54.5, forecast: 54.5 }
    ],
    marketPositioning: {
      skewDescription: 'Key focus on whether Prices Paid index stays elevated above 75.0 while New Orders sustain expansion above 55.0.',
      crowdedSide: 'BALANCED',
      convictionPercent: 62,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'ism_mfg_prices_up',
        name: 'ISM Mfg Prices Paid',
        actual: 77.9,
        forecast: 75.0,
        previous: 77.9,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Upstream goods input costs remain sticky in the high 70s.'
      },
      {
        id: 'ism_mfg_new_orders_up',
        name: 'ISM Mfg New Orders',
        actual: 55.3,
        forecast: 55.0,
        previous: 55.3,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Factory demand benchmark for Q4 industrial output.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.79 },
      us10y: { before: 5.28, after: 5.27 },
      realYield10y: { before: 2.92, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_adp_upcoming',
    code: 'ADP',
    title: 'U.S. ADP Non-Farm Private Employment Change (Oct Scheduled)',
    shortName: 'ADP Private Payrolls (Oct Upcoming)',
    date: '2026-11-04',
    releaseTime: '08:15 EDT',
    country: 'USD',
    importance: 'High',
    category: 'Employment',
    status: 'UPCOMING',
    actual: null,
    forecast: 140,
    whisperNumber: 135,
    previous: 143,
    unit: 'K',
    period: 'Oct',
    sourceAgency: 'Automatic Data Processing (ADP)',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Jun', actual: 150, forecast: 160 },
      { label: 'Jul', actual: 122, forecast: 150 },
      { label: 'Aug', actual: 103, forecast: 145 },
      { label: 'Sep', actual: 143, forecast: 124 },
      { label: 'Oct (Est)', actual: 140, forecast: 140 }
    ],
    marketPositioning: {
      skewDescription: 'Private hiring expected around +140K prior to Friday NFP.',
      crowdedSide: 'BALANCED',
      convictionPercent: 55,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'adp_services_up',
        name: 'ADP Service-Providing Employment',
        actual: 110,
        forecast: 110,
        previous: 101,
        unit: 'K',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote: 'Services continue to drive majority of private net job creation.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.79 },
      us10y: { before: 5.28, after: 5.27 },
      realYield10y: { before: 2.92, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_ism_svc_upcoming',
    code: 'ISM_SVC',
    title: 'U.S. ISM Services PMI & Non-Manufacturing Report (Oct Scheduled)',
    shortName: 'ISM Services PMI (Oct Upcoming)',
    date: '2026-11-04',
    releaseTime: '10:00 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Consumer Activity',
    status: 'UPCOMING',
    actual: null,
    forecast: 54.8,
    whisperNumber: 54.6,
    previous: 54.9,
    unit: 'Index',
    period: 'Oct',
    sourceAgency: 'Institute for Supply Management',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Jun', actual: 53.9, forecast: 53.6 },
      { label: 'Jul', actual: 54.1, forecast: 54.0 },
      { label: 'Aug', actual: 55.4, forecast: 54.3 },
      { label: 'Sep', actual: 54.9, forecast: 55.0 },
      { label: 'Oct (Est)', actual: 54.8, forecast: 54.8 }
    ],
    marketPositioning: {
      skewDescription: 'Services sector accounts for >70% of US GDP; watch Prices Paid (74.0 prior) and Employment (50.1 prior).',
      crowdedSide: 'BALANCED',
      convictionPercent: 65,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'ism_svc_prices_up',
        name: 'ISM Services Prices Paid',
        actual: 74.0,
        forecast: 73.0,
        previous: 74.0,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Key gauge for underlying services inflation pressure.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.79 },
      us10y: { before: 5.28, after: 5.27 },
      realYield10y: { before: 2.92, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_nfp_upcoming',
    code: 'NFP',
    title: 'U.S. Non-Farm Payrolls (NFP) & Employment Situation Report (Oct Scheduled)',
    shortName: 'Non-Farm Payrolls (Oct Upcoming)',
    date: '2026-11-06',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Employment',
    status: 'UPCOMING',
    actual: null,
    forecast: 110,
    whisperNumber: 105,
    previous: 29,
    unit: 'K',
    period: 'Oct',
    sourceAgency: 'Bureau of Labor Statistics',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'May', actual: 63, forecast: 120 },
      { label: 'Jun', actual: 31, forecast: 85 },
      { label: 'Jul', actual: -10, forecast: 70 },
      { label: 'Aug', actual: 133, forecast: 56 },
      { label: 'Sep', actual: 29, forecast: 90 },
      { label: 'Oct (Est)', actual: 110, forecast: 110 }
    ],
    marketPositioning: {
      skewDescription: 'Oct NFP consensus expects a rebound to +110K from Sep sharp miss (+29K), with Unemployment projected at 4.1% and Wage Growth at 0.3% MoM.',
      crowdedSide: 'BALANCED',
      convictionPercent: 72,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'nfp_unemp_up',
        name: 'Unemployment Rate (U-3)',
        actual: 4.1,
        forecast: 4.1,
        previous: 4.2,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: false,
        interpretationNote: 'Consensus forecasts 4.1% (down from 4.2% prior).'
      },
      {
        id: 'nfp_wages_up',
        name: 'Average Hourly Earnings (m/m)',
        actual: 0.3,
        forecast: 0.3,
        previous: 0.1,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Wage inflation expected at 0.3% MoM (3.2% YoY).'
      },
      {
        id: 'nfp_private_up',
        name: 'Private Nonfarm Payrolls',
        actual: 100,
        forecast: 100,
        previous: 46,
        unit: 'K',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote: 'Private job creation projected to recover to +100K.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.79 },
      us10y: { before: 5.28, after: 5.27 },
      realYield10y: { before: 2.92, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_nfp',
    code: 'NFP',
    title: 'U.S. Non-Farm Payrolls (NFP) & Employment Situation Report (Sep)',
    shortName: 'Non-Farm Payrolls (Sep)',
    date: '2026-10-02',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Employment',
    status: 'RELEASED',
    actual: 29,
    forecast: 90,
    whisperNumber: 80,
    previous: 133,
    unit: 'K',
    period: 'Sep',
    sourceAgency: 'Bureau of Labor Statistics',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Apr', actual: 148, forecast: 160 },
      { label: 'May', actual: 63, forecast: 120 },
      { label: 'Jun', actual: 31, forecast: 85 },
      { label: 'Jul', actual: -10, forecast: 70 },
      { label: 'Aug', actual: 133, forecast: 56 },
      { label: 'Sep', actual: 29, forecast: 90 }
    ],
    marketPositioning: {
      skewDescription:
        'Headline NFP sharply missed consensus (+29K vs +90K expected, down from 133K prior), while Unemployment ticked up to 4.2% and Average Hourly Earnings cooled to 0.1% MoM.',
      crowdedSide: 'BALANCED',
      convictionPercent: 68,
      fedCutProbBefore: 58,
      fedCutProbAfter: 74
    },
    components: [
      {
        id: 'nfp_unemployment',
        name: 'Unemployment Rate (U-3)',
        actual: 4.2,
        forecast: 4.1,
        previous: 4.1,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: false,
        interpretationNote:
          'Unemployment ticked up from 4.1% to 4.2% (vs 4.1% forecast), confirming labor market slack alongside the +29K payroll miss.'
      },
      {
        id: 'nfp_wages_mom',
        name: 'Average Hourly Earnings (m/m)',
        actual: 0.1,
        forecast: 0.3,
        previous: 0.3,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Monthly wage growth cooled sharply to 0.1% vs 0.3% consensus (3.0% YoY vs 3.2% forecast), easing wage-push service inflation pressure.'
      },
      {
        id: 'nfp_private',
        name: 'Private Nonfarm Payrolls',
        actual: 46,
        forecast: 85,
        previous: 89,
        unit: 'K',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Private sector job creation slowed to +46K vs +85K forecast; Government payrolls contracted by -17K.'
      },
      {
        id: 'nfp_hours',
        name: 'Average Weekly Hours Worked',
        actual: 34.4,
        forecast: 34.3,
        previous: 34.4,
        unit: 'hrs',
        weight: 'MEDIUM',
        higherIsHawkish: true,
        interpretationNote:
          'Weekly hours held steady at 34.4 hrs while Labor Force Participation ticked up to 61.8% (vs 61.6% prior).'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.79 },
      us10y: { before: 5.28, after: 5.27 },
      realYield10y: { before: 2.92, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_ism_svc',
    code: 'ISM_SVC',
    title: 'U.S. ISM Services PMI & Non-Manufacturing Business Report (Sep)',
    shortName: 'ISM Services PMI (Sep)',
    date: '2026-10-05',
    releaseTime: '10:00 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Consumer Activity',
    status: 'RELEASED',
    actual: 54.9,
    forecast: 55.0,
    whisperNumber: 55.1,
    previous: 55.4,
    unit: 'Index',
    period: 'Sep',
    sourceAgency: 'Institute for Supply Management',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Apr', actual: 52.8, forecast: 52.5 },
      { label: 'May', actual: 53.5, forecast: 53.0 },
      { label: 'Jun', actual: 53.9, forecast: 53.6 },
      { label: 'Jul', actual: 54.1, forecast: 54.0 },
      { label: 'Aug', actual: 55.4, forecast: 54.3 },
      { label: 'Sep', actual: 54.9, forecast: 55.0 }
    ],
    marketPositioning: {
      skewDescription:
        'Services PMI remained solidly in expansion at 54.9 (vs 55.0 consensus), while ISM Services Prices rose to 74.0 (from 72.6) and Employment crossed back above 50.0 to 50.1.',
      crowdedSide: 'BALANCED',
      convictionPercent: 62,
      fedCutProbBefore: 60,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'ism_svc_prices',
        name: 'ISM Services Prices Paid Index',
        actual: 74.0,
        forecast: 72.6,
        previous: 72.6,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Services input prices climbed to 74.0 from 72.6 — signaling persistent services inflation well above the 50.0 expansion threshold.'
      },
      {
        id: 'ism_svc_new_orders',
        name: 'ISM Services New Orders Index',
        actual: 59.8,
        forecast: 59.5,
        previous: 60.9,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Forward demand in the U.S. service sector remains exceptionally strong near 60.0.'
      },
      {
        id: 'ism_svc_employment',
        name: 'ISM Services Employment Index',
        actual: 50.1,
        forecast: 48.5,
        previous: 47.8,
        unit: 'Idx',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Service-sector hiring rebounded from contraction (47.8) back into expansion (50.1).'
      },
      {
        id: 'ism_svc_activity',
        name: 'ISM Services Business Activity',
        actual: 56.5,
        forecast: 58.0,
        previous: 61.7,
        unit: 'Idx',
        weight: 'MEDIUM',
        higherIsHawkish: true,
        interpretationNote:
          'Business activity moderated from 61.7 to 56.5 but remains firmly expansionary.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.83, after: 4.84 },
      us10y: { before: 5.28, after: 5.31 },
      realYield10y: { before: 2.92, after: 2.95 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_ism_mfg',
    code: 'ISM_MFG',
    title: 'U.S. ISM Manufacturing PMI & Prices Paid Report (Sep)',
    shortName: 'ISM Manufacturing PMI (Sep)',
    date: '2026-10-01',
    releaseTime: '10:00 EDT',
    country: 'USD',
    importance: 'High',
    category: 'Manufacturing',
    status: 'RELEASED',
    actual: 54.5,
    forecast: 55.0,
    whisperNumber: 54.8,
    previous: 54.6,
    unit: 'Index',
    period: 'Sep',
    sourceAgency: 'Institute for Supply Management',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Apr', actual: 51.8, forecast: 51.5 },
      { label: 'May', actual: 52.4, forecast: 52.0 },
      { label: 'Jun', actual: 53.1, forecast: 52.8 },
      { label: 'Jul', actual: 53.8, forecast: 53.5 },
      { label: 'Aug', actual: 54.6, forecast: 54.2 },
      { label: 'Sep', actual: 54.5, forecast: 55.0 }
    ],
    marketPositioning: {
      skewDescription:
        'Headline ISM Manufacturing PMI printed 54.5 (vs 55.0 forecast), but ISM Manufacturing Prices Paid surged to 77.9 (vs 72.3 forecast) and New Orders rose to 55.3.',
      crowdedSide: 'BALANCED',
      convictionPercent: 60,
      fedCutProbBefore: 60,
      fedCutProbAfter: 55
    },
    components: [
      {
        id: 'ism_prices_paid',
        name: 'ISM Manufacturing Prices Paid',
        actual: 77.9,
        forecast: 72.3,
        previous: 71.1,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Prices Paid surged +5.6 pts above consensus to 77.9 (up from 71.1 prior) — intense upstream industrial inflation pressure!'
      },
      {
        id: 'ism_new_orders',
        name: 'ISM Manufacturing New Orders',
        actual: 55.3,
        forecast: 54.0,
        previous: 53.7,
        unit: 'Idx',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'New Orders accelerated from 53.7 to 55.3, confirming expanding forward factory demand.'
      },
      {
        id: 'ism_employment',
        name: 'ISM Manufacturing Employment',
        actual: 52.7,
        forecast: 51.5,
        previous: 51.2,
        unit: 'Idx',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Manufacturing employment expanded further to 52.7 from 51.2 prior.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.88, after: 4.78 },
      us10y: { before: 5.29, after: 5.24 },
      realYield10y: { before: 2.93, after: 2.88 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_pce',
    code: 'PCE',
    title: 'U.S. Core PCE Price Index — Fed Preferred Inflation Gauge (Aug)',
    shortName: 'Core PCE Price Index (Aug)',
    date: '2026-09-30',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Inflation',
    status: 'RELEASED',
    actual: 0.2,
    forecast: 0.3,
    whisperNumber: 0.2,
    previous: 0.1,
    unit: '% MoM',
    period: 'Aug',
    sourceAgency: 'Bureau of Economic Analysis',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Mar', actual: 0.3, forecast: 0.3 },
      { label: 'Apr', actual: 0.3, forecast: 0.3 },
      { label: 'May', actual: 0.3, forecast: 0.3 },
      { label: 'Jun', actual: 0.1, forecast: 0.2 },
      { label: 'Jul', actual: 0.1, forecast: 0.2 },
      { label: 'Aug', actual: 0.2, forecast: 0.3 }
    ],
    marketPositioning: {
      skewDescription:
        'Core PCE MoM printed cooler than expected at 0.2% vs 0.3% consensus (Core PCE YoY 3.0% vs 3.3% forecast; Headline PCE YoY 3.4% vs 3.7% forecast), while Personal Spending beat at +0.9% MoM.',
      crowdedSide: 'HAWKISH_USD_LONG',
      convictionPercent: 72,
      fedCutProbBefore: 52,
      fedCutProbAfter: 62
    },
    components: [
      {
        id: 'core_pce_yoy',
        name: 'Core PCE Price Index (y/y)',
        actual: 3.0,
        forecast: 3.3,
        previous: 3.0,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Annual Core PCE held at 3.0%, beating consensus fears of a jump to 3.3%.'
      },
      {
        id: 'headline_pce_yoy',
        name: 'Headline PCE Price Index (y/y)',
        actual: 3.4,
        forecast: 3.7,
        previous: 3.4,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Headline PCE YoY held steady at 3.4% vs 3.7% expected (0.3% MoM vs 0.4% forecast).'
      },
      {
        id: 'personal_spending_mom',
        name: 'Personal Spending (m/m)',
        actual: 0.9,
        forecast: 0.8,
        previous: 0.1,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Consumer spending surged +0.9% MoM (vs 0.8% forecast, up from 0.1% prior), confirming resilient household demand.'
      },
      {
        id: 'personal_income_mom',
        name: 'Personal Income (m/m)',
        actual: 0.2,
        forecast: 0.4,
        previous: 0.3,
        unit: '%',
        weight: 'MEDIUM',
        higherIsHawkish: true,
        interpretationNote:
          'Personal Income grew 0.2% MoM vs 0.4% consensus.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.89, after: 4.88 },
      us10y: { before: 5.26, after: 5.29 },
      realYield10y: { before: 2.91, after: 2.93 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_gdp',
    code: 'GDP',
    title: 'U.S. Real GDP Growth Rate (Q2 Final) & Atlanta Fed GDPNow (Q3)',
    shortName: 'US GDP Growth QoQ (Q2)',
    date: '2026-09-30',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Economic Growth',
    status: 'RELEASED',
    actual: 2.2,
    forecast: 1.5,
    whisperNumber: 1.8,
    previous: 2.5,
    unit: '% QoQ',
    period: 'Q2 Final',
    sourceAgency: 'Bureau of Economic Analysis',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Q1 25', actual: 1.6, forecast: 2.0 },
      { label: 'Q2 25', actual: 3.0, forecast: 2.8 },
      { label: 'Q3 25', actual: 2.8, forecast: 2.6 },
      { label: 'Q4 25', actual: 2.4, forecast: 2.3 },
      { label: 'Q1 26', actual: 2.5, forecast: 2.2 },
      { label: 'Q2 26', actual: 2.2, forecast: 1.5 }
    ],
    marketPositioning: {
      skewDescription:
        'Q2 Final GDP was revised sharply higher to +2.2% QoQ (vs +1.5% consensus), while Q2 Core PCE Prices cooled to 3.3% (vs 3.6% forecast) and Q3 Atlanta Fed GDPNow tracks at +3.7%.',
      crowdedSide: 'RISK_ON_EQUITIES',
      convictionPercent: 66,
      fedCutProbBefore: 56,
      fedCutProbAfter: 54
    },
    components: [
      {
        id: 'gdp_sales_qoq',
        name: 'Real Final Sales of Domestic Product (QoQ)',
        actual: 2.8,
        forecast: 2.2,
        previous: 2.3,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Final sales rose +2.8% vs +2.2% forecast, proving GDP strength was driven by real end-demand rather than inventory buildup.'
      },
      {
        id: 'gdp_price_index',
        name: 'GDP Price Index Deflator (QoQ Final)',
        actual: 6.1,
        forecast: 6.4,
        previous: 3.6,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'GDP Price Index came in at 6.1%, 30 bps cooler than the 6.4% consensus estimate.'
      },
      {
        id: 'gdp_core_pce_qoq',
        name: 'Core PCE Prices (QoQ Final)',
        actual: 3.3,
        forecast: 3.6,
        previous: 3.9,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Quarterly Core PCE cooled from 3.9% to 3.3% (beating 3.6% consensus).'
      },
      {
        id: 'atlanta_fed_gdpnow',
        name: 'Atlanta Fed GDPNow (Q3 Live Estimate)',
        actual: 3.7,
        forecast: 3.7,
        previous: 3.7,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Latest Oct 6 Atlanta Fed GDPNow model tracks Q3 real GDP growth at a robust 3.7% annualized pace.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.89, after: 4.88 },
      us10y: { before: 5.26, after: 5.29 },
      realYield10y: { before: 2.91, after: 2.93 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_adp',
    code: 'ADP',
    title: 'U.S. ADP Non-Farm Private Employment Change (Sep)',
    shortName: 'ADP Employment Change (Sep)',
    date: '2026-09-30',
    releaseTime: '08:15 EDT',
    country: 'USD',
    importance: 'High',
    category: 'Employment',
    status: 'RELEASED',
    actual: 90,
    forecast: 70,
    whisperNumber: 75,
    previous: 36,
    unit: 'K',
    period: 'Sep',
    sourceAgency: 'Automatic Data Processing (ADP)',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'STABLE',
    historicalPrints: [
      { label: 'Apr', actual: 135, forecast: 140 },
      { label: 'May', actual: 110, forecast: 125 },
      { label: 'Jun', actual: 88, forecast: 105 },
      { label: 'Jul', actual: 64, forecast: 90 },
      { label: 'Aug', actual: 36, forecast: 75 },
      { label: 'Sep', actual: 90, forecast: 70 }
    ],
    marketPositioning: {
      skewDescription:
        'ADP private payrolls rebounded to +90K in September (beating +70K consensus and +36K prior), while weekly ADP employment change printed +23.75K on Oct 6.',
      crowdedSide: 'BALANCED',
      convictionPercent: 55,
      fedCutProbBefore: 56,
      fedCutProbAfter: 54
    },
    components: [
      {
        id: 'adp_weekly_latest',
        name: 'ADP Weekly Employment Change (Oct 6)',
        actual: 23.75,
        forecast: 20.0,
        previous: 20.0,
        unit: 'K',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'High-frequency weekly ADP print rose from 20.0K to 23.75K on Oct 6.'
      },
      {
        id: 'jolts_openings',
        name: 'JOLTs Job Openings (Aug)',
        actual: 7.079,
        forecast: 7.23,
        previous: 7.335,
        unit: 'M',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'JOLTs Job Openings eased to 7.079M vs 7.23M expected (Job Quits at 3.066M), indicating gradual normalization in labor demand.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.89, after: 4.88 },
      us10y: { before: 5.26, after: 5.29 },
      realYield10y: { before: 2.91, after: 2.93 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_claims',
    code: 'CLAIMS',
    title: 'U.S. Initial Jobless Claims & Continuing Unemployment Report',
    shortName: 'Initial Jobless Claims',
    date: '2026-11-05',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'High',
    category: 'Employment',
    status: 'UPCOMING',
    actual: null,
    forecast: 220,
    whisperNumber: 218,
    previous: 216,
    unit: 'K',
    period: 'Weekly',
    sourceAgency: 'U.S. Department of Labor',
    isLiveSynced: true,
    higherIsHawkish: false,
    threeMonthTrend: 'STABLE',
    historicalPrints: [
      { label: 'Aug 29', actual: 207, forecast: 205 },
      { label: 'Sep 05', actual: 206, forecast: 205 },
      { label: 'Sep 12', actual: 196, forecast: 208 },
      { label: 'Sep 19', actual: 197, forecast: 201 },
      { label: 'Sep 26', actual: 197, forecast: 200 },
      { label: 'Oct 03 (Est)', actual: 200, forecast: 200 }
    ],
    marketPositioning: {
      skewDescription:
        'Initial Jobless Claims have held below the critical 200K threshold for 3 consecutive weeks (196K, 197K, 197K), showing low corporate layoff activity despite slower NFP hiring.',
      crowdedSide: 'BALANCED',
      convictionPercent: 58,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'claims_prior_week',
        name: 'Prior Week Initial Claims (Sep/26 Release)',
        actual: 197,
        forecast: 200,
        previous: 198,
        unit: 'K',
        weight: 'CRITICAL',
        higherIsHawkish: false,
        interpretationNote:
          'Last week printed 197K vs 200K consensus (lower claims = tighter labor market / hawkish).'
      },
      {
        id: 'continuing_claims',
        name: 'Continuing Jobless Claims (Sep/19)',
        actual: 1701,
        forecast: 1730,
        previous: 1712,
        unit: 'K',
        weight: 'HIGH',
        higherIsHawkish: false,
        interpretationNote:
          'Continuing claims dropped to 1,701K vs 1,730K expected.'
      },
      {
        id: 'claims_4wk_avg',
        name: 'Jobless Claims 4-Week Moving Average',
        actual: 200.0,
        forecast: 201.0,
        previous: 202.5,
        unit: 'K',
        weight: 'MEDIUM',
        higherIsHawkish: false,
        interpretationNote:
          '4-week average eased to 200.0K from 202.5K prior.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_michigan',
    code: 'MICHIGAN',
    title: 'University of Michigan Consumer Sentiment & Inflation Expectations (Nov Prel)',
    shortName: 'Michigan Sentiment Prel (Nov)',
    date: '2026-11-06',
    releaseTime: '10:00 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Consumer Activity',
    status: 'UPCOMING',
    actual: null,
    forecast: 69.0,
    whisperNumber: 68.8,
    previous: 68.9,
    unit: 'Index',
    period: 'Nov Prel',
    sourceAgency: 'University of Michigan',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'May', actual: 56.4, forecast: 57.0 },
      { label: 'Jun', actual: 54.2, forecast: 55.0 },
      { label: 'Jul', actual: 52.8, forecast: 53.5 },
      { label: 'Aug', actual: 51.7, forecast: 52.0 },
      { label: 'Sep Final', actual: 48.1, forecast: 47.6 },
      { label: 'Oct (Est)', actual: 47.6, forecast: 47.6 }
    ],
    marketPositioning: {
      skewDescription:
        'Traders are focused on UMich 1-Year Inflation Expectations (4.6% prior) and 5-Year Inflation Expectations (3.4% prior) alongside NY Fed Consumer Inflation Expectations (3.9% actual on Oct 7 vs 3.6% prior).',
      crowdedSide: 'HAWKISH_USD_LONG',
      convictionPercent: 64,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'umich_1y_inf',
        name: 'Michigan 1-Yr Inflation Expectations (Prior)',
        actual: 4.6,
        forecast: 4.6,
        previous: 4.0,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          '1-year consumer inflation expectations jumped from 4.0% to 4.6% in the prior reading.'
      },
      {
        id: 'umich_5y_inf',
        name: 'Michigan 5-Yr Inflation Expectations (Prior)',
        actual: 3.4,
        forecast: 3.4,
        previous: 3.3,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Long-term 5-year inflation expectations sit at 3.4% — closely watched by the FOMC for de-anchoring risk.'
      },
      {
        id: 'nyfed_inf_exp',
        name: 'NY Fed Consumer Inflation Expectations (Sep Released Oct 7)',
        actual: 3.9,
        forecast: 3.6,
        previous: 3.6,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Released Oct 7: Consumer Inflation Expectations rose to 3.9% from 3.6% prior.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_cpi_upcoming',
    code: 'CPI',
    title: 'U.S. Consumer Price Index (CPI) — Inflation Rate YoY (Oct Scheduled)',
    shortName: 'US CPI Inflation (Oct Upcoming)',
    date: '2026-11-10',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Inflation',
    status: 'UPCOMING',
    actual: null,
    forecast: 3.1,
    whisperNumber: 3.2,
    previous: 3.3,
    unit: '% YoY',
    period: 'Oct',
    sourceAgency: 'Bureau of Labor Statistics',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Apr', actual: 2.9, forecast: 2.9 },
      { label: 'May', actual: 3.1, forecast: 3.0 },
      { label: 'Jun', actual: 3.2, forecast: 3.2 },
      { label: 'Jul', actual: 3.4, forecast: 3.3 },
      { label: 'Aug', actual: 3.4, forecast: 3.4 },
      { label: 'Sep (Est)', actual: 3.4, forecast: 3.4 }
    ],
    marketPositioning: {
      skewDescription:
        'Following August Core CPI MoM beating at 0.3% (vs 0.2% forecast) and Headline CPI MoM at 0.4%, bond markets have priced higher-for-longer rates going into the Oct 14 release.',
      crowdedSide: 'HAWKISH_USD_LONG',
      convictionPercent: 74,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'core_cpi_mom_up',
        name: 'Core Inflation Rate MoM (Prior Sep 11 Print)',
        actual: 0.3,
        forecast: 0.2,
        previous: 0.2,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Prior Core CPI MoM beat consensus at 0.3% vs 0.2% forecast — key threshold for Oct 14 release.'
      },
      {
        id: 'core_cpi_yoy_up',
        name: 'Core Inflation Rate YoY (Prior Sep 11 Print)',
        actual: 2.4,
        forecast: 2.4,
        previous: 2.5,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Annual Core CPI sits at 2.4% YoY heading into the October 14 release.'
      },
      {
        id: 'headline_cpi_mom_up',
        name: 'Headline Inflation Rate MoM (Prior Sep 11 Print)',
        actual: 0.4,
        forecast: 0.4,
        previous: 0.1,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Headline monthly CPI accelerated to 0.4% MoM in the prior print (up from 0.1%).'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_cpi_released',
    code: 'CPI',
    title: 'U.S. Consumer Price Index (CPI) — Official Released Print (Aug)',
    shortName: 'US CPI Inflation (Aug Released)',
    date: '2026-09-11',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Inflation',
    status: 'RELEASED',
    actual: 3.4,
    forecast: 3.4,
    whisperNumber: 3.3,
    previous: 3.4,
    unit: '% YoY',
    period: 'Aug',
    sourceAgency: 'Bureau of Labor Statistics',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Mar', actual: 2.8, forecast: 2.8 },
      { label: 'Apr', actual: 2.9, forecast: 2.9 },
      { label: 'May', actual: 3.1, forecast: 3.0 },
      { label: 'Jun', actual: 3.2, forecast: 3.2 },
      { label: 'Jul', actual: 3.4, forecast: 3.3 },
      { label: 'Aug', actual: 3.4, forecast: 3.4 }
    ],
    marketPositioning: {
      skewDescription:
        'Headline CPI YoY matched 3.4%, BUT Core Inflation Rate MoM beat at 0.3% (vs 0.2% forecast) and Headline MoM rose 0.4% (vs 0.1% prior), driving yields higher.',
      crowdedSide: 'DOVISH_CUTS_PRICED',
      convictionPercent: 76,
      fedCutProbBefore: 68,
      fedCutProbAfter: 54
    },
    components: [
      {
        id: 'core_cpi_mom',
        name: 'Core Inflation Rate (m/m)',
        actual: 0.3,
        forecast: 0.2,
        previous: 0.2,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Core CPI MoM re-accelerated to 0.3% vs 0.2% consensus (3.6% annualized pace), above the Fed 2% target path.'
      },
      {
        id: 'core_cpi_yoy',
        name: 'Core Inflation Rate (y/y)',
        actual: 2.4,
        forecast: 2.4,
        previous: 2.5,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Core YoY printed 2.4% vs 2.4% expected (2.5% prior).'
      },
      {
        id: 'headline_cpi_mom',
        name: 'Headline Inflation Rate (m/m)',
        actual: 0.4,
        forecast: 0.4,
        previous: 0.1,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Monthly headline CPI jumped from 0.1% to 0.4% MoM.'
      },
      {
        id: 'cpi_index_nsa',
        name: 'Consumer Price Index NSA',
        actual: 334.98,
        forecast: 334.85,
        previous: 333.92,
        unit: 'Idx',
        weight: 'MEDIUM',
        higherIsHawkish: true,
        interpretationNote:
          'Headline CPI index beat consensus (334.98 vs 334.85 forecast; SA index at 334.131).'
      }
    ],
    crossMarket: {
      us2y: { before: 4.76, after: 4.79 },
      us10y: { before: 5.01, after: 5.27 },
      realYield10y: { before: 2.68, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_ppi',
    code: 'PPI',
    title: 'U.S. Producer Price Index (PPI) — Upstream Inflation (Oct Scheduled)',
    shortName: 'US PPI MoM (Oct Upcoming)',
    date: '2026-11-13',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'High',
    category: 'Inflation',
    status: 'UPCOMING',
    actual: null,
    forecast: 0.3,
    whisperNumber: 0.3,
    previous: 0.4,
    unit: '% MoM',
    period: 'Sep',
    sourceAgency: 'Bureau of Labor Statistics',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Apr', actual: 0.2, forecast: 0.2 },
      { label: 'May', actual: 0.1, forecast: 0.2 },
      { label: 'Jun', actual: 0.3, forecast: 0.2 },
      { label: 'Jul', actual: 0.1, forecast: 0.2 },
      { label: 'Aug', actual: 0.4, forecast: 0.4 },
      { label: 'Sep (Est)', actual: 0.3, forecast: 0.3 }
    ],
    marketPositioning: {
      skewDescription:
        'August PPI MoM rose 0.4% (up from 0.1% prior) with PPI YoY climbing to 5.4% (vs 5.3% forecast), while Core PPI MoM printed 0.2% (vs 0.3% forecast). Next release is Oct 15.',
      crowdedSide: 'HAWKISH_USD_LONG',
      convictionPercent: 65,
      fedCutProbBefore: 56,
      fedCutProbAfter: 56
    },
    components: [
      {
        id: 'ppi_mom_aug',
        name: 'Headline PPI MoM (Aug Released)',
        actual: 0.4,
        forecast: 0.4,
        previous: 0.1,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'August headline producer prices jumped 0.4% MoM from 0.1% prior.'
      },
      {
        id: 'core_ppi_mom_aug',
        name: 'Core PPI ex-Food & Energy MoM (Aug Released)',
        actual: 0.2,
        forecast: 0.3,
        previous: 0.3,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Core PPI MoM came in cooler than expected at 0.2% vs 0.3% consensus (Core PPI YoY at 4.6%).'
      },
      {
        id: 'ppi_yoy_aug',
        name: 'Headline PPI YoY (Aug Released)',
        actual: 5.4,
        forecast: 5.3,
        previous: 4.8,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Annual producer inflation accelerated from 4.8% to 5.4% YoY (beating 5.3% consensus).'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_retail',
    code: 'RETAIL',
    title: 'U.S. Advance Retail Sales & Control Group (Oct Scheduled)',
    shortName: 'US Retail Sales MoM (Oct Upcoming)',
    date: '2026-11-17',
    releaseTime: '08:30 EDT',
    country: 'USD',
    importance: 'Critical',
    category: 'Consumer Activity',
    status: 'UPCOMING',
    actual: null,
    forecast: 0.6,
    whisperNumber: 0.7,
    previous: 1.2,
    unit: '% MoM',
    period: 'Sep',
    sourceAgency: 'U.S. Census Bureau',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Apr', actual: 0.4, forecast: 0.3 },
      { label: 'May', actual: 0.2, forecast: 0.3 },
      { label: 'Jun', actual: 0.6, forecast: 0.4 },
      { label: 'Jul', actual: -0.5, forecast: 0.1 },
      { label: 'Aug', actual: 1.2, forecast: 0.8 },
      { label: 'Sep (Est)', actual: 0.6, forecast: 0.6 }
    ],
    marketPositioning: {
      skewDescription:
        'August Retail Sales crushed expectations (+1.2% MoM vs +0.8% forecast, rebounding from -0.5% prior) with the GDP-feeding Control Group surging +1.4% vs +0.4% consensus.',
      crowdedSide: 'RISK_ON_EQUITIES',
      convictionPercent: 70,
      fedCutProbBefore: 56,
      fedCutProbAfter: 54
    },
    components: [
      {
        id: 'retail_control_group',
        name: 'Retail Sales Control Group MoM (Aug Print)',
        actual: 1.4,
        forecast: 0.4,
        previous: -0.4,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Control Group surged +1.4% vs +0.4% forecast — feeds directly into BEA Q3 GDP personal consumption.'
      },
      {
        id: 'retail_ex_autos',
        name: 'Retail Sales Ex-Autos MoM (Aug Print)',
        actual: 1.4,
        forecast: 0.5,
        previous: -0.2,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          'Core retail sales ex-autos beat by +0.9% (+1.4% vs +0.5% forecast).'
      },
      {
        id: 'retail_yoy',
        name: 'Retail Sales YoY (Aug Print)',
        actual: 6.0,
        forecast: 5.2,
        previous: 5.03,
        unit: '%',
        weight: 'MEDIUM',
        higherIsHawkish: true,
        interpretationNote:
          'Annual retail spending accelerated to 6.0% YoY from 5.03% prior.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    }
  },
  {
    id: 'evt_fomc',
    code: 'FOMC',
    title: 'FOMC Interest Rate Decision, SEP Dot Plot & Policy Statement (Dec 9)',
    shortName: 'FOMC Rate Decision',
    date: '2026-12-09',
    releaseTime: '14:00 EST',
    country: 'USD',
    importance: 'Critical',
    category: 'Monetary Policy',
    status: 'UPCOMING',
    actual: null,
    forecast: 3.75,
    whisperNumber: 3.75,
    previous: 4.00,
    unit: '%',
    period: 'Dec Meeting',
    sourceAgency: 'Federal Reserve',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'STABLE',
    historicalPrints: [
      { label: 'Jan', actual: 3.75, forecast: 3.75 },
      { label: 'Mar', actual: 3.75, forecast: 3.75 },
      { label: 'May', actual: 3.75, forecast: 3.75 },
      { label: 'Jul', actual: 3.75, forecast: 3.75 },
      { label: 'Oct 28', actual: 4.00, forecast: 4.00 },
      { label: 'Dec 9 (Est)', actual: 3.75, forecast: 3.75 }
    ],
    marketPositioning: {
      skewDescription:
        'Following the October hold at 4.00%, rates markets price an active live debate between a -25bp December cut and an extended hawkish pause.',
      crowdedSide: 'BALANCED',
      convictionPercent: 68,
      fedCutProbBefore: 54,
      fedCutProbAfter: 54
    },
    components: [
      {
        id: 'fomc_sep_decision',
        name: 'Prior FOMC Rate Decision (Released)',
        actual: 4.00,
        forecast: 4.00,
        previous: 3.75,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          'Federal Reserve maintained target upper bound at 4.00% (3.75% - 4.00% range).'
      },
      {
        id: 'fomc_fred_2y',
        name: '2Y Treasury Yield (FRED DGS2 Benchmark)',
        actual: 4.79,
        forecast: 4.80,
        previous: 4.84,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote:
          '2Y Treasury Yield trades at 4.79%, reflecting tight short-end monetary policy expectations.'
      },
      {
        id: 'fomc_fred_tips',
        name: '10Y TIPS Real Yield (FRED DFII10 Benchmark)',
        actual: 2.91,
        forecast: 2.88,
        previous: 2.95,
        unit: '%',
        weight: 'HIGH',
        higherIsHawkish: true,
        interpretationNote:
          '10Y Real Yield stands at 2.91% (10Y Nominal at 5.27%), anchoring restrictive real financial conditions.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.84, after: 4.79 },
      us10y: { before: 5.31, after: 5.27 },
      realYield10y: { before: 2.95, after: 2.91 },
      dxy: { before: 101.93, after: 102.29 },
      gold: { before: 4162.3, after: 4136.7 },
      nasdaq: { before: 30409, after: 31160 },
      us30: { before: 50906, after: 51180 }
    },
    fomcExtras: {
      statementChanges: [
        'Added: "In considering additional adjustments to the target range, the Committee will take a patient, data-dependent approach."',
        'Retained: "Inflation remains somewhat elevated above the 2 percent longer-run objective."',
        'Focus: Updated Summary of Economic Projections (Dot Plot) 2027 median rate path.'
      ],
      dotPlotMedian2026: 3.75,
      dotPlotPrior2026: 4.00,
      powellTone: 'BALANCED_PATIENT',
      qtStatus: 'Balance Sheet Runoff Monitored (Fed Funds Target Range: 3.75% – 4.00%)'
    }
  },
  {
    id: 'evt_gbp_cpi',
    code: 'CPI',
    title: 'UK Consumer Price Index (CPI YoY) — ONS Release',
    shortName: 'UK CPI (YoY)',
    date: '2026-11-18',
    releaseTime: '02:00 EST',
    country: 'GBP',
    importance: 'Critical',
    category: 'Inflation',
    status: 'UPCOMING',
    actual: null,
    forecast: 2.3,
    whisperNumber: 2.4,
    previous: 2.2,
    unit: '%',
    period: 'Oct Print',
    sourceAgency: 'ONS (UK)',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'STABLE',
    historicalPrints: [
      { label: 'Jul', actual: 2.2, forecast: 2.3 },
      { label: 'Aug', actual: 2.2, forecast: 2.2 },
      { label: 'Sep', actual: 2.2, forecast: 2.1 },
      { label: 'Oct (Est)', actual: 2.3, forecast: 2.3 }
    ],
    marketPositioning: {
      skewDescription: 'GBP/USD traders watching Services CPI stickiness for Bank of England Dec MPC guidance.',
      crowdedSide: 'BALANCED',
      convictionPercent: 64,
      fedCutProbBefore: 48,
      fedCutProbAfter: 48
    },
    components: [
      {
        id: 'uk_services_cpi',
        name: 'UK Services CPI YoY',
        actual: 4.9,
        forecast: 4.8,
        previous: 4.9,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Primary gauge watched by BoE MPC hawks.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  },
  {
    id: 'evt_eur_cpi',
    code: 'CPI',
    title: 'Eurozone Harmonised Index of Consumer Prices (HICP YoY)',
    shortName: 'Eurozone CPI',
    date: '2026-11-19',
    releaseTime: '05:00 EST',
    country: 'EUR',
    importance: 'High',
    category: 'Inflation',
    status: 'UPCOMING',
    actual: null,
    forecast: 2.0,
    whisperNumber: 2.1,
    previous: 2.0,
    unit: '%',
    period: 'Oct Final',
    sourceAgency: 'Eurostat',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Aug', actual: 2.2, forecast: 2.2 },
      { label: 'Sep', actual: 1.9, forecast: 2.0 },
      { label: 'Oct (Est)', actual: 2.0, forecast: 2.0 }
    ],
    marketPositioning: {
      skewDescription: 'EUR/USD sensitivity concentrated on Core HICP & German wage pass-through.',
      crowdedSide: 'BALANCED',
      convictionPercent: 60,
      fedCutProbBefore: 50,
      fedCutProbAfter: 50
    },
    components: [
      {
        id: 'eur_core_hicp',
        name: 'Eurozone Core HICP YoY',
        actual: 2.7,
        forecast: 2.7,
        previous: 2.7,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Direct driver of ECB deposit facility path.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  },
  {
    id: 'evt_jpy_cpi',
    code: 'CPI',
    title: 'Tokyo Core Consumer Price Index (CPI YoY)',
    shortName: 'Tokyo Core CPI',
    date: '2026-11-26',
    releaseTime: '18:30 EST',
    country: 'JPY',
    importance: 'Critical',
    category: 'Inflation',
    status: 'UPCOMING',
    actual: null,
    forecast: 2.2,
    whisperNumber: 2.3,
    previous: 2.0,
    unit: '%',
    period: 'Nov Print',
    sourceAgency: 'Statistics Bureau JP',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Sep', actual: 2.0, forecast: 2.0 },
      { label: 'Oct', actual: 2.0, forecast: 1.9 },
      { label: 'Nov (Est)', actual: 2.2, forecast: 2.2 }
    ],
    marketPositioning: {
      skewDescription: 'Hot Tokyo Core CPI accelerates Bank of Japan tightening bets, triggering sharp USD/JPY downside unwinds.',
      crowdedSide: 'BALANCED',
      convictionPercent: 72,
      fedCutProbBefore: 48,
      fedCutProbAfter: 48
    },
    components: [
      {
        id: 'jpy_core_core',
        name: 'Tokyo Ex-Fresh Food & Energy YoY',
        actual: 2.1,
        forecast: 2.0,
        previous: 1.9,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Key underlying inflation metric monitored by the BoJ Policy Board.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  },
  {
    id: 'evt_ecb_rate',
    code: 'ECB',
    title: 'ECB Interest Rate Decision & Lagarde Press Conference',
    shortName: 'ECB Rate Decision',
    date: '2026-12-17',
    releaseTime: '08:15 EST',
    country: 'EUR',
    importance: 'Critical',
    category: 'Monetary Policy',
    status: 'UPCOMING',
    actual: null,
    forecast: 3.00,
    whisperNumber: 3.00,
    previous: 3.25,
    unit: '%',
    period: 'Dec Meeting',
    sourceAgency: 'European Central Bank',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Sep', actual: 3.50, forecast: 3.50 },
      { label: 'Oct', actual: 3.25, forecast: 3.25 },
      { label: 'Dec (Est)', actual: 3.00, forecast: 3.00 }
    ],
    marketPositioning: {
      skewDescription: 'Deposit Facility Rate cut of 25bps widely priced; EUR/USD direction hinges on Lagarde neutral-rate tone.',
      crowdedSide: 'DOVISH_CUTS_PRICED',
      convictionPercent: 74,
      fedCutProbBefore: 52,
      fedCutProbAfter: 52
    },
    components: [
      {
        id: 'ecb_deposit_rate',
        name: 'ECB Deposit Facility Rate',
        actual: 3.00,
        forecast: 3.00,
        previous: 3.25,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Primary policy rate driving EUR/USD front-end yield differential.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  },
  {
    id: 'evt_boe_rate',
    code: 'BOE',
    title: 'Bank of England (BoE) MPC Bank Rate Decision & Vote Split',
    shortName: 'BoE Rate Decision',
    date: '2026-12-17',
    releaseTime: '07:00 EST',
    country: 'GBP',
    importance: 'Critical',
    category: 'Monetary Policy',
    status: 'UPCOMING',
    actual: null,
    forecast: 4.50,
    whisperNumber: 4.50,
    previous: 4.75,
    unit: '%',
    period: 'Dec MPC',
    sourceAgency: 'Bank of England',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'COOLING',
    historicalPrints: [
      { label: 'Sep', actual: 5.00, forecast: 5.00 },
      { label: 'Nov', actual: 4.75, forecast: 4.75 },
      { label: 'Dec (Est)', actual: 4.50, forecast: 4.50 }
    ],
    marketPositioning: {
      skewDescription: 'GBP/USD reacts sharply to the 9-member MPC vote split between gradual cuts and holding.',
      crowdedSide: 'BALANCED',
      convictionPercent: 66,
      fedCutProbBefore: 50,
      fedCutProbAfter: 50
    },
    components: [
      {
        id: 'boe_bank_rate',
        name: 'Official Bank Rate',
        actual: 4.50,
        forecast: 4.50,
        previous: 4.75,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Higher-than-expected vote for hold boosts GBP/USD.'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  },
  {
    id: 'evt_boj_rate',
    code: 'BOJ',
    title: 'Bank of Japan (BoJ) Monetary Policy Statement & Outlook',
    shortName: 'BoJ Rate Decision',
    date: '2026-12-18',
    releaseTime: '22:00 EST',
    country: 'JPY',
    importance: 'Critical',
    category: 'Monetary Policy',
    status: 'UPCOMING',
    actual: null,
    forecast: 0.50,
    whisperNumber: 0.50,
    previous: 0.25,
    unit: '%',
    period: 'Dec MPM',
    sourceAgency: 'Bank of Japan',
    isLiveSynced: true,
    higherIsHawkish: true,
    threeMonthTrend: 'ACCELERATING',
    historicalPrints: [
      { label: 'Jul', actual: 0.25, forecast: 0.10 },
      { label: 'Oct', actual: 0.25, forecast: 0.25 },
      { label: 'Dec (Est)', actual: 0.50, forecast: 0.50 }
    ],
    marketPositioning: {
      skewDescription: 'Any BoJ hike signal narrows US-JP rate differential rapidly, driving volatile USD/JPY carry unwinds.',
      crowdedSide: 'HAWKISH_USD_LONG',
      convictionPercent: 75,
      fedCutProbBefore: 48,
      fedCutProbAfter: 48
    },
    components: [
      {
        id: 'boj_policy_rate',
        name: 'Uncollateralized Overnight Call Rate',
        actual: 0.50,
        forecast: 0.50,
        previous: 0.25,
        unit: '%',
        weight: 'CRITICAL',
        higherIsHawkish: true,
        interpretationNote: 'Hawkish normalization strengthens JPY (bearish USD/JPY).'
      }
    ],
    crossMarket: {
      us2y: { before: 4.79, after: 4.79 },
      us10y: { before: 5.27, after: 5.27 },
      realYield10y: { before: 2.91, after: 2.91 },
      dxy: { before: 102.29, after: 102.29 },
      gold: { before: 4136.7, after: 4136.7 },
      nasdaq: { before: 27115, after: 27115 },
      us30: { before: 52162, after: 52162 }
    }
  }
];

export function formatScheduledTitleWithDate(title: string, dateStr: string, period?: string): string {
  if (!title) return title;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let monthLabel = period?.trim() || '';
  if (!monthLabel && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const mIdx = parseInt(dateStr.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthLabel = monthNames[mIdx];
    }
  }
  if (!monthLabel) return title;
  return title
    .replace(/\((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+Scheduled\)/gi, `(${monthLabel} Scheduled)`)
    .replace(/\((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+Upcoming\)/gi, `(${monthLabel} Upcoming)`);
}

export function sanitizeMacroEventRecord(ev: MacroNewsEvent, todayStr: string): MacroNewsEvent {
  const evDate = (ev.date || '').slice(0, 10);
  const isStrictlyFuture = Boolean(evDate && todayStr && evDate > todayStr);
  if (!isStrictlyFuture) {
    return ev;
  }

  const nextTitle = formatScheduledTitleWithDate(ev.title, evDate, ev.period);
  const nextShort = formatScheduledTitleWithDate(ev.shortName, evDate, ev.period);
  const needsReset = ev.status === 'RELEASED' || ev.actual !== null;
  const cleanedComponents = Array.isArray(ev.components)
    ? ev.components.map((comp) => ({
        ...comp,
        actual: comp.forecast,
      }))
    : ev.components;

  if (!needsReset && nextTitle === ev.title && nextShort === ev.shortName) {
    return ev;
  }

  return {
    ...ev,
    title: nextTitle,
    shortName: nextShort,
    status: 'UPCOMING',
    actual: null,
    components: cleanedComponents,
  };
}

export function applyBlsRecordsToEvents(
  events: MacroNewsEvent[],
  records: Array<{ mappedCoreId?: string; valueNum: number | null; period?: string }>,
  todayStr: string
): MacroNewsEvent[] {
  const byCoreId = new Map<string, { valueNum: number; period?: string }>();
  for (const r of records) {
    if (r.mappedCoreId && r.valueNum !== null && Number.isFinite(r.valueNum)) {
      byCoreId.set(r.mappedCoreId, { valueNum: r.valueNum, period: r.period });
    }
  }

  return events.map((ev) => {
    const evDate = (ev.date || '').slice(0, 10);
    // Strict guard: never overwrite upcoming/future calendar events with prior BLS actuals
    if (ev.id.endsWith('_upcoming') || ev.status === 'UPCOMING' || (evDate && evDate > todayStr)) {
      return ev;
    }

    if (ev.id === 'evt_nfp') {
      const nfpRec = byCoreId.get('nfp');
      const unempRec = byCoreId.get('unemployment_rate');
      const aheRec = byCoreId.get('average_hourly_earnings');
      if (!nfpRec && !unempRec && !aheRec) return ev;

      return {
        ...ev,
        actual: nfpRec ? nfpRec.valueNum : ev.actual,
        period: nfpRec?.period || ev.period,
        status: 'RELEASED',
        components: ev.components.map((comp) => {
          if (unempRec && comp.id === 'nfp_unemployment') {
            return { ...comp, actual: unempRec.valueNum };
          }
          if (aheRec && comp.id === 'nfp_wages_mom') {
            return { ...comp, actual: aheRec.valueNum };
          }
          return comp;
        }),
      };
    }

    if (ev.id === 'evt_cpi_released') {
      const cpiRec = byCoreId.get('cpi_headline');
      if (!cpiRec) return ev;
      return {
        ...ev,
        actual: cpiRec.valueNum,
        period: cpiRec.period || ev.period,
        status: 'RELEASED',
      };
    }

    if (ev.id === 'evt_ppi') {
      const ppiRec = byCoreId.get('ppi_final_demand');
      if (!ppiRec) return ev;
      return {
        ...ev,
        actual: ppiRec.valueNum,
        period: ppiRec.period || ev.period,
        status: 'RELEASED',
      };
    }

    return ev;
  });
}

/**
 * Deterministic 19-Phase Macro Event Protocol & Snapshot Analysis Engine
 * Implements every formula, decision tree, component divergence rule, and cross-market confirmation test from the PDF.
 */
export function computeEventMacroAnalysis(
  event: MacroNewsEvent,
  overrideActual?: number | null,
  customScoresOverride?: Partial<MacroScoreBreakdown>
): SnapshotAnalysisResult {
  const isPreRelease =
    event.status === 'UPCOMING' &&
    event.actual === null &&
    (overrideActual === undefined || overrideActual === null);

  const effectiveActual =
    overrideActual !== undefined && overrideActual !== null
      ? overrideActual
      : event.actual !== null
      ? event.actual
      : event.forecast;

  const surpriseDelta = isPreRelease ? 0 : Number((effectiveActual - event.forecast).toFixed(3));
  const denom = Math.abs(event.forecast) > 0.001 ? Math.abs(event.forecast) : 1;
  const rawSurprisePct = isPreRelease ? 0 : Math.abs((surpriseDelta / denom) * 100);
  const surprisePercent = Number(rawSurprisePct.toFixed(1));

  let surpriseDirection: 'POSITIVE_BEAT' | 'NEGATIVE_MISS' | 'IN_LINE' = 'IN_LINE';
  if (isPreRelease || Math.abs(surpriseDelta) <= 0.0001 || rawSurprisePct < 0.8) {
    surpriseDirection = 'IN_LINE';
  } else if (surpriseDelta > 0) {
    surpriseDirection = 'POSITIVE_BEAT';
  } else {
    surpriseDirection = 'NEGATIVE_MISS';
  }

  // Page 73: Surprise Magnitude (<5% Small, 5-10% Moderate, 10-20% Large, >20% Extreme)
  let effectivePctForMagnitude = rawSurprisePct;
  if (!isPreRelease) {
    if (event.code === 'CPI' || event.code === 'PCE' || event.code === 'PPI') {
      effectivePctForMagnitude = Math.max(rawSurprisePct, Math.abs(surpriseDelta) * 65);
    } else if (event.code === 'FOMC') {
      effectivePctForMagnitude = Math.abs(surpriseDelta) * 80;
    }
  }

  let surpriseMagnitude: 'Small' | 'Moderate' | 'Large' | 'Extreme' = 'Small';
  if (!isPreRelease) {
    if (effectivePctForMagnitude >= 20) surpriseMagnitude = 'Extreme';
    else if (effectivePctForMagnitude >= 10) surpriseMagnitude = 'Large';
    else if (effectivePctForMagnitude >= 5) surpriseMagnitude = 'Moderate';
  }

  // Headline Hawkish/Dovish raw signal
  const isHeadlineHawkish =
    isPreRelease || surpriseDirection === 'IN_LINE'
      ? false
      : event.higherIsHawkish
      ? surpriseDelta > 0
      : surpriseDelta < 0;
  const isHeadlineDovish =
    isPreRelease || surpriseDirection === 'IN_LINE'
      ? false
      : event.higherIsHawkish
      ? surpriseDelta < 0
      : surpriseDelta > 0;

  // Component Forensics (Phase 6)
  let hawkishComponents = 0;
  let dovishComponents = 0;
  let maxComponentDriver = isPreRelease
    ? 'Awaiting scheduled release'
    : event.components[0]?.name || 'Headline Print';
  let maxComponentNote = isPreRelease
    ? 'Sub-component prints remain pending until the official embargo lifts.'
    : event.components[0]?.interpretationNote || '';
  let largestNormSurprise = -1;

  if (!isPreRelease) {
    event.components.forEach((comp) => {
      const cDelta = comp.actual - comp.forecast;
      const normSurprise = Math.abs(cDelta) / Math.max(0.1, Math.abs(comp.forecast));
      if (normSurprise > largestNormSurprise) {
        largestNormSurprise = normSurprise;
        maxComponentDriver = `${comp.name} (${comp.actual}${comp.unit} vs ${comp.forecast}${comp.unit})`;
        maxComponentNote = comp.interpretationNote;
      }
      if (Math.abs(cDelta) > 0.0001) {
        const compHawk = comp.higherIsHawkish ? cDelta > 0 : cDelta < 0;
        if (compHawk) hawkishComponents++;
        else dovishComponents++;
      }
    });
  }

  // Check special component traps taught in the PDF:
  let headlineVsComponentsVerdict: 'CONFIRMED' | 'CONFLICTING_DIVERGENCE' | 'REVISION_TRAP' = 'CONFIRMED';
  let underlyingSignal: 'More Hawkish' | 'More Dovish' | 'Neutral' | 'Conflicting' = 'Neutral';

  if (isPreRelease) {
    headlineVsComponentsVerdict = 'CONFIRMED';
    underlyingSignal = 'Neutral';
  } else if (event.code === 'NFP' && isHeadlineHawkish && dovishComponents >= 2) {
    headlineVsComponentsVerdict = 'REVISION_TRAP';
    underlyingSignal = 'More Dovish';
    maxComponentDriver = 'Unemployment Rate (4.2%) + Downward Revisions (-45K) + Soft Wages (0.2%)';
    maxComponentNote =
      'Component Trap Rule: Headline NFP beat (+212K), BUT Unemployment rose, Wage Growth cooled, and prior payrolls were revised down -45K. Underlying signal is DOVISH, not hawkish!';
  } else if (event.code === 'ISM_MFG') {
    const pricesPaidComp = event.components.find((c) => c.id === 'ism_prices_paid');
    if (effectiveActual > 50 && pricesPaidComp && pricesPaidComp.actual < 50) {
      headlineVsComponentsVerdict = 'CONFLICTING_DIVERGENCE';
      underlyingSignal = 'More Dovish';
      maxComponentDriver = 'ISM Prices Paid Collapsing (48.8) while New Orders Expand (53.2)';
      maxComponentNote =
        'Component Divergence Rule: "A PMI of 51.4 with Prices Paid collapsing (48.8) produces a very different market reaction from a PMI with Prices Paid exploding." Growth ↑ + Inflation ↓ = Goldilocks!';
    } else {
      underlyingSignal = isHeadlineHawkish ? 'More Hawkish' : isHeadlineDovish ? 'More Dovish' : 'Neutral';
    }
  } else {
    if (isHeadlineHawkish && dovishComponents > hawkishComponents) {
      headlineVsComponentsVerdict = 'CONFLICTING_DIVERGENCE';
      underlyingSignal = 'Conflicting';
    } else if (isHeadlineDovish && hawkishComponents > dovishComponents) {
      headlineVsComponentsVerdict = 'CONFLICTING_DIVERGENCE';
      underlyingSignal = 'Conflicting';
    } else if (isHeadlineHawkish) {
      underlyingSignal = 'More Hawkish';
    } else if (isHeadlineDovish) {
      underlyingSignal = 'More Dovish';
    } else {
      underlyingSignal = hawkishComponents > dovishComponents ? 'More Hawkish' : dovishComponents > hawkishComponents ? 'More Dovish' : 'Neutral';
    }
  }

  // Phase 7 — Economic Interpretation
  let inflationImplication: 'Inflation is accelerating' | 'Inflation is cooling' | 'Inflation is stable' = 'Inflation is stable';
  let growthImplication: 'Growth accelerating' | 'Growth slowing' | 'Growth stable' = 'Growth stable';
  let employmentImplication: 'Labour market strengthening' | 'Labour market weakening' | 'Labour market stable' = 'Labour market stable';

  if (event.category === 'Inflation') {
    inflationImplication =
      underlyingSignal === 'More Hawkish'
        ? 'Inflation is accelerating'
        : underlyingSignal === 'More Dovish'
        ? 'Inflation is cooling'
        : 'Inflation is stable';
  } else if (event.code === 'ISM_MFG' || event.code === 'ISM_SVC') {
    growthImplication = effectiveActual >= 50 ? 'Growth accelerating' : 'Growth slowing';
    const pricesPaid = event.components.find((c) => c.id.includes('prices'));
    if (pricesPaid) {
      inflationImplication = pricesPaid.actual > pricesPaid.forecast ? 'Inflation is accelerating' : 'Inflation is cooling';
    }
  } else if (event.category === 'Employment') {
    employmentImplication =
      underlyingSignal === 'More Hawkish'
        ? 'Labour market strengthening'
        : underlyingSignal === 'More Dovish'
        ? 'Labour market weakening'
        : 'Labour market stable';
    growthImplication = employmentImplication === 'Labour market strengthening' ? 'Growth accelerating' : 'Growth slowing';
  }

  let impliedRegime: MacroRegimeId = 'GOLDILOCKS';
  if (inflationImplication === 'Inflation is accelerating' && growthImplication === 'Growth slowing') {
    impliedRegime = 'STAGFLATION';
  } else if (inflationImplication === 'Inflation is accelerating') {
    impliedRegime = 'REFLATION';
  } else if (growthImplication === 'Growth slowing' && employmentImplication === 'Labour market weakening' && surpriseMagnitude === 'Extreme') {
    impliedRegime = 'DEFLATION_RECESSION';
  } else {
    impliedRegime = 'GOLDILOCKS';
  }

  // Phase 8 — Fed Reaction Function
  let fedBias: 'Strongly Hawkish' | 'Hawkish' | 'Neutral' | 'Dovish' | 'Strongly Dovish' = 'Neutral';
  if (underlyingSignal === 'More Hawkish') {
    fedBias = surpriseMagnitude === 'Large' || surpriseMagnitude === 'Extreme' ? 'Strongly Hawkish' : 'Hawkish';
  } else if (underlyingSignal === 'More Dovish') {
    fedBias = surpriseMagnitude === 'Large' || surpriseMagnitude === 'Extreme' ? 'Strongly Dovish' : 'Dovish';
  }

  const materiallyChangesFedPath: 'Yes' | 'No' | 'Unclear' =
    surpriseMagnitude === 'Large' || surpriseMagnitude === 'Extreme'
      ? 'Yes'
      : surpriseMagnitude === 'Moderate'
      ? 'Yes'
      : 'No';

  const fedPathChangeExplanation = isPreRelease
    ? `Awaiting scheduled release (${event.date} · ${event.releaseTime}). Use the What-If Simulator to stress-test Hawkish Beat vs. Dovish Miss reactions.`
    : fedBias === 'Strongly Hawkish' || fedBias === 'Hawkish'
    ? `Reprices Fed path higher-for-longer: near-term rate cut odds drop (${event.marketPositioning.fedCutProbBefore}% → ${event.marketPositioning.fedCutProbAfter}%), lifting 2Y Treasury yields and real rates.`
    : fedBias === 'Strongly Dovish' || fedBias === 'Dovish'
    ? `Validates disinflation/labor cooling: increases probability of Fed rate cuts (${event.marketPositioning.fedCutProbBefore}% → ${event.marketPositioning.fedCutProbAfter}%), pulling 2Y yields and real rates lower.`
    : `Release is largely in-line with priced expectations; Fed remains data-dependent without forcing a major repricing.`;

  // Phase 9 & 10 — Treasury & USD Confirmation
  const us2yChangeBps = Math.round((event.crossMarket.us2y.after - event.crossMarket.us2y.before) * 100);
  const us10yChangeBps = Math.round((event.crossMarket.us10y.after - event.crossMarket.us10y.before) * 100);
  const realYieldChangeBps = Math.round((event.crossMarket.realYield10y.after - event.crossMarket.realYield10y.before) * 100);
  const dxyChangePct = Number((((event.crossMarket.dxy.after - event.crossMarket.dxy.before) / event.crossMarket.dxy.before) * 100).toFixed(2));

  const spreadBefore = (event.crossMarket.us10y.before - event.crossMarket.us2y.before) * 100;
  const spreadAfter = (event.crossMarket.us10y.after - event.crossMarket.us2y.after) * 100;
  const yieldCurveState: 'Steepening' | 'Flattening' | 'No significant change' =
    spreadAfter - spreadBefore > 2 ? 'Steepening' : spreadAfter - spreadBefore < -2 ? 'Flattening' : 'No significant change';

  const yieldsMovedUp = us2yChangeBps > 1 || realYieldChangeBps > 1;
  const yieldsMovedDown = us2yChangeBps < -1 || realYieldChangeBps < -1;
  const usdMovedUp = dxyChangePct > 0.05;
  const usdMovedDown = dxyChangePct < -0.05;

  const expectYieldsUp = underlyingSignal === 'More Hawkish';
  const expectYieldsDown = underlyingSignal === 'More Dovish';

  let treasuryConfirmation: 'Strong' | 'Moderate' | 'Weak' | 'Conflicting' = 'Moderate';
  if ((expectYieldsUp && yieldsMovedUp) || (expectYieldsDown && yieldsMovedDown)) {
    treasuryConfirmation = Math.abs(us2yChangeBps) >= 5 ? 'Strong' : 'Moderate';
  } else if ((expectYieldsUp && yieldsMovedDown) || (expectYieldsDown && yieldsMovedUp)) {
    treasuryConfirmation = 'Conflicting';
  } else {
    treasuryConfirmation = 'Weak';
  }

  let usdConfirmation: 'Strong' | 'Moderate' | 'Weak' | 'Conflicting' = 'Moderate';
  if ((expectYieldsUp && usdMovedUp) || (expectYieldsDown && usdMovedDown)) {
    usdConfirmation = Math.abs(dxyChangePct) >= 0.2 ? 'Strong' : 'Moderate';
  } else if ((expectYieldsUp && usdMovedDown) || (expectYieldsDown && usdMovedUp)) {
    usdConfirmation = 'Conflicting';
  } else {
    usdConfirmation = 'Weak';
  }

  const crossMarketConfirmation: 'Strong confirmation' | 'Moderate confirmation' | 'Conflicting signals' =
    treasuryConfirmation === 'Strong' && usdConfirmation === 'Strong'
      ? 'Strong confirmation'
      : treasuryConfirmation === 'Conflicting' || usdConfirmation === 'Conflicting'
      ? 'Conflicting signals'
      : 'Moderate confirmation';

  const marketReactionVsFundamental: 'Confirmed' | 'Partially confirmed' | 'Contradicted' =
    crossMarketConfirmation === 'Strong confirmation'
      ? 'Confirmed'
      : crossMarketConfirmation === 'Conflicting signals'
      ? 'Contradicted'
      : 'Partially confirmed';

  const contradictionReasons: string[] = [];
  if (headlineVsComponentsVerdict === 'REVISION_TRAP') {
    contradictionReasons.push('Headline NFP beat was contradicted by downward prior-month revisions (-45K), rising Unemployment (4.2%), and cooling Hourly Earnings (0.2%). Bond market priced the components, not the headline.');
  }
  if (headlineVsComponentsVerdict === 'CONFLICTING_DIVERGENCE') {
    contradictionReasons.push('Sub-component divergence: ISM Prices Paid fell into contraction (<50) even as Headline PMI beat, reducing inflation expectations.');
  }
  if (event.marketPositioning.convictionPercent >= 75) {
    contradictionReasons.push(`Extreme Pre-Event Positioning (${event.marketPositioning.convictionPercent}% one-way skew): triggered a positioning unwind / squeeze.`);
  }

  // Phase 11 — Asset Transmission Biases
  const assetBiases: SnapshotAnalysisResult['assetBiases'] = {
    usd:
      underlyingSignal === 'More Hawkish' || (underlyingSignal === 'Neutral' && impliedRegime === 'REFLATION')
        ? 'Bullish'
        : underlyingSignal === 'More Dovish'
        ? 'Bearish'
        : 'Neutral',
    gold:
      underlyingSignal === 'More Dovish' || impliedRegime === 'STAGFLATION' || impliedRegime === 'DEFLATION_RECESSION'
        ? 'Bullish'
        : underlyingSignal === 'More Hawkish' || impliedRegime === 'REFLATION'
        ? 'Bearish'
        : 'Neutral',
    nasdaq:
      underlyingSignal === 'More Dovish' && impliedRegime !== 'DEFLATION_RECESSION'
        ? 'Bullish'
        : underlyingSignal === 'More Hawkish' || impliedRegime === 'STAGFLATION' || impliedRegime === 'REFLATION'
        ? 'Bearish'
        : 'Neutral',
    us30:
      underlyingSignal === 'More Dovish' && impliedRegime === 'GOLDILOCKS'
        ? 'Bullish'
        : underlyingSignal === 'More Hawkish' || impliedRegime === 'STAGFLATION'
        ? 'Bearish'
        : 'Neutral'
  };

  // Phase 4 — 3-Scenario Matrix
  const scenarios: ScenarioForecast[] = [
    {
      id: 'A',
      label: 'Scenario A — Hawkish / Hot Release (Risk-Off)',
      posture: 'Hawkish / Risk-Off',
      expectedResult: `${event.shortName} prints significantly hotter than ${event.forecast}${event.unit} with sticky core/wage components`,
      economicInterpretation: 'Inflation/demand pressure remains elevated; disinflation narrative stalls.',
      fedInterpretation: 'Fed cuts priced out; FOMC stays restrictive for longer.',
      yieldReaction: '2Y & 10Y Real Yields surge (+8 to +15 bps)',
      usdReaction: 'DXY breaks higher across G10 FX (+0.4% to +0.8%)',
      goldReaction: 'XAUUSD faces heavy selling pressure as 10Y TIPS real yields rise',
      nasdaqReaction: 'US100 drops on higher discount rate valuation compression',
      us30Reaction: 'US30 pulls back on tighter financial conditions',
      probability: underlyingSignal === 'More Hawkish' ? 60 : 25,
      isTriggered: underlyingSignal === 'More Hawkish'
    },
    {
      id: 'B',
      label: 'Scenario B — Neutral / In-Line Release',
      posture: 'Neutral / In-Line',
      expectedResult: `${event.shortName} prints right at consensus (${event.forecast}${event.unit}) with no major component revisions`,
      economicInterpretation: 'Economy tracking baseline trajectory; no shock to growth or inflation.',
      fedInterpretation: 'Current CME FedWatch rate path remains intact; Fed stays data-dependent.',
      yieldReaction: '2Y & 10Y yields chop within ±3 bps pre-release range',
      usdReaction: 'Initial 5-min algorithmic whip, then mean-reversion or mild positioning unwind',
      goldReaction: 'Range-bound; respects technical HTF liquidity pools',
      nasdaqReaction: 'Modest drift higher as event-risk volatility premium (VIX) compresses',
      us30Reaction: 'Rotational consolidation near session VWAP',
      probability: underlyingSignal === 'Neutral' ? 60 : 20,
      isTriggered: underlyingSignal === 'Neutral'
    },
    {
      id: 'C',
      label: 'Scenario C — Dovish / Cool Release (Risk-On)',
      posture: 'Dovish / Risk-On',
      expectedResult: `${event.shortName} cools below ${event.forecast}${event.unit} (or underlying wages/prices paid drop sharply)`,
      economicInterpretation: 'Disinflation progressing smoothly toward 2% Fed target without collapsing demand.',
      fedInterpretation: 'Fed has green light to cut rates toward neutral.',
      yieldReaction: '2Y & 10Y Real Yields drop sharply (-8 to -14 bps)',
      usdReaction: 'DXY sells off broadly as U.S. rate differential narrows',
      goldReaction: 'XAUUSD rallies strongly on falling 10Y TIPS real yields & weaker USD',
      nasdaqReaction: 'US100 surges as lower yields boost growth equity multiples',
      us30Reaction: 'US30 rallies on easier financial conditions and soft-landing optimism',
      probability: underlyingSignal === 'More Dovish' ? 60 : 15,
      isTriggered: underlyingSignal === 'More Dovish'
    }
  ];

  // Phase 13 — Second-Order Effects Chain
  const secondOrderChain =
    underlyingSignal === 'More Hawkish'
      ? [
          `${event.shortName} Surprise ↑ (${effectiveActual}${event.unit} vs ${event.forecast}${event.unit})`,
          'Inflation / Policy Persistence Concern ↑',
          'Fed Rate Cut Expectations ↓ (Higher for Longer)',
          '2Y & 10Y Real Treasury Yields ↑',
          'USD (DXY) Strengthens ↑ → Financial Conditions Tighten',
          'Gold ↓ (Opportunity Cost ↑) & Nasdaq ↓ (Discount Rate ↑)',
          '2nd-Order Later: Tighter conditions eventually slow growth & cool future inflation'
        ]
      : underlyingSignal === 'More Dovish'
      ? [
          `${event.shortName} Cooling / Dovish Components (${effectiveActual}${event.unit} vs ${event.forecast}${event.unit})`,
          'Disinflation / Soft-Landing Confidence ↑',
          'Fed Rate Cut Probability ↑',
          '2Y & 10Y Real Treasury Yields ↓',
          'USD (DXY) Weakens ↓ → Financial Conditions Ease',
          'Gold ↑ (Lower Real Yields) & Nasdaq / US30 ↑ (Valuation Expansion)',
          '2nd-Order Later: Easier financial conditions support future economic activity & demand'
        ]
      : [
          `${event.shortName} Baseline / Consensus Path (${effectiveActual}${event.unit} vs ${event.forecast}${event.unit})`,
          `Active Macro Regime Driver: ${MACRO_REGIMES[impliedRegime].name}`,
          'Fed stays data-dependent pending clear headline/component deviation',
          'Watch 2Y Treasury Yields & 10Y TIPS Real Yields for post-release breakout',
          impliedRegime === 'REFLATION'
            ? 'Reflation Bias: Rising DXY & sticky yields cap Gold (XAUUSD) upside'
            : 'Balanced Cross-Market Flow: Respect HTF liquidity pools (BSL / SSL)',
          '2nd-Order Later: Wait for 15–30m bond market confirmation before sizing up'
        ];

  // Phase 17 — Final Macro Score (-2 to +2 per factor; positive = Bullish Risk/Gold/Nasdaq & Dovish Yields/USD, negative = Hawkish Yields/USD & Bearish Gold/Nasdaq)
  const sign = underlyingSignal === 'More Dovish' ? 1 : underlyingSignal === 'More Hawkish' ? -1 : 0;
  const magWeight = surpriseMagnitude === 'Extreme' ? 2 : surpriseMagnitude === 'Large' ? 2 : surpriseMagnitude === 'Moderate' ? 1 : 0;

  const baseScores: MacroScoreBreakdown = {
    inflation: event.category === 'Inflation' ? sign * Math.max(1, magWeight) : sign,
    growth: growthImplication === 'Growth accelerating' ? 1 : growthImplication === 'Growth slowing' ? -1 : 0,
    employment: employmentImplication === 'Labour market strengthening' ? 1 : employmentImplication === 'Labour market weakening' ? -1 : 0,
    fed: sign * Math.max(1, magWeight),
    rateExpectations: sign * Math.max(1, magWeight),
    yield2y: yieldsMovedDown ? 2 : yieldsMovedUp ? -2 : sign,
    yield10y: us10yChangeBps < -2 ? 1 : us10yChangeBps > 2 ? -1 : sign,
    realYields: realYieldChangeBps < -2 ? 2 : realYieldChangeBps > 2 ? -2 : sign,
    usd: usdMovedDown ? 2 : usdMovedUp ? -2 : sign,
    technicalStructure: sign * 1
  };

  const mergedScores: MacroScoreBreakdown = {
    ...baseScores,
    ...(customScoresOverride || {})
  };

  const totalScore = Object.values(mergedScores).reduce((acc, v) => acc + v, 0);

  let scoreInterpretation = isPreRelease
    ? 'Pre-Release Neutral — Awaiting Print'
    : 'Neutral / unclear (-4 to +4)';
  if (!isPreRelease) {
    if (totalScore >= 12) scoreInterpretation = 'Strong Bullish Risk / Gold & Nasdaq Environment (+12 to +20)';
    else if (totalScore >= 5) scoreInterpretation = 'Moderate Bullish Risk / Gold & Nasdaq (+5 to +11)';
    else if (totalScore <= -12) scoreInterpretation = 'Strong Bearish Risk / Hawkish USD Environment (-12 to -20)';
    else if (totalScore <= -5) scoreInterpretation = 'Moderate Bearish Risk / Hawkish USD (-5 to -11)';
  }

  let recommendedAction: 'Long' | 'Short' | 'Wait' | 'No Trade' = 'Wait';
  if (isPreRelease || crossMarketConfirmation === 'Conflicting signals') {
    recommendedAction = 'Wait';
  } else if (totalScore >= 5) {
    recommendedAction = 'Long';
  } else if (totalScore <= -5) {
    recommendedAction = 'Short';
  } else {
    recommendedAction = 'No Trade';
  }

  const confidencePercent = isPreRelease
    ? 40
    : Math.min(94, Math.max(38, 50 + Math.abs(totalScore) * 2.2));

  // Page 32 — 14-Question Macro Event Decision Framework
  const fourteenQuestions: SnapshotAnalysisResult['fourteenQuestions'] = [
    {
      step: 1,
      question: '1. What is the market expecting?',
      answer: `Consensus Forecast: ${event.forecast}${event.unit} (Whisper: ${event.whisperNumber}${event.unit}). Pre-event positioning: ${event.marketPositioning.convictionPercent}% skewed (${event.marketPositioning.crowdedSide.replace(/_/g, ' ')}).`,
      status: 'NEUTRAL'
    },
    {
      step: 2,
      question: '2. What is the actual result?',
      answer:
        event.actual !== null || (overrideActual !== undefined && overrideActual !== null)
          ? `${effectiveActual}${event.unit} (${surpriseDirection === 'IN_LINE' ? 'In-Line' : surpriseDelta > 0 ? `+${surpriseDelta}${event.unit} Beat` : `${surpriseDelta}${event.unit} Miss`})`
          : `Pending scheduled release on ${event.date} (${event.releaseTime}). Baseline forecast: ${event.forecast}${event.unit}.`,
      status: isPreRelease || surpriseDirection === 'IN_LINE' ? 'NEUTRAL' : isHeadlineHawkish ? 'BEARISH' : 'BULLISH'
    },
    {
      step: 3,
      question: '3. How does Actual compare with Forecast?',
      answer: isPreRelease
        ? `Awaiting official release against ${event.forecast}${event.unit} consensus (Previous: ${event.previous}${event.unit}).`
        : `Deviation: ${surpriseDelta >= 0 ? '+' : ''}${surpriseDelta}${event.unit} (${surprisePercent}% surprise) → Classified as ${surpriseMagnitude.toUpperCase()} surprise magnitude.`,
      status: !isPreRelease && (surpriseMagnitude === 'Large' || surpriseMagnitude === 'Extreme') ? 'WARNING' : 'NEUTRAL'
    },
    {
      step: 4,
      question: '4. How does Actual compare with Previous?',
      answer: isPreRelease
        ? `Previous official print was ${event.previous}${event.unit}${event.revisedPrevious ? ` (Revised to ${event.revisedPrevious}${event.unit})` : ''}; consensus forecasts ${event.forecast}${event.unit}.`
        : `Previous was ${event.previous}${event.unit}${event.revisedPrevious ? ` (Revised to ${event.revisedPrevious}${event.unit})` : ''}. Actual (${effectiveActual}${event.unit}) is ${effectiveActual > event.previous ? 'higher' : effectiveActual < event.previous ? 'lower' : 'unchanged'} vs prior month.`,
      status: 'NEUTRAL'
    },
    {
      step: 5,
      question: '5. What component caused the surprise?',
      answer: `${maxComponentDriver} — ${maxComponentNote}`,
      status: headlineVsComponentsVerdict === 'CONFIRMED' ? 'NEUTRAL' : 'WARNING'
    },
    {
      step: 6,
      question: '6. Is the result temporary or part of a trend?',
      answer: `3-Month Prior Trend: ${event.threeMonthTrend}. ${
        event.threeMonthTrend === 'COOLING' && underlyingSignal === 'More Hawkish'
          ? 'Hot print after 3 months of cooling = LARGER market reaction (trend interruption).'
          : 'Aligns with multi-month structural trajectory.'
      }`,
      status: 'NEUTRAL'
    },
    {
      step: 7,
      question: '7. What does this mean for economic growth?',
      answer: `${growthImplication} (Implied Macro Regime: ${MACRO_REGIMES[impliedRegime].name}).`,
      status: growthImplication === 'Growth accelerating' ? 'BULLISH' : 'BEARISH'
    },
    {
      step: 8,
      question: '8. What does this mean for inflation?',
      answer: `${inflationImplication}. ${
        underlyingSignal === 'More Hawkish'
          ? 'Moves inflation further away from the Fed 2.0% target.'
          : 'Supports disinflation toward the Fed 2.0% objective.'
      }`,
      status: underlyingSignal === 'More Hawkish' ? 'BEARISH' : 'BULLISH'
    },
    {
      step: 9,
      question: '9. What does this mean for the Fed?',
      answer: `Fed Bias shifts to ${fedBias}. ${fedPathChangeExplanation}`,
      status: underlyingSignal === 'More Hawkish' ? 'BEARISH' : 'BULLISH'
    },
    {
      step: 10,
      question: '10. How should yields react?',
      answer: `2Y Yield: ${event.crossMarket.us2y.before.toFixed(2)}% → ${event.crossMarket.us2y.after.toFixed(2)}% (${us2yChangeBps >= 0 ? '+' : ''}${us2yChangeBps} bps) | 10Y Real Yield: ${event.crossMarket.realYield10y.before.toFixed(2)}% → ${event.crossMarket.realYield10y.after.toFixed(2)}% (${realYieldChangeBps >= 0 ? '+' : ''}${realYieldChangeBps} bps). Confirmation: ${treasuryConfirmation}.`,
      status: treasuryConfirmation === 'Strong' ? 'BULLISH' : treasuryConfirmation === 'Conflicting' ? 'WARNING' : 'NEUTRAL'
    },
    {
      step: 11,
      question: '11. How should the USD react?',
      answer: `DXY: ${event.crossMarket.dxy.before.toFixed(2)} → ${event.crossMarket.dxy.after.toFixed(2)} (${dxyChangePct >= 0 ? '+' : ''}${dxyChangePct}%). USD Bias: ${assetBiases.usd} (Confirmation: ${usdConfirmation}).`,
      status: assetBiases.usd === 'Bullish' ? 'BEARISH' : 'BULLISH'
    },
    {
      step: 12,
      question: '12. What does this imply for Gold, Nasdaq and US30?',
      answer: `Gold (XAUUSD): ${assetBiases.gold} | Nasdaq (US100): ${assetBiases.nasdaq} | US30: ${assetBiases.us30}.`,
      status: assetBiases.gold === 'Bullish' ? 'BULLISH' : 'BEARISH'
    },
    {
      step: 13,
      question: '13. Is the market already positioned for this outcome?',
      answer: `${event.marketPositioning.skewDescription}`,
      status: event.marketPositioning.convictionPercent >= 75 ? 'WARNING' : 'NEUTRAL'
    },
    {
      step: 14,
      question: '14. What would invalidate the initial reaction?',
      answer:
        underlyingSignal === 'More Hawkish'
          ? `Invalidated if 2Y Treasury Yield reverses back below ${event.crossMarket.us2y.before.toFixed(2)}% and DXY loses ${event.crossMarket.dxy.before.toFixed(2)} after the 15-minute repricing window.`
          : `Invalidated if 10Y Real Yields break above ${(event.crossMarket.realYield10y.before + 0.05).toFixed(2)}% and DXY reclaims ${event.crossMarket.dxy.before.toFixed(2)}.`,
      status: 'WARNING'
    }
  ];

  return {
    event,
    effectiveActual,
    surpriseDelta,
    surprisePercent,
    surpriseDirection,
    surpriseMagnitude,
    headlineVsComponentsVerdict,
    componentSurpriseDriver: `${maxComponentDriver}: ${maxComponentNote}`,
    underlyingSignal,
    inflationImplication,
    growthImplication,
    employmentImplication,
    impliedRegime,
    fedBias,
    materiallyChangesFedPath,
    fedPathChangeExplanation,
    yieldCurveState,
    treasuryConfirmation,
    usdConfirmation,
    crossMarketConfirmation,
    marketReactionVsFundamental,
    contradictionReasons,
    assetBiases,
    scenarios,
    secondOrderChain,
    fourteenQuestions,
    defaultMacroScores: mergedScores,
    totalScore,
    scoreInterpretation,
    recommendedAction,
    confidencePercent: Math.round(confidencePercent),
    invalidationCriteria: {
      macro:
        underlyingSignal === 'More Hawkish'
          ? 'Fed speakers downplay the print as seasonal noise or one-off base effect.'
          : 'Subsequent inflation/PCE data reverses the cooling signal.',
      yields:
        underlyingSignal === 'More Hawkish'
          ? `2Y Treasury Yield fails to hold above ${event.crossMarket.us2y.before.toFixed(2)}% & 10Y Real Yield drops below ${event.crossMarket.realYield10y.before.toFixed(2)}%.`
          : `2Y Treasury Yield spikes back above ${event.crossMarket.us2y.before.toFixed(2)}% & 10Y Real Yield breaks ${(event.crossMarket.realYield10y.before + 0.06).toFixed(2)}%.`,
      usd:
        underlyingSignal === 'More Hawkish'
          ? `DXY closes 15m candle back below pre-release level (${event.crossMarket.dxy.before.toFixed(2)}).`
          : `DXY reclaims and holds above pre-release high (${event.crossMarket.dxy.before.toFixed(2)}).`,
      technical:
        underlyingSignal === 'More Hawkish'
          ? `Gold reclaims $${event.crossMarket.gold.before.toFixed(0)} or Nasdaq reclaims ${event.crossMarket.nasdaq.before} after initial liquidity sweep.`
          : `Gold loses $${(event.crossMarket.gold.before - 12).toFixed(0)} or Nasdaq breaks below ${event.crossMarket.nasdaq.before - 90} post-release low.`
    }
  };
}
