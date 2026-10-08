/**
 * TradeMind System Types and Schemas
 */

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  experienceLevel: 'Beginner' | 'Intermediate' | 'Professional' | 'Elite';
  tradingStyle: 'Day Trader' | 'Swing Trader' | 'Scalper' | 'Position Trader';
  preferredMarket: 'Crypto' | 'Forex' | 'Equities' | 'Options' | 'Futures';
  tradingStrategy?: string;
  tradingPlanDesc?: string;
  maxDailyLossLimit?: number;
  dailyProfitTargetLimit?: number;
  riskPerTradeLimit?: number;
  goals?: {
    daily: string;
    weekly: string;
    monthly: string;
  };
  linkedAccount?: {
    broker: 'MetaTrader' | 'TradingView' | 'Binance' | 'InteractiveBrokers' | 'None';
    brokerServer?: string;
    accountNumber: string;
    status: 'connected' | 'not_connected';
    apiKey?: string;
    lastSyncedAt?: string;
    platformType?: 'MT4' | 'MT5';
  };
  affiliateLinks?: {
    hfmarkets?: string;
    exness?: string;
    xm?: string;
    icmarkets?: string;
    octafx?: string;
  };
}

export interface CheckIn {
  id: string;
  userId: string;
  date: string; // ISO String (date only, e.g. YYYY-MM-DD)
  sleepHours: number; // Hours slept, e.g. 7.5
  sleepQuality: number; // 1-10
  stressLevel: number; // 1-10
  urgeToTrade: number; // 1-10
  readinessScore: number; // 0-100 calculated
  statusColor: 'Green' | 'Yellow' | 'Red';
  explanation: string;
  timestamp: string; // complete datetime
}

export type EmotionType = 'Calm' | 'Confident' | 'Stressed' | 'Fearful' | 'Angry' | 'Frustrated' | 'Excited';

export interface Trade {
  tradeId: string;
  userId: string;
  asset: string;
  direction: 'Buy' | 'Sell';
  profitLoss: number; // Positive or negative decimal
  riskReward: string; // e.g., '1:2' or decimal
  emotionBefore: EmotionType;
  emotionAfter: EmotionType;
  ruleFollowed: boolean;
  notes: string;
  biasesObserved?: string[]; // Cognitive distortions, e.g., ['FOMO', 'Loss Aversion']
  critique?: string; // AI-Powered Quick Critique feedback
  createdAt: string; // ISO representation
  tags?: string[];
}

export interface BehavioralMetrics {
  userId: string;
  behavioralConsistencyIndex: number; // 0-100
  streak: number; // current consecutive check-ins
  updatedAt: string;
}

export interface DartFileInfo {
  fileName: string;
  filePath: string;
  code: string;
  description: string;
}

export interface TradingPlanCategory {
  title: string;
  rules: string[];
}

export interface TradingStylePlan {
  duration: string;
  rules: string[];
}

export interface EntryExitPlan {
  tools: string;
  rules: string[];
}

export interface MyGoalPlan {
  monthlyTarget: string;
  dailyTarget?: string;
  tradingDays?: string;
  currency: string;
  rules: string[];
}

export interface RiskManagementPlan {
  minRiskReward: string;
  maxDrawdown: string;
  riskPerTrade?: string;
  currency: string;
  rules: string[];
}

export interface GeneralPlan {
  rules: string[];
}

export interface TradingPlan {
  tradingStyle: TradingStylePlan;
  entryExit: EntryExitPlan;
  myGoal: MyGoalPlan;
  riskManagement: RiskManagementPlan;
  psychology: GeneralPlan;
  goldenRules: GeneralPlan;
}
