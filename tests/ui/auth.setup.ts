import { test as setup, expect } from '../../src/fixtures/index';
import { users } from '../../data/users';
import { STORAGE_STATE } from '../../playwright.config';

setup('authenticate as the standard user', async ({ page, loginPage }) => {
  await loginPage.goto();
  await loginPage.loginAs(users.standard);

  await expect(page).toHaveURL(/inventory\.html/);
  await expect(page.locator('.title')).toHaveText('Products');

  await page.context().storageState({ path: STORAGE_STATE });
});
