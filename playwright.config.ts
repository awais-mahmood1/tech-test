import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

export const STORAGE_STATE = path.join(__dirname, '.auth/standard-user.json');

export default defineConfig({
  testDir: './tests',

  /* Fail the build if a `test.only` is committed by accident. */
  forbidOnly: !!process.env.CI,

  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,

  /* Retry once in CI only. Locally a flaky test should be visibly flaky. */
  retries: process.env.CI ? 1 : 0,

  timeout: 60_000,
  expect: { timeout: 10_000 },

  /* 2.3 Reporting: HTML report for humans, list for the console, JUnit for CI. */
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    testIdAttribute: 'data-test',
    actionTimeout: 15_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL ?? 'https://petstore3.swagger.io/api/v3/',
        extraHTTPHeaders: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      },
    },

    {
      name: 'setup',
      testDir: './tests/ui',
      testMatch: /.*\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
      },
    },

    {
      name: 'ui',
      testDir: './tests/ui',
      testIgnore: /.*\.setup\.ts/,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
        storageState: STORAGE_STATE,
      },
    },
  ],
});
