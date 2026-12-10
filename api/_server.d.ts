import type { Express } from 'express';

export declare function createApp(): {
  app: Express;
  PORT: number;
  HOST: string;
  warmCalendarCache: () => Promise<any>;
  refreshCalendarCache: () => Promise<any>;
};

export declare function startServer(): Promise<void>;
