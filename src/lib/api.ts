/**
 * API Utility for resolving backend routes and attaching authenticated headers.
 */
import { Capacitor } from '@capacitor/core';
import { auth } from './firebase';

const DEFAULT_PUBLIC_BACKEND_URL =
  'https://ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325.europe-west2.run.app';

function isNativeAppOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // Fallback to protocol heuristic outside Capacitor runtime
  }
  const proto = window.location?.protocol || '';
  return proto === 'capacitor:' || proto === 'ionic:' || proto === 'file:';
}

const PUBLIC_GET_TELEMETRY_PREFIXES = [
  '/api/macro-terminal-feed',
  '/api/bls-latest-feed',
  '/api/historical-ohlcv',
  '/api/market-sentiment',
  '/api/live-market-prices',
  '/api/kronos-bridge-status',
];

const PUBLIC_POST_AI_PREFIXES = [
  '/api/gemini/',
  '/api/critique',
  '/api/daily-summary',
  '/api/analyze-trading-plan',
  '/api/behavioral-diagnostics',
  '/api/macro-live-web-sync',
  '/api/macro-event-analyze',
  '/api/kronos-forecast',
  '/api/kronos-audit-risk',
];

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  const metaEnv = (import.meta as any).env || {};
  const configuredBackend = String(metaEnv.VITE_API_BASE_URL || metaEnv.VITE_APP_URL || '').trim();

  if (configuredBackend) {
    const normalizedBase = configuredBackend.endsWith('/')
      ? configuredBackend.slice(0, -1)
      : configuredBackend;
    return `${normalizedBase}${cleanPath}`;
  }

  if (isNativeAppOrigin()) {
    return `${DEFAULT_PUBLIC_BACKEND_URL}${cleanPath}`;
  }

  return cleanPath;
}

/**
 * Returns request headers with Firebase Bearer token if signed in.
 */
export async function getAuthHeaders(
  extraHeaders: Record<string, string> = {}
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extraHeaders };
  try {
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
  } catch {
    // Non-fatal: proceed without Bearer token in guest/offline sessions
  }
  return headers;
}

/**
 * Wrapper around fetch that automatically resolves the API URL, injects auth headers,
 * and falls back to the hosted backend for stateless telemetry & AI routes on static hosts.
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = getApiUrl(cleanPath);
  const baseHeaders = (options.headers as Record<string, string>) || {};
  const headers = await getAuthHeaders(baseHeaders);
  const method = (options.method || 'GET').toUpperCase();
  const isPublicFallbackEligible =
    (method === 'GET' && PUBLIC_GET_TELEMETRY_PREFIXES.some((p) => cleanPath.startsWith(p))) ||
    (method === 'POST' && PUBLIC_POST_AI_PREFIXES.some((p) => cleanPath.startsWith(p)));

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const contentType = res.headers.get('content-type') || '';
    const isHtmlRewrite = contentType.includes('text/html');
    const shouldFallback =
      isPublicFallbackEligible &&
      !url.startsWith(DEFAULT_PUBLIC_BACKEND_URL) &&
      (res.status === 404 || isHtmlRewrite);

    if (!shouldFallback) {
      return res;
    }
  } catch (err) {
    if (!isPublicFallbackEligible || url.startsWith(DEFAULT_PUBLIC_BACKEND_URL)) {
      throw err;
    }
  }

  // Fallback for static deployments where /api/* rewrites to index.html or isn't mounted
  return fetch(`${DEFAULT_PUBLIC_BACKEND_URL}${cleanPath}`, {
    ...options,
    headers,
  });
}

