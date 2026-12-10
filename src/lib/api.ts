/**
 * API Utility for resolving backend routes and attaching authenticated headers.
 */
import { Capacitor } from '@capacitor/core';
import { auth } from './firebase';

const DEFAULT_PUBLIC_BACKEND_URL = 'https://the-intel-chi.vercel.app';

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isAiStudioProxyUrl(urlStr: string): boolean {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return (host.startsWith('ais-dev-') || host.startsWith('ais-pre-')) && host.endsWith('.run.app');
  } catch {
    return false;
  }
}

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

function isFullStackSameOriginHost(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  if (isNativeAppOrigin()) return false;
  const host = (window.location.hostname || '').toLowerCase();
  if (!host) return false;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.vercel.app')
  );
}

const PUBLIC_GET_TELEMETRY_PREFIXES = [
  '/api/macro-terminal-feed',
  '/api/bls-latest-feed',
  '/api/historical-ohlcv',
  '/api/market-sentiment',
  '/api/live-market-prices',
];

const PUBLIC_POST_AI_PREFIXES = [
  '/api/gemini/',
  '/api/critique',
  '/api/daily-summary',
  '/api/analyze-trading-plan',
  '/api/behavioral-diagnostics',
  '/api/macro-live-web-sync',
  '/api/macro-event-analyze',
];

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  const metaEnv = (import.meta as any).env || {};
  const rawConfigured = String(metaEnv.VITE_API_BASE_URL || metaEnv.VITE_APP_URL || '');
  const configuredBackend = stripSurroundingQuotes(rawConfigured);

  if (configuredBackend) {
    const normalizedBase = configuredBackend.endsWith('/')
      ? configuredBackend.slice(0, -1)
      : configuredBackend;

    if (typeof window !== 'undefined' && window.location) {
      const currentOrigin = window.location.origin;
      const currentHost = (window.location.hostname || '').toLowerCase();
      // Same-origin deployment should use relative /api/* routes directly
      if (normalizedBase === currentOrigin) {
        return cleanPath;
      }
      // On full-stack deployments (Vercel or AI Studio), ignore stale AI Studio proxy URLs
      if (
        (currentHost.endsWith('.vercel.app') || currentHost.endsWith('.run.app')) &&
        isAiStudioProxyUrl(normalizedBase)
      ) {
        return cleanPath;
      }
    }

    if (isNativeAppOrigin() && isAiStudioProxyUrl(normalizedBase)) {
      return `${DEFAULT_PUBLIC_BACKEND_URL}${cleanPath}`;
    }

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
 * retries transient mobile drops, and falls back to the public Vercel backend only on static hosts.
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
  const sameOriginFullStack = !url.startsWith('http') && isFullStackSameOriginHost();

  const fetchWithTransientRetry = async (targetUrl: string): Promise<Response> => {
    const retryDelays = [450, 900];
    let lastError: any = null;
    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        const res = await fetch(targetUrl, {
          ...options,
          headers,
        });
        const contentType = res.headers.get('content-type') || '';
        const isTransientGatewayHtml =
          sameOriginFullStack &&
          (res.status === 502 || res.status === 503 || res.status === 504) &&
          !contentType.includes('application/json');
        if (isTransientGatewayHtml && attempt < retryDelays.length && !options.signal?.aborted) {
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
          continue;
        }
        return res;
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || '');
        const isNetworkDrop =
          err?.name === 'TypeError' || /failed to fetch|networkerror|load failed/i.test(msg);
        if (!isNetworkDrop || options.signal?.aborted || attempt >= retryDelays.length) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
      }
    }
    throw lastError;
  };

  try {
    const res = await fetchWithTransientRetry(url);

    const contentType = res.headers.get('content-type') || '';
    const isHtmlRewrite = contentType.includes('text/html');
    const shouldFallback =
      !sameOriginFullStack &&
      isPublicFallbackEligible &&
      !url.startsWith(DEFAULT_PUBLIC_BACKEND_URL) &&
      (res.status === 404 || isHtmlRewrite);

    if (!shouldFallback) {
      return res;
    }
  } catch (err: any) {
    if (isAiStudioProxyUrl(url) && typeof window !== 'undefined' && !window.location.hostname.endsWith('.run.app')) {
      throw new Error(
        'VITE_API_BASE_URL points to an AI Studio proxy URL that requires AI Studio login cookies. Set VITE_API_BASE_URL to your public Vercel backend URL (e.g. https://the-intel-chi.vercel.app), or leave it blank on Vercel itself.'
      );
    }
    if (sameOriginFullStack || !isPublicFallbackEligible || url.startsWith(DEFAULT_PUBLIC_BACKEND_URL)) {
      if (err?.message === 'Failed to fetch' || err?.name === 'TypeError') {
        throw new Error(
          `Connection to ${cleanPath} was interrupted (mobile signal or upstream timeout). Please tap Retry.`
        );
      }
      throw err;
    }
  }

  // Fallback for static/SPA deployments (e.g., Cloudflare Pages) where /api/* rewrites to index.html
  try {
    return await fetchWithTransientRetry(`${DEFAULT_PUBLIC_BACKEND_URL}${cleanPath}`);
  } catch (fallbackErr: any) {
    if (fallbackErr?.message === 'Failed to fetch' || fallbackErr?.name === 'TypeError') {
      throw new Error(
        `Unable to reach backend service (${cleanPath}). Please verify network connectivity and retry.`
      );
    }
    throw fallbackErr;
  }
}


