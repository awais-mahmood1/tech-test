import { Locator, Page, expect } from '@playwright/test';
import { BasePage } from './base.page';
import { HeaderComponent } from '../components/header.component';
import { CheckoutDetails } from '../../../data/checkout';

export class CheckoutPage extends BasePage {
  protected readonly path = '/checkout-step-one.html';

  readonly header: HeaderComponent;

  // Step one: customer information
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  // Step two: order summary
  readonly summaryItems: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  // Complete
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly backHomeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);

    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.errorMessage = page.getByTestId('error');

    this.summaryItems = page.locator('.cart_item');
    this.subtotalLabel = page.locator('.summary_subtotal_label');
    this.taxLabel = page.locator('.summary_tax_label');
    this.totalLabel = page.locator('.summary_total_label');
    this.finishButton = page.getByTestId('finish');

    this.completeHeader = page.locator('.complete-header');
    this.completeText = page.locator('.complete-text');
    this.backHomeButton = page.getByTestId('back-to-products');
  }

  //step one

  async fillCustomerDetails(details: CheckoutDetails): Promise<void> {
    await this.firstNameInput.fill(details.firstName);
    await this.lastNameInput.fill(details.lastName);
    await this.postalCodeInput.fill(details.postalCode);
  }

  //Fill and submit. No success assertion - negative tests reuse this.
  async submitCustomerDetails(details: CheckoutDetails): Promise<void> {
    await this.fillCustomerDetails(details);
    await this.continueButton.click();
  }

  async expectValidationError(expected: string | RegExp): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(expected);
  }

  //step two

  async subtotal(): Promise<number> {
    return this.parsePrice((await this.subtotalLabel.textContent()) ?? '');
  }

  async tax(): Promise<number> {
    return this.parsePrice((await this.taxLabel.textContent()) ?? '');
  }

  async total(): Promise<number> {
    return this.parsePrice((await this.totalLabel.textContent()) ?? '');
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  // Reusable financial assertion
  async expectTotals(expected: {
    subtotal: number;
    tax: number;
    total: number;
  }): Promise<void> {
    expect(await this.subtotal(), 'item subtotal').toBeCloseTo(expected.subtotal, 2);
    expect(await this.tax(), 'sales tax').toBeCloseTo(expected.tax, 2);
    expect(await this.total(), 'order total').toBeCloseTo(expected.total, 2);
  }

  //complete

  async expectOrderComplete(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-complete/);
    await expect(this.completeHeader).toBeVisible();
    await expect(this.completeHeader).toHaveText(/Thank you for your order/i);
  }

  async backToProducts(): Promise<void> {
    await this.backHomeButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }
}
