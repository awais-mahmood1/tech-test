import { env } from '../src/utils/env';

export interface TestUser {
  readonly username: string;
  readonly password: string;
  /** What makes this account interesting from a testing point of view. */
  readonly behaviour: string;
}

/**
 * SauceDemo's published test accounts. Each triggers a genuinely different
 * server-side behaviour, which is why they are modelled explicitly rather than
 * hard-coded as username strings in a spec.
 *
 * `problem` and `performanceGlitch` are not used by the current suite - they
 * are the targets of backlog items in TEST_DESIGN.md, and are documented here
 * so the reasoning is captured alongside the data.
 */
export const users = {
  standard: {
    username: env.ui.users.standard,
    password: env.ui.password,
    behaviour: 'Baseline. Everything works as specified.',
  },

  lockedOut: {
    username: env.ui.users.lockedOut,
    password: env.ui.password,
    behaviour: 'Valid credentials, but the account is disabled. Login is rejected.',
  },

  problem: {
    username: env.ui.users.problem,
    password: env.ui.password,
    behaviour:
      'Authenticates, then renders broken images and fails to submit some form fields. ' +
      'Useful for proving assertions are real rather than passing on any rendered page.',
  },

  performanceGlitch: {
    username: env.ui.users.performanceGlitch,
    password: env.ui.password,
    behaviour:
      'Authenticates with a deliberate multi-second delay. Exercises the framework ' +
      'auto-waiting rather than fixed sleeps.',
  },
} as const satisfies Record<string, TestUser>;

/**
 * Invalid credential permutations, kept as data so the negative login spec is
 * a single data-driven loop rather than three near-identical test blocks.
 *
 * Three scenarios covering two distinct mechanisms: server-side authentication
 * failure, and client-side required-field validation. Further permutations
 * (unknown username, whitespace-padded input, both fields empty) exercise the
 * same two code paths, so they are listed in TEST_DESIGN.md §4 rather than
 * automated - they would add runtime without adding information.
 */
export const invalidCredentials = [
  {
    scenario: 'wrong password for a valid user',
    username: env.ui.users.standard,
    password: 'wrong_password',
    expectedError: 'Username and password do not match any user in this service',
  },
  {
    scenario: 'empty username',
    username: '',
    password: env.ui.password,
    expectedError: 'Username is required',
  },
  {
    scenario: 'empty password',
    username: env.ui.users.standard,
    password: '',
    expectedError: 'Password is required',
  },
] as const;