# Playwright Automation — SCM

<!-- CI trigger: 2026-08-06 -->

This repository contains end-to-end and API automation built with Playwright Test. The README is written for engineers who are new to Playwright and need to understand, run, and extend the test suite.

**Quick summary:**
- Purpose: API and E2E test automation for the SCM project.
- Test framework: `@playwright/test` (Playwright Test runner).
- Reports: Playwright HTML report and Allure results.

## Prerequisites
- Node.js 18+ and npm installed.
- Git to clone the repository.
- No global Playwright install is required — tests run with `npx`.

## Setup (local)
1. Clone the repo and install dependencies:

```bash
git clone <repo-url>
cd playwright-automation-scm
npm ci
```

2. Install Playwright browsers (used by some test flows):

```bash
npx playwright install --with-deps
```

3. Environment selection
- The test environment is controlled by the `TestEnv` environment variable. Default is `dev`.
- Example: `cross-env TestEnv=dev npx playwright test` (the `npm` script `test:dev` already sets this).

## Run tests
- Run tests (default dev env):

```bash
npm run test:dev
```

- Debug mode (Playwright debug tools):

```bash
npm run debug:dev
```

Notes:
- Tests live in `src/e2e/tests`.
- The Playwright config is in `playwright.config.js` and sets reporters, retries, and other test options.

## Reports
- Playwright HTML report is generated under `test-report/playwright-report`.
- Allure results are written to `test-report/allure-results` and can be generated/opened with the npm scripts:

```bash
npm run report:allure:generate   # generate the report from results
npm run report:allure            # open the generated report
```

The CI workflow (`.github/workflows/playwright.yml`) uploads artifacts only when the run is cancelled in the current config; you can change the `if:` condition to `failure()` or `always()` to alter when artifacts are uploaded.

## Project structure (important folders)
- `src/e2e/tests` — test files (Playwright test format).
- `src/e2e/fixtures` — shared fixtures and test setup helpers.
- `src/e2e/handler` — custom helpers/validators (for example `apiValidator.js`).
- `src/e2e/testData` — test payloads and JSON inputs used by tests.
- `src/e2e/environments` — environment-specific config (baseUrl etc.).
- `src/e2e/utils` — utilities such as logging and environment utilities.

## How the tests are organized
- Tests use Playwright Test's `test()` and `expect()` APIs.
- Shared setup (fixtures) is provided for arranging reusable HTTP clients, authentication, and common state.
- API tests build requests using helpers in `handler/` and validate responses with `apiValidator`.

## Adding a new test
1. Create a file under `src/e2e/tests`, e.g. `src/e2e/tests/my-feature.spec.js`.
2. Import Playwright test and the required fixtures:

```js
const { test, expect } = require('@playwright/test');
const { ApiClient } = require('../fixtures/apiClient');

test('my API test', async ({}) => {
	// call API, assert using expect()
});
```

3. Use `apiValidator` to assert schema, status codes, or array contents.

## Environment configuration
- The repository includes a small environment utility that reads environment-specific config files from `src/e2e/environments`. Set `TestEnv` to choose which environment's config to load.

## CI (GitHub Actions)
- The workflow at `.github/workflows/playwright.yml` runs the Playwright tests on push and pull requests to `main`/`master`.
- The job installs dependencies, Playwright browsers, runs tests, and uploads artifacts conditionally (see the `if:` in the workflow).

## Common commands
- `npm run test:dev` — run the full test suite against the `dev` environment.
- `npm run debug:dev` — run tests with the Playwright debugger.
- `npm run report:allure:generate` — generate Allure HTML results.
- `npm run report:allure` — open Allure report.

## Troubleshooting
- If tests fail due to missing browsers, run `npx playwright install --with-deps`.
- For flaky tests, increase the Playwright `trace` and use the Playwright trace viewer via the trace files in `test-report/playwright-trace-viewer`.
- Check `test-report/allure-results` and `test-report/playwright-report` for test artifacts and failure traces.

## Extending the suite
- Add fixtures for auth or common API clients in `src/e2e/fixtures`.
- Add JSON test data to `src/e2e/testData` and reference it from tests.

## For non-Playwright users — short primer
- Playwright Test is a Node.js test runner and library for browser and API automation.
- Key concepts:
	- `test()` — defines a test case.
	- `expect()` — assertions (like Jest-style asserts).
	- `fixtures` — dependency injection for reusable setup/teardown.
	- `reporters` — output formats like HTML and Allure.
- Official docs: https://playwright.dev/docs/intro

## Next steps and contact
- If you'd like, I can:
	- Add a CONTRIBUTING section with test patterns and examples.
	- Add example test templates for API and UI tests.

File: [README.md](README.md)
