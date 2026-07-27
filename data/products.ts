/**
 * Known SauceDemo inventory. The catalogue is static, which makes it safe to
 * assert against - and gives the checkout test a deterministic expected total
 * instead of scraping the number it is meant to be verifying.
 */

export interface Product {
  /** The suffix used in SauceDemo's data-test attributes, e.g. add-to-cart-<id>. */
  readonly id: string;
  readonly name: string;
  readonly price: number;
}

export const products = {
  backpack: {
    id: 'sauce-labs-backpack',
    name: 'Sauce Labs Backpack',
    price: 29.99,
  },
  bikeLight: {
    id: 'sauce-labs-bike-light',
    name: 'Sauce Labs Bike Light',
    price: 9.99,
  },
  boltTShirt: {
    id: 'sauce-labs-bolt-t-shirt',
    name: 'Sauce Labs Bolt T-Shirt',
    price: 15.99,
  },
  fleeceJacket: {
    id: 'sauce-labs-fleece-jacket',
    name: 'Sauce Labs Fleece Jacket',
    price: 49.99,
  },
  onesie: {
    id: 'sauce-labs-onesie',
    name: 'Sauce Labs Onesie',
    price: 7.99,
  },
  redTShirt: {
    id: 'test.allthethings()-t-shirt-(red)',
    name: 'Test.allTheThings() T-Shirt (Red)',
    price: 15.99,
  },
} as const satisfies Record<string, Product>;

export const SALES_TAX_RATE = 0.08;

/** Expected subtotal for a given basket. */
export function expectedSubtotal(items: Product[]): number {
  return round(items.reduce((sum, item) => sum + item.price, 0));
}

/** SauceDemo applies 8% tax, rounded to two decimal places. */
export function expectedTax(subtotal: number): number {
  return round(subtotal * SALES_TAX_RATE);
}

export function expectedTotal(subtotal: number): number {
  return round(subtotal + expectedTax(subtotal));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
