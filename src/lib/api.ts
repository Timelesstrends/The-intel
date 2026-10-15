/**
 * API Utility for resolving backend routes on different platforms.
 * 
 * When deploying TradeMind to Capacitor (Android/iOS), the frontend operates 
 * under a local schema (e.g. `capacitor://localhost` or `file:///`).
 * Relative requests like fetch('/api/...') will fail because there is no 
 * local web server. This utility dynamically redirects mobile sessions 
 * to your hosted production Cloud Run or custom backend.
 */

export function getApiUrl(path: string): string {
  // Ensure path starts with a leading slash
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // Check for Capacitor native environment
  const isCapacitor = 
    typeof window !== 'undefined' &&
    (window.location.href.startsWith('capacitor://') ||
     window.location.href.startsWith('file:') ||
     (window.location.href.includes('localhost') && !window.location.port));

  const metaEnv = (import.meta as any).env || {};
  const configuredBackend = metaEnv.VITE_API_BASE_URL || metaEnv.VITE_APP_URL;

  if (configuredBackend) {
    const normalizedBase = configuredBackend.endsWith('/') ? configuredBackend.slice(0, -1) : configuredBackend;
    return `${normalizedBase}${cleanPath}`;
  }

  // When deployed to Vercel, Netlify, localhost, or sandbox, relative paths allow same-origin routing
  return cleanPath;
}
