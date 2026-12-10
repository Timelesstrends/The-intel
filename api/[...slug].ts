import { createApp } from './_server.mjs';

let cachedApp: ReturnType<typeof createApp>['app'] | null = null;

function applyCorsFallback(req: any, res: any) {
  const origin = req?.headers?.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Cache-Control, Pragma, Expires, Accept'
  );
}

export default function handler(req: any, res: any) {
  try {
    if (!cachedApp) {
      cachedApp = createApp().app;
    }
    if (req.url && !req.url.startsWith('/api')) {
      req.url = `/api${req.url.startsWith('/') ? req.url : `/${req.url}`}`;
    }
    return cachedApp(req, res);
  } catch (err: any) {
    console.error('[Vercel Serverless Entry Error]', err);
    applyCorsFallback(req, res);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: err?.message || 'Serverless backend failed to initialize.',
          code: 'SERVERLESS_INIT_FAILED',
        })
      );
    }
  }
}
