# GitHub Actions Pipeline - Step by Step Explanation

This document explains the production-ready GitHub Actions workflow for Playwright API automation tests. Each section breaks down what happens and **why** it's done that way.

---

## 📋 Table of Contents

1. [Workflow Triggers](#1-workflow-triggers)
2. [Concurrency Control](#2-concurrency-control)
3. [Environment Variables](#3-environment-variables)
4. [Jobs Overview](#4-jobs-overview)
5. [Test Job Breakdown](#5-test-job-breakdown)
6. [Allure Report Job](#6-allure-report-job)
7. [PR Comment Job](#7-pr-comment-job)
8. [Best Practices Applied](#8-best-practices-applied)

---

## 1. Workflow Triggers

```yaml
on:
  push:
    branches: [main, master, develop]
    paths-ignore:
      - '**.md'
      - '.gitignore'
  pull_request:
    branches: [main, master, develop]
  workflow_dispatch:
    inputs:
      environment:
        type: choice
        options: [dev, staging, prod]
```

### Why?
| Trigger | Reason |
|---------|--------|
| `push` | Runs tests when code is merged to main branches, ensuring nothing breaks |
| `pull_request` | Validates changes BEFORE they get merged, catches bugs early |
| `paths-ignore` | Saves CI minutes by skipping runs when only docs change |
| `workflow_dispatch` | Allows manual runs with custom parameters (environment, tags) for debugging or ad-hoc testing |

---

## 2. Concurrency Control

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

### Why?
- **Prevents duplicate runs**: If you push twice quickly, it cancels the first run
- **Saves CI minutes**: No point running old code when newer code exists
- **Group by branch**: Different branches can run in parallel, but same branch cancels old runs

**Example**: Push commit A → CI starts → Push commit B → Commit A's run is cancelled → Only commit B runs

---

## 3. Environment Variables

```yaml
env:
  NODE_VERSION: '20'
  ALLURE_RESULTS_PATH: test-report/allure-results
  PLAYWRIGHT_REPORT_PATH: test-report/playwright-report
```

### Why?
- **Single source of truth**: Change version/paths in ONE place, updates everywhere
- **Prevents typos**: No risk of typing `allure-result` in one place and `allure-results` in another
- **Easy maintenance**: Future updates only require changing these values

---

## 4. Jobs Overview

The workflow has **3 jobs**:

```
┌─────────────┐     ┌─────────────────┐     ┌─────────────┐
│    test     │────▶│  allure-report  │────▶│  pr-comment │
│  (runs API  │     │   (generates    │     │  (updates   │
│    tests)   │     │    reports)     │     │   PR with   │
└─────────────┘     └─────────────────┘     │   results)  │
                                             └─────────────┘
```

### Why separate jobs?
- **Parallel execution**: Different jobs CAN run on different machines
- **Failure isolation**: Report generation can run even if tests fail (using `if: always()`)
- **Cleaner logs**: Each job has its own log section, easier to debug

---

## 5. Test Job Breakdown

### Step 1: Checkout

```yaml
- uses: actions/checkout@v4
```

**Why?** Downloads your code to the runner. Without this, the CI machine has nothing to run.

---

### Step 2: Setup Node.js with Caching

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: ${{ env.NODE_VERSION }}
    cache: 'npm'
```

**Why?**
- Installs Node.js (required for Playwright)
- `cache: 'npm'` caches `node_modules` based on `package-lock.json`
- **Speed improvement**: ~2-3 minutes saved on subsequent runs

---

### Step 3: Cache Playwright Browsers

```yaml
- uses: actions/cache@v4
  with:
    path: ~/.cache/ms-playwright
    key: playwright-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
```

**Why?**
- Playwright downloads browser binaries (~200MB for Chromium)
- Caching saves 1-2 minutes per run
- Cache key includes `package-lock.json` hash → new cache when dependencies change

---

### Step 4: Install Dependencies

```yaml
- run: npm ci
```

**Why `npm ci` instead of `npm install`?**

| `npm install` | `npm ci` |
|---------------|----------|
| Updates `package-lock.json` | Uses exact versions from lock file |
| Slower | Faster (skips some checks) |
| Can introduce version drift | Guarantees reproducible builds |

**Production rule**: Always use `npm ci` in CI/CD pipelines.

---

### Step 5: Install Playwright Browsers (Conditional)

```yaml
- if: steps.playwright-cache.outputs.cache-hit != 'true'
  run: npx playwright install --with-deps chromium

- if: steps.playwright-cache.outputs.cache-hit == 'true'
  run: npx playwright install-deps chromium
```

**Why conditional?**
- **Cache miss**: Download browsers + system dependencies
- **Cache hit**: Only install system dependencies (browsers already cached)
- Saves ~1-2 minutes when cache is warm

---

### Step 6: Set Test Environment

```yaml
- run: |
    if [ "${{ github.event_name }}" == "workflow_dispatch" ]; then
      echo "TEST_ENV=${{ inputs.environment }}" >> $GITHUB_ENV
    else
      echo "TEST_ENV=dev" >> $GITHUB_ENV
    fi
```

**Why?**
- Manual runs can specify environment (dev/staging/prod)
- Automatic runs default to `dev`
- Uses `GITHUB_ENV` to pass variable to subsequent steps

---

### Step 7: Run Tests with Error Handling

```yaml
- run: |
    eval $TEST_COMMAND || echo "TESTS_FAILED=true" >> $GITHUB_ENV
  continue-on-error: true
```

**Why `continue-on-error: true`?**
- Normally, job stops on first failure
- We want to **continue** to upload reports even if tests fail
- The `TESTS_FAILED` flag lets us fail the job AFTER uploading artifacts

---

### Step 8: Generate Test Summary

```yaml
- run: echo "## 🎭 Playwright Test Results" >> $GITHUB_STEP_SUMMARY
```

**Why?**
- Creates a rich summary visible in the Actions UI
- Shows environment, branch, commit at a glance
- No need to dig through logs to find basic info

---

### Step 9: Upload Artifacts

```yaml
- uses: actions/upload-artifact@v4
  with:
    retention-days: 14
    if-no-files-found: warn
```

**Why different retention days?**
| Artifact | Retention | Reason |
|----------|-----------|--------|
| Playwright report | 14 days | Primary debugging tool, keep longer |
| Allure results | 7 days | Raw data, needed for report generation |
| Test traces | 7 days | Only on failure, large files |

**Why `if-no-files-found: warn`?**
- Doesn't fail the job if report wasn't generated
- Logs a warning for visibility

---

### Step 10: Fail Job if Tests Failed

```yaml
- if: env.TESTS_FAILED == 'true'
  run: exit 1
```

**Why at the end?**
- All artifacts are uploaded first
- THEN we fail the job
- This ensures you can debug failures using the reports

---

## 6. Allure Report Job

```yaml
allure-report:
  needs: test
  if: always() && needs.test.result != 'cancelled'
```

### Why?
- `needs: test` → Waits for test job to complete
- `if: always()` → Runs even if tests failed (we still want reports!)
- `!= 'cancelled'` → Skip if workflow was manually cancelled

### History Management

```yaml
- uses: actions/checkout@v4
  with:
    ref: gh-pages
    path: gh-pages
```

**Why?**
- Downloads previous Allure history from `gh-pages` branch
- Enables trend charts (pass/fail over time)
- Shows historical comparison in reports

### Publish to GitHub Pages

```yaml
- uses: peaceiris/actions-gh-pages@v4
  if: github.ref == 'refs/heads/develop'
```

**Why only `develop` branch?**
- Prevents PRs from overwriting production reports
- Only merged code publishes reports
- Single source of truth for test results

---

## 7. PR Comment Job

```yaml
pr-comment:
  if: github.event_name == 'pull_request'
```

### Why?
- Adds/updates a comment on the PR with test results
- Developers see status without opening Actions tab
- Updates existing comment instead of creating new ones (cleaner PR history)

---

## 8. Best Practices Applied

### ✅ Security
| Practice | Implementation |
|----------|----------------|
| Minimal permissions | `permissions:` block specifies only needed access |
| No hardcoded secrets | Uses `${{ secrets.GITHUB_TOKEN }}` |
| Input validation | `workflow_dispatch` uses `type: choice` with fixed options |

### ✅ Performance
| Practice | Implementation |
|----------|----------------|
| Dependency caching | npm + Playwright browsers cached |
| Conditional browser install | Skips download if cached |
| Concurrency control | Cancels redundant runs |

### ✅ Reliability
| Practice | Implementation |
|----------|----------------|
| Timeouts | `timeout-minutes: 30` prevents stuck jobs |
| Retry on CI | `retries: 2` in playwright.config.js (CI mode) |
| Artifact preservation | Reports uploaded even on failure |

### ✅ Observability
| Practice | Implementation |
|----------|----------------|
| Job summaries | Rich markdown in Actions UI |
| PR comments | Status visible without clicking into Actions |
| Allure trends | Historical pass/fail data |

### ✅ Maintainability
| Practice | Implementation |
|----------|----------------|
| Environment variables | Paths/versions defined once |
| Modular jobs | Each job has single responsibility |
| Clear naming | Descriptive step names |

---

## 🚀 How to Use

### Automatic Runs
- Push to `develop`, `main`, or `master` → Tests run automatically
- Create a PR → Tests run on every push to the PR

### Manual Runs
1. Go to **Actions** tab in GitHub
2. Select **Playwright API Tests** workflow
3. Click **Run workflow**
4. Choose environment and optional test tag
5. Click **Run workflow** button

### Viewing Reports
- **Job Summary**: Click on the workflow run → See summary at the bottom
- **Artifacts**: Download `playwright-report-*` zip from the run
- **Allure Report**: After merge to `develop`, visit `https://<your-username>.github.io/<repo-name>/`

---

## 📁 Files Structure After Setup

```
.github/
└── workflows/
    ├── playwright.yml      # Original (basic)
    └── playwright-ci.yml   # Production-ready (new)
```

You can delete `playwright.yml` once you've verified `playwright-ci.yml` works correctly.

---

## 🔧 Customization Tips

### Add More Environments
1. Create `staging-config.json` and `prod-config.json` in `src/e2e/environments/`
2. The workflow already supports them via `workflow_dispatch`

### Add Slack Notifications
Add this step after tests complete:
```yaml
- name: Notify Slack
  if: failure()
  uses: slackapi/slack-github-action@v1
  with:
    channel-id: 'your-channel'
    slack-message: 'Tests failed! ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}'
  env:
    SLACK_BOT_TOKEN: ${{ secrets.SLACK_BOT_TOKEN }}
```

### Run Specific Tests
Use `test_tag` input to filter tests:
- `@smoke` → Runs tests tagged with `@smoke`
- `deals` → Runs tests with "deals" in the name

---

*This document was created to help beginners understand CI/CD pipelines. Feel free to experiment and break things in your fork - that's how you learn!* 🎓
