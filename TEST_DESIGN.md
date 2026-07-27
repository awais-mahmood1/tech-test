# Test Design

This document explains the reasoning behind the suite: what was chosen to
automate, what was deliberately left out, why checks sit at the API layer
rather than the UI, and what was observed while building and running the tests.

---

## 1. Scope and what is implemented

The brief asks for one API test and one UI test, plus an outline of what else
I would automate. I have implemented rather more than the minimum, but only
where a test proves a *distinct pattern* the framework needs to demonstrate:
contract validation, data-driven negatives, lifecycle state transitions, and
UI validation of calculated totals. Everything beyond that is in the backlog
in §4 rather than in the repository, because adding tests that duplicate an
existing pattern creates maintenance work without adding new information.

### API — Swagger Petstore `/pet` (8 tests)

I chose the `/pet` resource because it is the backbone of the suite: it is the
only place where the tests can meaningfully exercise the full sequence
`create → read → update → delete`, and it carries enough structure for useful
contract validation.

Implemented coverage:

| Test | What it validates |
|---|---|
| `POST /pet` creates a pet and validates the full response contract | Correct persistence and schema-level correctness |
| `GET /pet/{petId}` returns 404 for an unknown id | Stable negative path |
| `GET /pet/{petId}` rejects malformed ids (non-numeric, SQLi attempt) | Client-side input cannot trigger server-side errors (asserts 4xx, not 5xx) |
| `GET /pet/findByStatus` returns only pets matching the filter | Invariant check (every returned record matches) |
| `pet-lifecycle.spec.ts`: full CRUD lifecycle in one serial test | Correct state transitions; read-after-delete is not allowed |
| Deleting a non-existent pet | Final state remains “pet is not retrievable” |
| Deleting the same pet twice | The second delete is treated as a no-op; the pet must not reappear |

The lifecycle test is intentionally serial. Splitting it into independent tests
would make the suite heavier and less reliable in a shared, world-writable
sandbox where records from other runs can affect what a “fresh” test sees.

### UI — SauceDemo (13 tests + 1 auth setup run)

The UI suite is split into two concerns:

1. `tests/ui/auth.setup.ts` logs in once via the real login form and saves
   `storageState` for reuse.
2. The actual UI specs then run already authenticated.

Implemented UI coverage:

**Login**
- Invalid credentials keep the user on the login page; the first negative
  scenario also asserts the UI flags invalid inputs.
- Locked-out account is blocked even with correct credentials.
- Protected routes are not reachable without a session.

**Checkout and cart**
- Full checkout journey completes the order and verifies calculated totals.
- Checkout is blocked when required fields are missing (data-driven loop
  over 3 scenarios).
- Checkout can proceed with an empty cart (verified by completing an order).
- Cart state persists across a page reload.
- Removing an item updates both the cart content and the badge.

Checkout is the chosen primary UI journey because it is the point where the
flow crosses multiple pages, carries state, and performs a user-visible
calculation where defects are expensive.

One important implementation detail: the expected subtotal, tax and total are
**computed from the known catalogue in `data/products.ts`**, not scraped from the
UI and compared back to itself. That prevents a common failure mode where the
automation reads “wrong” numbers and still ends up passing.

---

## 2. Why these tests live where they do

The brief asks specifically about when a test is better performed at the API
layer, or lower, than through the UI. My position:

> **Test at the lowest layer where the risk actually lives. Use the UI only
> for what is genuinely unobservable below it.**

A UI test is significantly slower than an API test and has far more failure
modes unrelated to the underlying behavior—rendering timing, animation,
network, and browser version. Every check pushed downward is a speed and
reliability gain. But pushing *everything* down is the opposite error: you
end up with a green suite and a broken product.

The framework makes this concrete rather than just asserting it:

**Authentication is paid for once.** `tests/ui/auth.setup.ts` performs one real
login through the form and persists the session; every other UI spec starts
already authenticated. Logging in is a *precondition* of a checkout test, not
part of what a checkout test verifies. Doing it per-spec would cost seconds
each and add a flake point to tests that aren't about login at all — while
adding no coverage, because `login.spec.ts` still exercises the real form
thoroughly. **This is the single most useful pattern in the repository and it
is the one I would demonstrate first.**

**API tests never launch a browser.** `npm run test:api` runs only the `api`
Playwright project (API specs). The separation is enforced by the project
split in `playwright.config.ts`, not by convention.

### Where each concern belongs

| Concern | Right layer | Reasoning |
|---|---|---|
| Password hashing, token expiry, session invalidation | **Below API** — unit/integration | Never observable in a browser. Testing it through a login form is theatre. |
| Price calculation, tax rounding, discount rules | **Unit** | Pure functions. Dozens of boundary cases run in milliseconds; the UI needs one test proving the correct result is *displayed*. |
| Input validation rules | **API** | The UI can be bypassed entirely. Client-side validation is a UX nicety; server-side validation is the actual control. Test both, but the API test is the one that matters. |
| Inventory data, product catalogue | **API** | Verifying the data is correct is an API concern. Verifying it *renders* is a UI concern. Two different tests. |
| Cart state persistence across reload | **UI** | Lives in browser storage. Genuinely unobservable below this layer — which is why it earns a browser test here. |
| Route guards on protected pages | **UI** | A client-side-only guard is exactly the defect being hunted. |
| Error message wording and visual state | **UI** | Presentation. Only observable rendered. |
| Cross-browser / responsive rendering | **UI** | By definition. |

### The uncomfortable case in this suite

`HeaderComponent.resetAppState()` uses the application's own reset control in
the burger menu to clear cart state during test setup. That is a UI action
used for state management, which is the kind of coupling most suites try to
avoid.

It exists here because SauceDemo does not expose a backend reset hook. In a
real system this would usually be done via a test-only admin endpoint or
database reset. The suite keeps the workaround visible and documents it as a
testability concern—**the absence of a reliable state-setup API makes the
system harder to test and harder to evolve safely**.

---

## 3. Asserting the specified, observing the rest

Where possible, the suite uses exact assertions. Where the external systems are
known to be inconsistent, the tests assert the properties that should always
hold.

Two patterns show up repeatedly:

1. **Contract correctness**: for responses that originate from the suite,
   the API client validates the full body against zod schemas. This catches
   type drift even when the spec only checks a couple of fields directly.
2. **State and input safety**: negative tests focus on preventing server
   errors. For malformed pet ids, the tests assert a `4xx` response (not a
   `5xx`). For deletion behaviour where petstore v3 does not return stable
   status codes across runs, the suite asserts final state (the pet is not
   retrievable) rather than requiring a single status code to be stable.

Where behaviour is stable, the assertions are exact (for example, `200` for
successful create/update and `404` for reads after deletion).

---

## 4. Prioritised backlog

What I would automate next, in order. Layer column is where the test belongs,
not where it is easiest to write.

### P1 — next sprint

| # | Scenario | Layer | Rationale |
|---|---|---|---|
| 1 | `POST /pet/{id}/uploadImage` — valid, oversized, wrong MIME type, zero-byte | API | Untested file upload is a classic source of both crashes and security findings. |
| 2 | Contract test against the live OpenAPI document | API | Generate schemas from the spec rather than hand-writing zod. Catches drift automatically and removes a maintenance burden. |
| 3 | `/store/order` — place, retrieve, delete, invalid quantity, negative quantity | API | Untouched resource; ordering is business-critical. |
| 4 | Auth: expired/invalid/absent API key | API | Currently unexercised. Security-critical. |
| 5 | Concurrent updates to the same pet | API | Race conditions in a shared store. Findable only with parallel calls. |
| 6 | Checkout total with all six products | UI | Boundary on the calculation with the largest basket the catalogue allows. |
| 7 | `problem_user` — broken images, form fields that silently fail | UI | Explicitly seeded defects. If the suite passes as this user, the assertions are not real. High-value proof of assertion quality. |

### P2 — following sprint

| # | Scenario | Layer | Rationale |
|---|---|---|---|
| 8 | Product sort: A–Z, Z–A, price low–high, high–low | UI | Four states; the *sorting logic* belongs in a unit test, the UI test only proves the control is wired up. |
| 9 | Product detail page navigation and back | UI | Common journey, currently uncovered. |
| 10 | `performance_glitch_user` | UI | Proves the framework relies on auto-waiting rather than fixed sleeps. |
| 11 | Logout clears the session; back button doesn't restore it | UI | Session-fixation-adjacent. |
| 12 | `PUT /pet` partial update semantics | API | Does omitting a field clear it or leave it? Ambiguous in the spec. |
| 13 | Response-time budgets on key endpoints | API | The client already records `durationMs`; asserting on it is nearly free. |
| 14 | Cart badge with maximum items | UI | Layout boundary. |

### P3 — when there is capacity

| # | Scenario | Layer | Rationale |
|---|---|---|---|
| 15 | Cross-browser: Firefox, WebKit | UI | One config change. Value depends on the real user base. |
| 16 | Responsive/mobile viewports | UI | Same. |
| 17 | Accessibility audit (axe-core) on each page | UI | Legal exposure in the UK; cheap to add as a shared helper. |
| 18 | Visual regression on checkout and inventory | UI | Catches CSS breakage nothing else will. Needs baseline discipline to avoid noise. |
| 19 | Load profile on `findByStatus` | API | Different tool (k6/Artillery), different pipeline. |
| 20 | Pact-style consumer contract tests | Below API | The correct long-term answer if the UI and API are separately deployed. |

### Deliberately not automated

- **Full CRUD via the UI.** Already covered at the API layer. Repeating it
  again through a browser adds runtime and maintenance without adding new
  coverage.
- **Every product's add-to-cart button individually.** One product proves the
  mechanism; six prove nothing further and cost six times the runtime.
- **Login for every one of the six SauceDemo accounts.** `standard`,
  `locked_out` and `problem` each exercise a different code path. The rest do
  not.

---

## 5. Defects and spec deviations observed

Findings from building the suite. In a real engagement these would be raised
as tickets; here they are the substance of the "challenges and trade-offs"
discussion.

| # | Finding | Severity | Notes |
|---|---|---|---|
| 1 | petstore v3 returns inconsistent status codes for `DELETE` on missing pets (including a “delete twice” no-op) | Medium | The suite does not pin one status code as “correct”. Instead, it asserts that the pet is not retrievable afterwards. |
| 2 | petstore is eventually consistent after writes (reads can intermittently return 404 immediately after create) | Low (env) | Mitigated by `getPetByIdEventually()` using a bounded retry inside the API client. |
| 3 | SauceDemo permits checkout with an empty cart and completes an order | Medium | The suite records the current behaviour with a dedicated UI test so changes are visible. |
| 4 | SauceDemo does not provide a backend state reset hook for tests | Medium (testability) | Checkout setup uses the UI reset control (`HeaderComponent.resetAppState()`), which couples setup to the UI flow. |
| 5 | petstore is a shared, world-writable sandbox with no data isolation | Low (env) | Drives cleanup being “best-effort” and avoids relying on global state for schema validation. |

---

## 6. Trade-offs

**Zod over JSON Schema / AJV.** Zod gives TypeScript inference for free, so
one schema definition serves as both the runtime contract and the compile-time
type. AJV would be the right call at the point where schemas are generated
from the OpenAPI document — which is backlog item #2.

**`.passthrough()` on every schema.** An API adding a new optional field is
not a regression and should not fail the build. Removing or retyping an
existing field is, and still does.

**One merged `test` export.** `src/fixtures/index.ts` merges the API and UI
fixtures so every spec has a single import. Slightly more machinery than two
separate exports, but it removes the possibility of a spec importing the wrong
`test`, and a future cross-layer test (seed via API, verify via UI) needs no
further plumbing.

**Retries set to 1 in CI, 0 locally.** Retries in CI absorb genuine
infrastructure noise. Retries locally hide flake from the person best placed
to fix it.

**Checkout modelled as one page object for the whole flow.** The checkout
journey spans the step-one form and the completion page, and keeping it in a
single page-object avoids repeating setup logic for each URL. If the flow
expanded substantially, splitting it would be reasonable.

**Suite size.** The brief suggests an hour and a single test each way. I have
built more, but only where a test demonstrates a distinct capability of the
framework. The backlog in §4 is longer than the implemented suite by design —
knowing what *not* to automate is the more valuable half of the skill, and
every automated test is a maintenance liability as well as an asset.
