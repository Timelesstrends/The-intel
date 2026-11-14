import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { apiFetch } from './api';
import { CheckIn, Trade, TradingPlan, UserProfile } from '../types';
import { MacroScoreBreakdown } from '../data/macroProtocolData';

export const TRADES_UPDATED_EVENT = 'the-intel-trades-updated';
export const PLAN_UPDATED_EVENT = 'the-intel-plan-updated';
export const MACRO_STATE_UPDATED_EVENT = 'the-intel-macro-state-updated';

export interface PersistedMacroState {
  customScoresByEvent: Record<string, Partial<MacroScoreBreakdown>>;
  checklistState: Record<string, boolean>;
  postReviewChecks: Record<string, boolean>;
  postLessonNote: string;
  accountSize: number;
  riskPercent: number;
  preEventAlertsEnabled: boolean;
  autoLockBeforeCritical: boolean;
  alertLeadMinutes: number;
  updatedAt: string;
}

export const DEFAULT_PERSISTED_MACRO_STATE: PersistedMacroState = {
  customScoresByEvent: {},
  checklistState: {},
  postReviewChecks: {
    thesisCorrect: true,
    reactionLogical: true,
    yieldsConfirmed: true,
    usdConfirmed: true,
    liquiditySweepOccurred: true,
    waitedFiveMins: true,
  },
  postLessonNote:
    'Waited for 2Y Treasury and 10Y TIPS Real Yields to confirm headline surprise after the initial 5-minute stop hunt.',
  accountSize: 50000,
  riskPercent: 1.0,
  preEventAlertsEnabled: false,
  autoLockBeforeCritical: false,
  alertLeadMinutes: 15,
  updatedAt: '',
};

/**
 * Deterministically merges two trade lists, deduplicating by tradeId
 * (keeping whichever entry has richer fields / P&L update) and sorting newest-first.
 */
export function mergeTradesLists(primary: Trade[], secondary: Trade[]): Trade[] {
  const map = new Map<string, Trade>();

  const insert = (list: Trade[]) => {
    for (const item of list) {
      if (!item || !item.tradeId) continue;
      const existing = map.get(item.tradeId);
      if (!existing) {
        map.set(item.tradeId, item);
      } else {
        // Prefer whichever record has non-zero PnL or longer notes
        const existingScore = (existing.profitLoss !== 0 ? 2 : 0) + (existing.notes?.length || 0) * 0.001;
        const incomingScore = (item.profitLoss !== 0 ? 2 : 0) + (item.notes?.length || 0) * 0.001;
        if (incomingScore >= existingScore) {
          map.set(item.tradeId, item);
        }
      }
    }
  };

  insert(secondary);
  insert(primary);

  return Array.from(map.values()).sort((a, b) => {
    const tA = new Date(a.createdAt || 0).getTime();
    const tB = new Date(b.createdAt || 0).getTime();
    return tB - tA;
  });
}

function getActiveUid(activeProfile?: UserProfile | null): string {
  return auth.currentUser?.uid || activeProfile?.userId || 'u_personal';
}

function getMacroStateLocalKey(uid: string): string {
  return `the_intel_macro_state_${uid}`;
}

export function loadLocalMacroState(uid?: string): PersistedMacroState {
  if (typeof window === 'undefined') return { ...DEFAULT_PERSISTED_MACRO_STATE };
  const targetUid = uid || auth.currentUser?.uid || 'u_personal';
  try {
    const raw =
      localStorage.getItem(getMacroStateLocalKey(targetUid)) ||
      localStorage.getItem(getMacroStateLocalKey('u_personal'));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_PERSISTED_MACRO_STATE,
        ...parsed,
        customScoresByEvent: parsed.customScoresByEvent || {},
        checklistState: parsed.checklistState || {},
        postReviewChecks: {
          ...DEFAULT_PERSISTED_MACRO_STATE.postReviewChecks,
          ...(parsed.postReviewChecks || {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_PERSISTED_MACRO_STATE };
}

export async function loadCloudMacroState(uid?: string): Promise<PersistedMacroState> {
  const local = loadLocalMacroState(uid);
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.uid) {
    return local;
  }

  try {
    const snap = await getDoc(doc(db, 'macro_state', currentUser.uid));
    if (snap.exists()) {
      const remote = snap.data() as Partial<PersistedMacroState>;
      const merged: PersistedMacroState = {
        ...local,
        ...remote,
        customScoresByEvent: {
          ...local.customScoresByEvent,
          ...(remote.customScoresByEvent || {}),
        },
        checklistState: {
          ...local.checklistState,
          ...(remote.checklistState || {}),
        },
        postReviewChecks: {
          ...local.postReviewChecks,
          ...(remote.postReviewChecks || {}),
        },
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(getMacroStateLocalKey(currentUser.uid), JSON.stringify(merged));
      }
      return merged;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `macro_state/${currentUser.uid}`);
  }
  return local;
}

export async function saveUserMacroState(
  partial: Partial<PersistedMacroState>,
  uid?: string
): Promise<PersistedMacroState> {
  const targetUid = uid || auth.currentUser?.uid || 'u_personal';
  const current = loadLocalMacroState(targetUid);
  const next: PersistedMacroState = {
    ...current,
    ...partial,
    customScoresByEvent: partial.customScoresByEvent ?? current.customScoresByEvent,
    checklistState: partial.checklistState ?? current.checklistState,
    postReviewChecks: partial.postReviewChecks ?? current.postReviewChecks,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(getMacroStateLocalKey(targetUid), JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(MACRO_STATE_UPDATED_EVENT, { detail: next }));
    } catch {
      // ignore quota errors
    }
  }

  if (auth.currentUser?.uid) {
    const firebaseUid = auth.currentUser.uid;
    try {
      await setDoc(doc(db, 'macro_state', firebaseUid), next, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `macro_state/${firebaseUid}`);
    }
  }

  return next;
}

/**
 * Persists a setup logged from the Macro Terminal or Technical Terminal
 * into localStorage, dispatches live update events for Guard & Journal,
 * and syncs into Firestore `user_trades/{uid}` when signed in.
 */
export async function saveLoggedTradeEverywhere(
  payload: {
    asset: string;
    direction: 'Buy' | 'Sell';
    notes: string;
    riskReward: string;
    profitLoss?: number;
  },
  activeProfile?: UserProfile | null
): Promise<Trade> {
  const currentUid = getActiveUid(activeProfile);
  const storageKey =
    currentUid !== 'u_guest' && currentUid !== 'u1'
      ? `trademind_trades_${currentUid}`
      : 'trademind_trades';

  let existingTrades: Trade[] = [];
  if (typeof window !== 'undefined') {
    try {
      const existingRaw = localStorage.getItem(storageKey) || localStorage.getItem('trademind_trades');
      existingTrades = existingRaw ? JSON.parse(existingRaw) : [];
    } catch {
      existingTrades = [];
    }
  }

  const newTrade: Trade = {
    tradeId: `macro_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: currentUid,
    asset: payload.asset,
    direction: payload.direction,
    profitLoss: payload.profitLoss ?? 0,
    riskReward: payload.riskReward,
    emotionBefore: 'Calm',
    emotionAfter: 'Confident',
    ruleFollowed: true,
    notes: payload.notes,
    createdAt: new Date().toISOString(),
  };

  const updated = mergeTradesLists([newTrade], existingTrades);

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      localStorage.setItem('trademind_trades', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent(TRADES_UPDATED_EVENT, { detail: { trades: updated, added: newTrade } }));
    } catch {
      // ignore storage quota errors
    }
  }

  if (auth.currentUser?.uid) {
    const firebaseUid = auth.currentUser.uid;
    try {
      const snap = await getDoc(doc(db, 'user_trades', firebaseUid));
      const cloudTrades: Trade[] = snap.exists() ? snap.data()?.trades || [] : [];
      const mergedCloud = mergeTradesLists(updated, cloudTrades).slice(0, 5000);
      await setDoc(doc(db, 'user_trades', firebaseUid), { trades: mergedCloud }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `user_trades/${firebaseUid}`);
    }
  }

  return newTrade;
}

/**
 * Extracts risk % and account equity from Trading Plan + realized P&L + saved sizer settings.
 */
export function resolvePlanLinkedRiskSettings(): {
  accountSize: number;
  riskPercent: number;
  maxDailyLossDollars: number;
  sourceLabel: string;
} {
  const macroState = loadLocalMacroState();
  let accountSize = macroState.accountSize || 50000;
  let riskPercent = macroState.riskPercent || 1.0;
  let maxDailyLossDollars = Math.round(accountSize * 0.03);
  let sourceLabel = 'Saved Terminal Sizer';

  if (typeof window === 'undefined') {
    return { accountSize, riskPercent, maxDailyLossDollars, sourceLabel };
  }

  try {
    const userRaw = localStorage.getItem('trademind_user');
    const user = userRaw ? (JSON.parse(userRaw) as UserProfile) : null;
    const uid = auth.currentUser?.uid || user?.userId || 'u_personal';

    // Check plan storage
    const planRaw =
      localStorage.getItem(`trademind_plan_${uid}`) ||
      localStorage.getItem('trademind_plan');

    if (planRaw) {
      const plan = JSON.parse(planRaw) as TradingPlan;
      const riskRulesText = [
        ...(plan?.riskManagement?.rules || []),
        ...(plan?.myGoal?.rules || []),
        ...(plan?.goldenRules?.rules || []),
      ].join(' | ');

      // Parse risk percentage from text like "1% per trade", "Risk 0.5%", "1.5% risk"
      const pctMatch = riskRulesText.match(/(\d+(?:\.\d+)?)\s*%\s*(?:per\s*trade|risk|equity|capital)?/i);
      if (pctMatch) {
        const parsedPct = parseFloat(pctMatch[1]);
        if (parsedPct >= 0.1 && parsedPct <= 10) {
          riskPercent = parsedPct;
          sourceLabel = 'Trading Plan Guard';
        }
      }

      // Parse account capital / balance if specified in plan notes
      const capMatch = riskRulesText.match(/\$(\d{1,3}(?:,\d{3})+|\d{4,7})(?:\.\d+)?/);
      if (capMatch) {
        const parsedCap = parseFloat(capMatch[1].replace(/,/g, ''));
        if (parsedCap >= 500) {
          accountSize = parsedCap;
          sourceLabel = 'Trading Plan + Live P&L';
        }
      }
    }

    // Add realized P&L from logged journal trades so live equity adjusts dynamically
    const tradesRaw =
      localStorage.getItem(`trademind_trades_${uid}`) ||
      localStorage.getItem('trademind_trades');
    if (tradesRaw) {
      const trades = JSON.parse(tradesRaw) as Trade[];
      if (Array.isArray(trades) && trades.length > 0) {
        const realizedPnl = trades.reduce((acc, t) => acc + (Number(t.profitLoss) || 0), 0);
        if (Math.abs(realizedPnl) > 0) {
          accountSize = Math.max(100, Number((accountSize + realizedPnl).toFixed(2)));
          sourceLabel = 'Plan + Journal Equity';
        }
      }
    }

    // Override max daily loss from settings if stored
    const storedMaxLoss = localStorage.getItem('trademind_max_loss_limit');
    if (storedMaxLoss) {
      const parsedLoss = parseFloat(storedMaxLoss);
      if (Number.isFinite(parsedLoss) && parsedLoss > 0) {
        maxDailyLossDollars = parsedLoss;
      }
    }
  } catch {
    // Graceful fallback
  }

  return {
    accountSize,
    riskPercent,
    maxDailyLossDollars,
    sourceLabel,
  };
}

/**
 * Synchronizes terminal lockout state across backend `/api/lock-status` (with Auth Bearer token)
 * and Firestore `user_locks/{uid}` so lockouts persist across server restarts and devices.
 */
export async function syncLockStateEverywhere(
  userId: string,
  locked: boolean,
  minutes: number,
  reason: string
): Promise<void> {
  const now = Date.now();
  const unlockAt = locked && minutes > 0 ? now + minutes * 60 * 1000 : 0;
  const updatedAt = new Date(now).toISOString();

  let idToken: string | null = null;
  if (auth.currentUser) {
    try {
      idToken = await auth.currentUser.getIdToken();
    } catch {
      idToken = null;
    }
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }

  await apiFetch('/api/lock-status', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      userId: auth.currentUser?.uid || userId || 'u_guest',
      locked,
      minutes,
      reason,
    }),
  }).catch(() => {});

  if (auth.currentUser?.uid) {
    const firebaseUid = auth.currentUser.uid;
    try {
      await setDoc(
        doc(db, 'user_locks', firebaseUid),
        {
          locked: Boolean(locked && minutes > 0),
          reason: locked ? String(reason || 'Behavioral safety cooldown').slice(0, 300) : '',
          unlockAt,
          updatedAt,
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `user_locks/${firebaseUid}`);
    }
  }
}

/**
 * Pure helper updating a trade record by tradeId and returning sorted list.
 */
export function updateTradeInList(trades: Trade[], updated: Trade): Trade[] {
  const exists = trades.some((t) => t.tradeId === updated.tradeId);
  const next = exists
    ? trades.map((t) => (t.tradeId === updated.tradeId ? updated : t))
    : [updated, ...trades];
  return [...next].sort((a, b) => {
    const tA = new Date(a.createdAt || 0).getTime();
    const tB = new Date(b.createdAt || 0).getTime();
    return tB - tA;
  });
}

/**
 * Persists an edited/closed trade (including realized P&L) across localStorage,
 * live workspace listeners, and Firestore `user_trades/{uid}`.
 */
export async function updateTradeEverywhere(
  updatedTrade: Trade,
  activeProfile?: UserProfile | null
): Promise<Trade[]> {
  const currentUid = getActiveUid(activeProfile);
  const storageKey =
    currentUid !== 'u_guest' && currentUid !== 'u1'
      ? `trademind_trades_${currentUid}`
      : 'trademind_trades';

  let existingTrades: Trade[] = [];
  if (typeof window !== 'undefined') {
    try {
      const existingRaw = localStorage.getItem(storageKey) || localStorage.getItem('trademind_trades');
      existingTrades = existingRaw ? JSON.parse(existingRaw) : [];
    } catch {
      existingTrades = [];
    }
  }

  const updated = updateTradeInList(existingTrades, updatedTrade);

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      localStorage.setItem('trademind_trades', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent(TRADES_UPDATED_EVENT, { detail: { trades: updated, updated: updatedTrade } }));
    } catch {
      // ignore storage errors
    }
  }

  if (auth.currentUser?.uid) {
    const firebaseUid = auth.currentUser.uid;
    try {
      await setDoc(doc(db, 'user_trades', firebaseUid), { trades: updated.slice(0, 5000) }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `user_trades/${firebaseUid}`);
    }
  }

  return updated;
}

/**
 * Deletes all Firestore documents belonging to a signed-in user during full account wipe.
 */
export async function deleteAllCloudUserData(uid?: string): Promise<void> {
  const firebaseUid = auth.currentUser?.uid || uid;
  if (!firebaseUid || firebaseUid === 'u_guest' || firebaseUid === 'u1') return;

  const collections = ['users', 'user_trades', 'trading_plans', 'user_checkins', 'macro_state', 'user_locks'];
  await Promise.all(
    collections.map(async (colName) => {
      try {
        await deleteDoc(doc(db, colName, firebaseUid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `${colName}/${firebaseUid}`);
      }
    })
  );
}

export interface FullWorkspaceBackup {
  version: number;
  exportedAt: string;
  trades: Trade[];
  checkIns: CheckIn[];
  tradingPlan: TradingPlan | null;
  macroState: PersistedMacroState;
}

export function buildWorkspaceBackup(params: {
  trades: Trade[];
  checkIns: CheckIn[];
  tradingPlan: TradingPlan | null;
  uid?: string;
}): FullWorkspaceBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    trades: Array.isArray(params.trades) ? params.trades : [],
    checkIns: Array.isArray(params.checkIns) ? params.checkIns : [],
    tradingPlan: params.tradingPlan || null,
    macroState: loadLocalMacroState(params.uid),
  };
}

export function parseWorkspaceBackup(rawJson: string): FullWorkspaceBackup {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup JSON file.');
  }
  if (!Array.isArray(parsed.trades) || !Array.isArray(parsed.checkIns)) {
    throw new Error('Backup file is missing required trades or checkIns arrays.');
  }
  return {
    version: Number(parsed.version || 1),
    exportedAt: String(parsed.exportedAt || new Date().toISOString()),
    trades: parsed.trades,
    checkIns: parsed.checkIns,
    tradingPlan: parsed.tradingPlan && typeof parsed.tradingPlan === 'object' ? parsed.tradingPlan : null,
    macroState: {
      ...DEFAULT_PERSISTED_MACRO_STATE,
      ...(parsed.macroState || {}),
    },
  };
}

/**
 * Fetches an HMAC-signed per-user Bridge Token from `/api/bridge-token` using Firebase ID Auth.
 */
export async function fetchUserBridgeToken(): Promise<{ userId: string; bridgeToken: string } | null> {
  if (!auth.currentUser) return null;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const res = await apiFetch('/api/bridge-token', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.success && data.bridgeToken && data.userId) {
      return { userId: String(data.userId), bridgeToken: String(data.bridgeToken) };
    }
  } catch {
    // ignore offline errors
  }
  return null;
}

/**
 * Reconciles active lockouts stored in Firestore `user_locks/{uid}` back onto `/api/lock-status`
 * after cold starts or server restarts.
 */
export async function reconcileCloudLockToServer(): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const uid = auth.currentUser.uid;
  try {
    const snap = await getDoc(doc(db, 'user_locks', uid));
    if (!snap.exists()) return;
    const data = snap.data() as { locked?: boolean; unlockAt?: number; reason?: string };
    if (data?.locked && typeof data.unlockAt === 'number' && data.unlockAt > Date.now()) {
      const remainingMin = Math.max(1, Math.ceil((data.unlockAt - Date.now()) / 60000));
      const idToken = await auth.currentUser.getIdToken();
      await apiFetch('/api/lock-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          userId: uid,
          locked: true,
          minutes: remainingMin,
          reason: data.reason || 'Behavioral safety cooldown active',
        }),
      }).catch(() => {});
    }
  } catch {
    // ignore offline errors
  }
}

