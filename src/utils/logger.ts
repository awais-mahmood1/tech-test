import { env } from './env';


const LEVELS = { silent: 0, info: 1, debug: 2 } as const;

function enabled(level: keyof typeof LEVELS): boolean {
  return LEVELS[env.logLevel] >= LEVELS[level];
}

export const logger = {
  info(message: string, meta?: unknown): void {
    if (!enabled('info')) return;
    // eslint-disable-next-line no-console
    console.log(`[INFO] ${message}`, meta !== undefined ? meta : '');
  },

  debug(message: string, meta?: unknown): void {
    if (!enabled('debug')) return;
    // eslint-disable-next-line no-console
    console.log(`[DEBUG] ${message}`, meta !== undefined ? meta : '');
  },

  warn(message: string, meta?: unknown): void {
    if (!enabled('info')) return;
    // eslint-disable-next-line no-console
    console.warn(`[WARN] ${message}`, meta !== undefined ? meta : '');
  },
};
