/**
 * API Utility for resolving backend routes and attaching authenticated headers.
 */
import { auth } from './firebase';

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  const metaEnv = (import.meta as any).env || {};
  const configuredBackend = metaEnv.VITE_API_BASE_URL || metaEnv.VITE_APP_URL;

  if (configuredBackend) {
    const normalizedBase = configuredBackend.endsWith('/')
      ? configuredBackend.slice(0, -1)
      : configuredBackend;
    return `${normalizedBase}${cleanPath}`;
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
 * Wrapper around fetch that automatically resolves the API URL and injects auth headers.
 */
export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = getApiUrl(path);
  const baseHeaders = (options.headers as Record<string, string>) || {};
  const headers = await getAuthHeaders(baseHeaders);
  return fetch(url, {
    ...options,
    headers,
  });
}
