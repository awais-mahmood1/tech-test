import { mergeTests } from '@playwright/test';
import { apiTest } from './api.fixture';
import { uiTest } from './ui.fixture';

export const test = mergeTests(apiTest, uiTest);
export { expect } from '@playwright/test';
export type { ApiFixtures } from './api.fixture';
export type { UiFixtures } from './ui.fixture';
