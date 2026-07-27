import { test, expect } from '../../src/fixtures/index';
import { products, expectedSubtotal, expectedTax, expectedTotal } from '../../data/products';
import { validCheckoutDetails, invalidCheckoutDetails } from '../../data/checkout';

test.beforeEach(async ({ inventoryPage }) => {
  await inventoryPage.goto();
  await inventoryPage.header.resetAppState();
});

test.describe('Checkout', { tag: ['@ui', '@checkout'] }, () => {
  const basket = [products.backpack, products.bikeLight];

  test('completes an order and charges the correct total', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
  }) => {
    await test.step('add items to the cart', async () => {
      await inventoryPage.addAllToCart(basket);
      expect(await inventoryPage.header.cartCount()).toBe(basket.length);
    });

    await test.step('the cart reflects exactly what was added', async () => {
      await inventoryPage.header.openCart();
      await cartPage.expectContainsExactly(basket);
    });

    await test.step('submit customer details', async () => {
      await cartPage.proceedToCheckout();
      await checkoutPage.submitCustomerDetails(validCheckoutDetails);
      await expect(checkoutPage.finishButton).toBeVisible();
    });

    await test.step('the order summary totals are calculated correctly', async () => {
      const subtotal = expectedSubtotal([...basket]);
      await checkoutPage.expectTotals({
        subtotal,
        tax: expectedTax(subtotal),
        total: expectedTotal(subtotal),
      });
    });

    await test.step('finishing the order shows confirmation', async () => {
      await checkoutPage.finish();
      await checkoutPage.expectOrderComplete();
    });

    await test.step('the cart is emptied after a completed order', async () => {
      expect(await checkoutPage.header.cartCount()).toBe(0);
    });
  });

  for (const { scenario, details, expectedError } of invalidCheckoutDetails) {
    test(`blocks checkout with ${scenario}`, async ({
      inventoryPage,
      cartPage,
      checkoutPage,
    }) => {
      await inventoryPage.addToCart(products.backpack);
      await inventoryPage.header.openCart();
      await cartPage.proceedToCheckout();

      await checkoutPage.submitCustomerDetails(details);

      await checkoutPage.expectValidationError(expectedError);
      await expect(checkoutPage.finishButton).toHaveCount(0);
    });
  }

  test('allows checkout to proceed with an empty cart', async ({ cartPage, checkoutPage }) => {
    await cartPage.goto();
    await cartPage.expectEmpty();
    await cartPage.proceedToCheckout();
    await checkoutPage.submitCustomerDetails(validCheckoutDetails);
    await checkoutPage.finish();
    await checkoutPage.expectOrderComplete();
  });
});

test.describe('Cart state', { tag: ['@ui', '@cart'] }, () => {
  test('cart contents survive a page reload', async ({ page, inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(products.onesie);

    await page.reload();
    expect(await inventoryPage.header.cartCount()).toBe(1);
    await inventoryPage.header.openCart();
    await cartPage.expectContainsExactly([products.onesie]);
  });

  test('removing an item updates both the cart and the badge', async ({
    inventoryPage,
    cartPage,
  }) => {
    await inventoryPage.addAllToCart([products.backpack, products.bikeLight]);
    await inventoryPage.header.openCart();

    await cartPage.removeItem(products.backpack);

    await cartPage.expectContainsExactly([products.bikeLight]);
    expect(await cartPage.header.cartCount()).toBe(1);
  });
});