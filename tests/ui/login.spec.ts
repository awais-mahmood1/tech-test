import { test, expect } from '../../src/fixtures/index';
import { invalidCredentials, users } from '../../data/users';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', { tag: ['@ui', '@auth'] }, () => {
  test('rejects invalid credentials and keeps the user on the login page', async ({
    loginPage,
  }) => {
    await loginPage.goto();
    await loginPage.login('invalid_user', 'invalid_password');

    await loginPage.expectErrorMessage(/do not match any user/i);
    await loginPage.expectStillOnLoginPage();
    await loginPage.expectInputsFlaggedAsInvalid();
  });

  for (const credentials of invalidCredentials) {
    test(`shows the correct error for ${credentials.scenario}`, async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.login(credentials.username, credentials.password);

      await loginPage.expectErrorMessage(credentials.expectedError);
      await loginPage.expectStillOnLoginPage();
    });
  }

  test('blocks a locked-out account despite correct credentials', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.loginAs(users.lockedOut);
    await loginPage.expectErrorMessage(/locked out/i);
    await loginPage.expectStillOnLoginPage();
  });

  test('protected routes are not reachable without a session', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');
    await expect(page).not.toHaveURL(/inventory\.html$/);
    await loginPage.expectErrorMessage(/you can only access/i);
  });
});