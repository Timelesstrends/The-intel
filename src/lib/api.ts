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
    window.location.href.startsWith('capacitor://') ||
    window.location.href.startsWith('file:') ||
    (window.location.href.includes('localhost') && !window.location.port); // Standard mobile emulation

  if (isCapacitor) {
    // 2. Identify production endpoint.
    // Automatically falls back to the live Cloud Run URL if VITE_API_BASE_URL is not manually set.
    const metaEnv = (import.meta as any).env || {};
    const baseUrl =
      metaEnv.VITE_API_BASE_URL ||
      metaEnv.VITE_APP_URL ||
      'https://ais-pre-biq3s4l6d6hunjpyx6ligd-944867014325.europe-west2.run.app';

    // Trim trailing slash on baseUrl
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    return `${normalizedBase}${cleanPath}`;
  }

  // Under normal web running inside standard browser, use relative paths directly
  return cleanPath;
}
