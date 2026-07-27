export interface CheckoutDetails {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export const validCheckoutDetails: CheckoutDetails = {
  firstName: 'Awais',
  lastName: 'Tester',
  postalCode: 'BD3 9SW',
};

export const invalidCheckoutDetails = [
  {
    scenario: 'missing first name',
    details: { firstName: '', lastName: 'Tester', postalCode: 'BD3 9SW' },
    expectedError: 'First Name is required',
  },
  {
    scenario: 'missing last name',
    details: { firstName: 'Awais', lastName: '', postalCode: 'BD3 9SW' },
    expectedError: 'Last Name is required',
  },
  {
    scenario: 'missing postal code',
    details: { firstName: 'Awais', lastName: 'Tester', postalCode: '' },
    expectedError: 'Postal Code is required',
  },
] as const;

/** Boundary and encoding inputs the form is not expected to reject. */
export const edgeCaseCheckoutDetails: CheckoutDetails[] = [
  { firstName: "O'Brien-Smith", lastName: 'de la Cruz', postalCode: 'SW1A 1AA' },
  { firstName: 'Ünïcødé', lastName: '名前', postalCode: '12345-6789' },
  { firstName: 'A'.repeat(256), lastName: 'B'.repeat(256), postalCode: '9'.repeat(50) },
];
