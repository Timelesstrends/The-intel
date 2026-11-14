import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { MacroNewsEvent } from '../data/macroProtocolData';

/**
 * Parses event release date ("YYYY-MM-DD") and time ("08:30 EDT" / "08:30 EST" / "14:00 EST")
 * into a UTC Epoch timestamp in milliseconds.
 */
export function parseEventReleaseTimestamp(dateStr: string, timeStr?: string): number | null {
  if (!dateStr || dateStr.length < 10) return null;
  const cleanDate = dateStr.slice(0, 10);
  const rawTime = (timeStr || '08:30 EDT').trim().toUpperCase();
  const match = rawTime.match(/(\d{1,2}):(\d{2})/);
  const hh = match ? String(parseInt(match[1], 10)).padStart(2, '0') : '08';
  const mm = match ? match[2] : '30';

  // November-March is EST (-05:00), rest of year EDT (-04:00)
  const monthNum = parseInt(cleanDate.slice(5, 7), 10);
  const isEst = rawTime.includes('EST') || monthNum === 11 || monthNum === 12 || monthNum <= 2;
  const offset = rawTime.includes('UTC') || rawTime.includes('GMT') ? 'Z' : isEst ? '-05:00' : '-04:00';

  const ts = Date.parse(`${cleanDate}T${hh}:${mm}:00${offset}`);
  return Number.isFinite(ts) ? ts : null;
}

export interface NextCriticalCountdown {
  event: MacroNewsEvent;
  targetMs: number;
  remainingMs: number;
  formattedCountdown: string;
  isWithinAlertWindow: boolean;
  isWithinLockWindow: boolean;
}

export function getNextCriticalCountdown(
  events: MacroNewsEvent[],
  nowMs: number,
  leadMinutes = 15
): NextCriticalCountdown | null {
  const candidates = events
    .filter((ev) => ev.status === 'UPCOMING' && (ev.importance === 'Critical' || ev.importance === 'High'))
    .map((ev) => {
      const targetMs = parseEventReleaseTimestamp(ev.date, ev.releaseTime);
      return targetMs ? { ev, targetMs } : null;
    })
    .filter((item): item is { ev: MacroNewsEvent; targetMs: number } => item !== null && item.targetMs > nowMs - 60000)
    .sort((a, b) => a.targetMs - b.targetMs);

  if (candidates.length === 0) return null;

  // Prefer Critical if within 7 days, otherwise nearest
  const nearestCritical = candidates.find(
    (c) => c.ev.importance === 'Critical' && c.targetMs - nowMs <= 7 * 86400 * 1000
  );
  const picked = nearestCritical || candidates[0];
  const remainingMs = Math.max(0, picked.targetMs - nowMs);

  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const formattedCountdown =
    days > 0
      ? `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`
      : `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    event: picked.ev,
    targetMs: picked.targetMs,
    remainingMs,
    formattedCountdown,
    isWithinAlertWindow: remainingMs > 0 && remainingMs <= leadMinutes * 60 * 1000,
    isWithinLockWindow: remainingMs > 0 && remainingMs <= 5 * 60 * 1000,
  };
}

export async function requestPreEventNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.requestPermissions();
      return perm.display === 'granted';
    } catch {
      return false;
    }
  }
  if ('Notification' in window) {
    if (Notification.permission === 'granted') return true;
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  return false;
}

export async function dispatchPreEventNotification(
  title: string,
  body: string
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: Math.floor(Date.now() % 2147483647),
            schedule: { at: new Date(Date.now() + 500) },
          },
        ],
      });
      return;
    } catch {
      // Fall back to web notification
    }
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: 'the-intel-catalyst-alert',
      });
    } catch {
      // ignore sandbox errors
    }
  }
}
