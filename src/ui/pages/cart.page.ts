import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './base.page';
import { HeaderComponent } from '../components/header.component';
import { Product } from '../../../data/products';

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';

  readonly header: HeaderComponent;
  readonly cartItems: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly itemQuantities: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.cartItems = page.locator('.cart_item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.itemQuantities = page.locator('.cart_quantity');
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  async itemCount(): Promise<number> {
    return this.cartItems.count();
  }

  async listedProductNames(): Promise<string[]> {
    return this.textsOf(this.itemNames);
  }

  async listedProductPrices(): Promise<number[]> {
    const raw = await this.textsOf(this.itemPrices);
    return raw.map((value) => this.parsePrice(value));
  }

  async removeItem(product: Product): Promise<void> {
    await this.removeButton(product).click();
    await expect(this.removeButton(product)).toHaveCount(0);
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingButton.click();
  }

  /** Reusable assertion: the cart contains exactly these products, no more. */
  async expectContainsExactly(expected: Product[]): Promise<void> {
    await expect(this.cartItems).toHaveCount(expected.length);
    const names = await this.listedProductNames();
    expect(names.sort()).toEqual(expected.map((product) => product.name).sort());
  }

  async expectEmpty(): Promise<void> {
    await expect(this.cartItems).toHaveCount(0);
  }
}
