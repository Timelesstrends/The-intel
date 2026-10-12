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

  // 1. Check for Capacitor native or local WebView environment
  const isCapacitor = 
    typeof window !== 'undefined' &&
    (window.location.href.startsWith('capacitor://') ||
     window.location.href.startsWith('file:') ||
     (window.location.href.includes('localhost') && !window.location.port));

  // 2. Identify if running on external deployment (such as *.vercel.app, *.pages.dev, etc.)
  // If hosted on Vercel as a static Vite SPA, relative /api/* requests return 404 or index.html unless directed to the Cloud Run backend.
  const isExternalHost =
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('run.app') &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('127.0.0.1');

  const metaEnv = (import.meta as any).env || {};
  const configuredBackend = metaEnv.VITE_API_BASE_URL || metaEnv.VITE_APP_URL;

  // Cloud Run production backend default
  const defaultCloudRunUrl = 'https://ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325.europe-west2.run.app';

  if (isCapacitor || isExternalHost || configuredBackend) {
    const baseUrl = configuredBackend || defaultCloudRunUrl;
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    return `${normalizedBase}${cleanPath}`;
  }

  // Under sandbox / local server running on Cloud Run or localhost:3000, use relative paths directly
  return cleanPath;
}
