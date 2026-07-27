import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './base.page';
import { HeaderComponent } from '../components/header.component';
import { Product } from '../../../data/products';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  protected readonly path = '/inventory.html';

  readonly header: HeaderComponent;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortDropdown: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.items = page.locator('.inventory_item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.sortDropdown = page.getByTestId('product-sort-container');
  }

  addToCartButton(product: Product): Locator {
    return this.page.getByTestId(`add-to-cart-${product.id}`);
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  async addToCart(product: Product): Promise<void> {
    await this.addToCartButton(product).click();
    
    await expect(this.removeButton(product)).toBeVisible();
  }

  async addAllToCart(items: Product[]): Promise<void> {
    for (const product of items) {
      await this.addToCart(product);
    }
  }

  async removeFromCart(product: Product): Promise<void> {
    await this.removeButton(product).click();
    await expect(this.addToCartButton(product)).toBeVisible();
  }

  async itemCount(): Promise<number> {
    return this.items.count();
  }

  async listedProductNames(): Promise<string[]> {
    return this.textsOf(this.itemNames);
  }

  async listedProductPrices(): Promise<number[]> {
    const raw = await this.textsOf(this.itemPrices);
    return raw.map((value) => this.parsePrice(value));
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption(option);
  }

  async openProductDetail(product: Product): Promise<void> {
    await this.itemNames.filter({ hasText: product.name }).first().click();
  }


  async productImageSources(): Promise<string[]> {
    return this.page.locator('.inventory_item_img img').evaluateAll((images) =>
      images.map((image) => (image as HTMLImageElement).getAttribute('src') ?? ''),
    );
  }
}
