import { Locator, Page, expect } from '@playwright/test';

export abstract class BasePage {
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`${escapeRegExp(this.path)}$`));
  }

  get currentUrl(): string {
    return this.page.url();
  }

  async title(): Promise<string> {
    return this.page.title();
  }

  protected async textsOf(locator: Locator): Promise<string[]> {
    const texts = await locator.allTextContents();
    return texts.map((text) => text.trim());
  }

  protected parsePrice(raw: string): number {
    const numeric = raw.replace(/[^0-9.]/g, '');
    const parsed = Number(numeric);
    if (Number.isNaN(parsed)) {
      throw new Error(`Could not parse a price from "${raw}"`);
    }
    return parsed;
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
