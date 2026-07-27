import * as dotenv from 'dotenv';

dotenv.config();


function required(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(
      `Missing required environment variable "${key}". ` +
        `Copy .env.example to .env, or export it before running the suite.`,
    );
  }
  return value;
}

function numeric(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable "${key}" must be numeric, received "${raw}".`);
  }
  return parsed;
}

export const env = {
  api: {
    baseUrl: required('API_BASE_URL', 'https://petstore3.swagger.io/api/v3/'),
    timeoutMs: numeric('API_TIMEOUT_MS', 30_000),
  },
  ui: {
    baseUrl: required('UI_BASE_URL', 'https://www.saucedemo.com'),
    password: required('UI_PASSWORD', 'secret_sauce'),
    users: {
      standard: required('STANDARD_USER', 'standard_user'),
      lockedOut: required('LOCKED_OUT_USER', 'locked_out_user'),
      problem: required('PROBLEM_USER', 'problem_user'),
      performanceGlitch: required('PERFORMANCE_GLITCH_USER', 'performance_glitch_user'),
    },
  },
  logLevel: (process.env.LOG_LEVEL ?? 'info') as 'silent' | 'info' | 'debug',
} as const;
