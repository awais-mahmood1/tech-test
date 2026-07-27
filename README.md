# SQE Technical Test — Test Automation Framework

A Playwright + TypeScript framework covering **API testing** against the
[Swagger Petstore](https://petstore.swagger.io/) and **UI testing** against
[SauceDemo](https://www.saucedemo.com/).

> **Read [TEST_DESIGN.md](./TEST_DESIGN.md) alongside this file.** This README
> covers *how to run* the suite. TEST_DESIGN.md covers *why the tests are the
> way they are* — scenario selection, the API-vs-UI layering rationale, the
> prioritised backlog of what I would automate next, and the defects found
> along the way.

---

## Quick start

```bash
git clone <this-repo>
cd sqe-technical-test

npm install                 # installs dependencies
npm run install:browsers    # downloads Chromium (~120 MB, one time)

npm test                    # runs everything: API + UI
npm run report              # opens the HTML report
```

That is the whole setup. No `.env` file is required — every configuration
value has a working default.

**Requirements:** Node.js 18 or newer, and outbound network access to
`petstore.swagger.io` and `www.saucedemo.com`.

---

## Running specific suites

| Command | What it does | Typical duration |
|---|---|---|
| `npm test` | Everything | ~1 min |
| `npm run test:api` | API only — **no browser is launched** | ~15 s |
| `npm run test:ui` | UI only (runs the auth setup first) | ~45 s |
| `npm run test:headed` | UI with a visible browser | — |
| `npm run test:debug` | Playwright Inspector, step through | — |
| `npm run typecheck` | TypeScript compile check, no tests run | ~3 s |

Filter by tag or name:

```bash
npx playwright test --grep @negative     # only negative-path tests
npx playwright test --grep @checkout     # only the checkout journey
npx playwright test --grep-invert @e2e   # skip the long lifecycle test
```

Available tags: `@api`, `@ui`, `@pet`, `@auth`, `@cart`, `@checkout`,
`@negative`, `@e2e`.

---

## Reporting

The brief asks for results in a clear, consumable format (§2.3). Three
reporters are configured, all produced from a single run:

1. **Console (`list`)** — live pass/fail as tests execute.
2. **HTML report** — `playwright-report/index.html`, opened with
   `npm run report`. This is the one to look at. It includes:
   - per-test timings and step-by-step breakdowns
   - **full request/response payloads attached to every API call**, so a
     failure can be diagnosed from the report alone without re-running
     anything locally
   - screenshots, video and a trace for any failed UI test
3. **JUnit XML** — `test-results/junit.xml`, for CI test-reporting plugins.

On CI the HTML report is uploaded as a build artifact — see
`.github/workflows/ci.yml`.

---

## Project structure

```
├── playwright.config.ts        Three projects: setup, api, ui
├── data/                       Test data, versioned with the code
│   ├── users.ts                SauceDemo accounts + invalid credential sets
│   ├── products.ts             Known catalogue + expected-total calculations
│   ├── checkout.ts             Valid, invalid and edge-case form data
│   └── pets.json               Static/malformed API payloads
│
├── src/                        FRAMEWORK CODE
│   ├── api/
│   │   ├── clients/
│   │   │   ├── base.client.ts  HTTP wrapper: timing, logging, report attach
│   │   │   └── pet.client.ts   One method per /pet endpoint
│   │   ├── models/
│   │   │   ├── pet.model.ts    Compile-time contract (TS interfaces)
│   │   │   └── schemas/        Runtime contract (zod)
│   │   └── builders/
│   │       └── pet.builder.ts  Fluent, valid-by-default payload builder
│   │
│   ├── ui/
│   │   ├── pages/              Page Object Models
│   │   └── components/         Shared UI components (header/cart badge)
│   │
│   ├── fixtures/               Dependency injection for specs
│   └── utils/                  Typed env config, logger
│
└── tests/                      TEST CODE
    ├── api/pet/                25 API tests
    └── ui/                     19 UI tests
```

The `src/` vs `tests/` split is deliberate: framework code and test code are
different things with different change rates, and mixing them is how test
suites become unmaintainable.

---

## Design principles applied

**Page Object Model, with components.** Every page has a class exposing
locators and intent-revealing methods. The header (cart badge, burger menu)
is a *component* composed into four page objects rather than duplicated —
a page *has* a header, it isn't *a* header.

**No assertions inside page objects.** Page objects act; specs assert. The
exception is a handful of explicitly-named reusable assertions
(`expectContainsExactly`, `expectTotals`) which exist because the same
multi-step check is genuinely needed in several specs.

**`getByTestId` throughout.** `testIdAttribute: 'data-test'` is set once in
the config, so the whole UI suite uses SauceDemo's own test hooks. There is
not one CSS-class or XPath selector tied to styling in the suite.

**Builders over fixture files for API data.** `new PetBuilder().withoutName()`
states the violation in the test; `pet-missing-name.json` makes the reader go
and open a file. IDs are time-seeded and unique so parallel workers never
collide on a shared public sandbox.

**Schema validation on every read.** Zod schemas parse the *entire* response
body, not just the two fields a given test asserts on. One line per test,
catching type drift across the whole payload.

**Fixtures instead of `beforeEach` boilerplate.** A spec declares what it
needs in its signature — `async ({ petClient, cartPage })` — and gets it
constructed, injected and torn down automatically.

**Authentication paid for once.** `tests/ui/auth.setup.ts` logs in via the
real form once and persists the session; every other UI spec starts already
authenticated. The login form itself is still fully tested in
`login.spec.ts`. This is the layering argument made concrete — see
TEST_DESIGN.md §2.

**Automatic cleanup.** The `registerPetForCleanup` fixture deletes created
pets after each test, pass or fail. Petstore is a shared, world-writable
sandbox; leaving records behind degrades it for everyone.

---

## Environment variables

All optional — defaults in `src/utils/env.ts` are used when unset. Copy
`.env.example` to `.env` to override.

| Variable | Default | Purpose |
|---|---|---|
| `API_BASE_URL` | `https://petstore.swagger.io/v2` | API under test |
| `UI_BASE_URL` | `https://www.saucedemo.com` | UI under test |
| `STANDARD_USER` | `standard_user` | Baseline SauceDemo account |
| `LOCKED_OUT_USER` | `locked_out_user` | Disabled account |
| `PROBLEM_USER` | `problem_user` | Account with seeded UI defects |
| `UI_PASSWORD` | `secret_sauce` | Shared SauceDemo password |
| `API_TIMEOUT_MS` | `30000` | Per-request API timeout |
| `LOG_LEVEL` | `info` | `silent` \| `info` \| `debug` |

SauceDemo publishes its credentials openly on its own login page — they are
not secrets. They are routed through env anyway to demonstrate the pattern a
real system would need.

---

## CI

`.github/workflows/ci.yml` runs the API suite and the UI suite as separate
jobs on every push and pull request, and uploads the HTML report as an
artifact. The API job needs no browser, so it completes in well under a
minute and gives fast feedback ahead of the slower UI job.

---

## Known environment quirks

Both targets are public demo systems and behave accordingly. These are
handled explicitly rather than papered over — full detail in TEST_DESIGN.md §5.

- **Petstore has no data isolation.** It is world-writable and shared with
  every other user on the internet. Tests therefore assert on invariants
  (*"every returned pet matches the requested filter"*) rather than on
  specific records existing.
- **Petstore is eventually consistent.** An immediate `GET` after a `POST`
  occasionally returns 404. `getPetByIdEventually()` encapsulates a short
  bounded retry in one place rather than scattering sleeps through specs.
- **Petstore's error handling deviates from its own OpenAPI spec** in several
  places. Where it does, the test asserts observed behaviour and the
  discrepancy is logged as a defect — see TEST_DESIGN.md §5.
