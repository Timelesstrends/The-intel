import { createApp } from '../server';

let cachedApp: ReturnType<typeof createApp>['app'] | null = null;

export default function handler(req: any, res: any) {
  if (!cachedApp) {
    cachedApp = createApp().app;
  }
  return cachedApp(req, res);
}
