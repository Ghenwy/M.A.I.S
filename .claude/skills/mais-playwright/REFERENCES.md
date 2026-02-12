# MAIS+ Playwright - Complete References

Extended documentation, CLI commands, patterns, and troubleshooting for mais-playwright skill.

---

## Table of Contents

```
┌─ CLI Commands ─────────────────────────────────────┐
│  Core │ Navigation │ Keyboard │ Mouse        │
│  Tabs │ Storage │ Network │ DevTools        │
└──────────────────────────────────────────────────────┘

┌─ Test Patterns ────────────────────────────────────┐
│  E2E Tests │ Forms │ Login │ Links        │
│  Screenshots │ Responsive │ Data Extraction │
└──────────────────────────────────────────────────────┘

┌─ Advanced Topics ────────────────────────────────┐
│  Page Object Model │ Selectors │ API Mocking   │
│  Configuration │ CI/CD │ Debugging         │
└──────────────────────────────────────────────────────┘
```

---

## CLI Commands Reference

### Core Commands

```bash
# Browser Session
playwright open                    # Open new browser
playwright open https://example.com     # Open + navigate
playwright close                   # Close browser
playwright kill-all                 # Force kill all processes

# Navigation
playwright goto https://example.com
playwright go-back
playwright go-forward
playwright reload

# Page Interaction
playwright snapshot                  # Get page snapshot
playwright click e15                # Click element by ref
playwright dblclick e7
playwright hover e4
playwright focus e3

# Form Input
playwright type "search query"       # Type text
playwright fill e5 "user@example.com" # Fill input
playwright press Enter
playwright select e9 "option-value" # Dropdown select
playwright check e12                # Checkbox
playwright uncheck e12

# File Upload
playwright upload ./document.pdf e8

# Output
playwright screenshot                 # Take screenshot
playwright screenshot --filename=page.png
playwright screenshot e3             # Screenshot specific element
playwright pdf --filename=page.pdf  # Save as PDF
playwright snapshot --filename=state.yaml  # Save DOM snapshot

# Evaluation
playwright eval "document.title"
playwright eval "el => el.textContent" e5
```

### Mouse Commands

```bash
playwright mousemove 150 300         # Move mouse to x,y
playwright mousedown                   # Press left button
playwright mousedown right             # Press right button
playwright mouseup                     # Release button
playwright mouseup right
playwright mousewheel 0 100          # Scroll
playwright click                       # Click at current position
playwright click 100 200              # Click at x,y
playwright dblclick 100 200
```

### Keyboard Commands

```bash
playwright keydown Shift              # Press key
playwright keyup Shift                # Release key
playwright press Enter                 # Press and release
playwright press ArrowDown
playwright type "Hello world"          # Type text string
```

### Dialog Commands

```bash
playwright dialog-accept              # Accept alert/confirm
playwright dialog-accept "confirmation text"  # Accept with specific text
playwright dialog-dismiss              # Dismiss dialog
```

### Tab Management

```bash
playwright tab-list                    # List all tabs
playwright tab-new                     # New tab
playwright tab-new https://example.com/page
playwright tab-close                   # Close current tab
playwright tab-close 2                 # Close tab by index
playwright tab-select 0                # Select tab by index
```

### Storage Commands

```bash
# State Management
playwright state-save                  # Save session state
playwright state-save auth.json       # Save to file
playwright state-load                  # Load session state
playwright state-load auth.json        # Load from file

# Cookies
playwright cookie-list                 # List all cookies
playwright cookie-list --domain=example.com  # Filter by domain
playwright cookie-get session_id        # Get specific cookie
playwright cookie-set session_id abc123 # Set cookie value
playwright cookie-set name val --domain=.example.com --httpOnly --secure
playwright cookie-delete session_id       # Delete specific cookie
playwright cookie-clear                 # Clear all cookies

# LocalStorage
playwright localstorage-list           # List all items
playwright localstorage-get theme        # Get value
playwright localstorage-set theme dark   # Set value
playwright localstorage-delete theme     # Delete item
playwright localstorage-clear           # Clear all

# SessionStorage
playwright sessionstorage-list
playwright sessionstorage-get step
playwright sessionstorage-set step 3
playwright sessionstorage-delete step
playwright sessionstorage-clear
```

### Network Commands

```bash
# Request Mocking
playwright route "**/*.jpg" --status=404  # Mock response
playwright route "https://api.example.com/**" --body='{"mock":true}'
playwright route-list                    # List all routes
playwright unroute "**/*.jpg"          # Remove route
playwright unroute                      # Remove all routes
```

### DevTools Commands

```bash
playwright console                      # Open console
playwright console warning             # Filter by level
playwright network                      # Open network tab
playwright tracing-start                # Start tracing
playwright tracing-stop                 # Stop & save trace
playwright video-start                  # Start video recording
playwright video-stop video.webm        # Stop recording
playwright run-code "async page => await page.context().grantPermissions(['geolocation'])"
```

### Configuration Commands

```bash
# Browser Selection
playwright open --browser=chrome
playwright open --browser=firefox
playwright open --browser=webkit
playwright open --browser=msedge
playwright open --extension            # Use browser extension

# Profile Management
playwright open --persistent           # Use persistent profile
playwright open --profile=/path/to/profile  # Custom profile directory

# Config File
playwright open --config=my-config.json

# Named Sessions
playwright -s=mysession open example.com --persistent
playwright -s=mysession close
playwright -s=mysession delete-data     # Clear session data
playwright list                         # List all sessions
```

---

## Test Patterns - Complete Examples

### E2E Login Flow

```javascript
const { chromium } = require('playwright');
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000';

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 50 });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  try {
    // Navigate to login
    await page.goto(`${TARGET_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Fill credentials
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('SecurePass123');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // Wait for dashboard
    await page.waitForURL('**/dashboard', { timeout: 5000 });
    await page.screenshot({ path: 'screenshots/login-success.png' });

    console.log(JSON.stringify({ status: 'passed', evidence: 'logged-in' }));
  } catch (error) {
    await page.screenshot({ path: 'screenshots/login-failed.png' });
    console.error(JSON.stringify({ status: 'failed', error: error.message }));
  } finally {
    await browser.close();
  }
})();
```

### Multi-Step Form Submission

```javascript
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto(`${TARGET_URL}/register`);

  // Step 1: Personal info
  await page.getByLabel('Full Name').fill('John Doe');
  await page.getByLabel('Email').fill('john@example.com');

  // Step 2: Address
  await page.getByLabel('Street').fill('123 Main St');
  await page.getByLabel('City').fill('New York');
  await page.getByLabel('Zip').fill('10001');

  // Step 3: Password
  await page.getByLabel('Password', { exact: true }).fill('SecurePass123');
  await page.getByLabel('Confirm Password').fill('SecurePass123');

  // Submit
  await page.getByRole('button', { name: 'Create Account' }).click();

  // Verify success
  await expect(page.getByText('Account created')).toBeVisible();
  await page.screenshot({ path: 'screenshots/registration-complete.png' });

  await browser.close();
})();
```

### Link Validation (Complete)

```javascript
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  await page.goto(TARGET_URL);

  // Get all links
  const links = await page.locator('a[href]').all();
  const results = {
    total: links.length,
    working: 0,
    broken: [],
    skipped: 0
  };

  for (const link of links) {
    const href = await link.getAttribute('href');

    // Skip same-domain anchors
    if (href.startsWith('#')) {
      results.skipped++;
      continue;
    }

    try {
      const response = await page.request.get(href, { timeout: 5000 });
      if (response.ok()) {
        results.working++;
      } else {
        results.broken.push({ url: href, status: response.status() });
      }
    } catch (error) {
      results.broken.push({ url: href, error: error.message });
    }
  }

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
```

### Responsive Testing (Complete)

```javascript
const { chromium, devices } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });

  const viewports = [
    { name: 'Desktop-1920', width: 1920, height: 1080 },
    { name: 'Desktop-1366', width: 1366, height: 768 },
    { name: 'Tablet-768', width: 768, height: 1024 },
    { name: 'Mobile-375', width: 375, height: 667 },
    { name: 'Mobile-414', width: 414, height: 896 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height }
    });
    const page = await context.newPage();

    await page.goto(TARGET_URL);
    await page.waitForLoadState('networkidle');

    // Check for mobile menu visibility
    const mobileMenu = page.getByRole('button', { name: 'Menu' });
    const isMobileMenuVisible = await mobileMenu.isVisible();

    // Screenshot with descriptive name
    await page.screenshot({
      path: `screenshots/responsive-${vp.name}.png`,
      fullPage: true
    });

    console.log(`${vp.name}: Mobile menu visible = ${isMobileMenuVisible}`);
    await context.close();
  }

  await browser.close();
})();
```

### Data Extraction (Table Scraping)

```javascript
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${TARGET_URL}/data`);

  // Extract table data
  const data = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('table tbody tr'));
    return rows.map(row => {
      const cells = Array.from(row.querySelectorAll('td'));
      return cells.map(cell => cell.textContent.trim());
    });
  });

  // Extract to JSON
  console.log(JSON.stringify({
    source: TARGET_URL,
    extracted_at: new Date().toISOString(),
    row_count: data.length,
    data: data
  }, null, 2));

  await browser.close();
})();
```

---

## Page Object Model - Complete Guide

### Base Page Class

```javascript
// lib/pages/BasePage.js
class BasePage {
  constructor(page) {
    this.page = page;
  }

  async navigate(url) {
    await this.page.goto(url);
    await this.page.waitForLoadState('networkidle');
  }

  async screenshot(name) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await this.page.screenshot({
      path: `screenshots/${timestamp}-${name}.png`,
      fullPage: true
    });
  }

  async waitForSelector(selector, options = {}) {
    return await this.page.waitForSelector(selector, {
      timeout: 10000,
      state: 'visible',
      ...options
    });
  }

  async getText(selector) {
    const element = this.page.locator(selector);
    return await element.textContent();
  }
}
```

### Login Page POM

```javascript
// lib/pages/LoginPage.js
const BasePage = require('./BasePage');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.url = '/login';
    this.title = 'Sign In';
  }

  // Selectors
  get emailInput() { return this.page.getByLabel('Email address'); }
  get passwordInput() { return this.page.getByLabel('Password'); }
  get submitButton() { return this.page.getByRole('button', { name: 'Sign in' }); }
  get errorMessage() { return this.page.getByText('Invalid credentials'); }

  // Actions
  async login(email, password) {
    await this.navigate(this.url);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async loginSuccessfully(email, password) {
    await this.login(email, password);
    await this.page.waitForURL('**/dashboard');
    await this.screenshot('login-success');
  }

  async getErrorMessageText() {
    await this.waitForSelector(this.errorMessage);
    return await this.errorMessage.textContent();
  }
}

module.exports = LoginPage;
```

### Using POM in Tests

```javascript
const LoginPage = require('./lib/pages/LoginPage');
const DashboardPage = require('./lib/pages/DashboardPage');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  const context = { browser, page };

  const loginPage = new LoginPage(page);
  const dashboardPage = new DashboardPage(page);

  await loginPage.loginSuccessfully('test@example.com', 'password123');
  await dashboardPage.verifyVisible();

  await browser.close();
})();
```

---

## API Mocking - Complete Guide

### Mock API Response

```javascript
// Mock user API
await page.route('**/api/users', route => {
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify([
      { id: 1, name: 'Test User 1' },
      { id: 2, name: 'Test User 2' }
    ])
  });
});

// Mock with delay
await page.route('**/api/slow', route => {
  setTimeout(() => {
    route.fulfill({ status: 200, body: 'delayed response' });
  }, 2000);
});
```

### Block Resources

```javascript
// Block images
await page.route('**/*.{png,jpg,jpeg,gif,webp}', route => {
  route.abort();
});

// Block analytics
await page.route('**/analytics/**', route => {
  route.abort();
});

// Block third-party scripts
await page.route('**://cdn.tracker.com/**', route => {
  route.abort();
});
```

### Modify Requests

```javascript
// Add auth headers
await page.route('**/api/**', route => {
  const headers = route.request().headers();
  headers['Authorization'] = 'Bearer test-token';
  route.continue({ headers });
});

// Modify request body
await page.route('**/api/submit', route => {
  const originalPostData = route.request().postData();
  const modifiedData = JSON.stringify({
    ...JSON.parse(originalPostData),
    testField: 'test-value'
  });
  route.continue({ postData: modifiedData });
});
```

### HAR File Replay

```javascript
// Record and replay
const { Recording } = require('@playwright/test');

// Record to HAR
test('record network', async ({ page }) => {
  await page.routeFromHAR('network-records.har');
});

// Use HAR for mocking
await page.routeFromHAR('fixtures/api.har', {
  url: '**/api/**',
  updateContentRoute: (url) => url.includes('auth'),  // Dynamic auth
});
```

---

## Configuration - Complete playwright.config.ts

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Global settings
  timeout: 10000,
  expect: {
    timeout: 5000
  },

  // Test execution
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 4,
  fullyParallel: true,

  // Output
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results.json' }],
    ['junit', { outputFile: 'junit-results.xml' }]
  ],

  // Use defaults for all projects
  use: {
    // Base URL
    baseURL: process.env.BASE_URL || 'http://localhost:3000',

    // Action options
    actionTimeout: 10000,
    navigationTimeout: 30000,

    // Context options
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,

    // Trace & screenshot
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    // Coverage
    serviceWorkers: 'block',
  },

  // Projects for different configurations
  projects: [
    // Desktop browsers
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },

    // Mobile devices
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
    { name: 'mobile-iphone', use: { ...devices['iPhone 13'] } },

    // Specific configurations
    {
      name: 'signed-in',
      use: { storageState: 'auth-state.json' }
    },
    {
      name: 'dark-mode',
      use: { colorScheme: 'dark' }
    }
  ],
});
```

---

## CI/CD Integration

### GitHub Actions

```yaml
name: Playwright Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      - name: Run Playwright tests
        run: npx playwright test
      - name: Upload test report
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 30
```

### GitLab CI

```yaml
test:
  image: mcr.microsoft.com/playwright:v1.40.0-jammy
  script:
    - npm ci
    - npx playwright install --with-deps
    - npx playwright test
  artifacts:
    when: always
    paths:
      - playwright-report/
      - test-results/
    reports:
      html: playwright-report/index.html
```

---

## Debugging - Complete Guide

### Trace Viewer

```bash
# Enable trace in config
use: { trace: 'retain-on-failure' }

# View trace
npx playwright show-trace trace.zip
```

### UI Mode

```bash
# Interactive test runner
npx playwright test --ui

# Debug mode with stepping
npx playwright test --debug
```

### Inspector

```bash
# Launch inspector
npx playwright codegen https://example.com

# Record test steps
npx playwright codegen --target=javascript https://example.com
```

### Console Logs

```javascript
// Listen to console
page.on('console', msg => {
  console.log(`Console [${msg.type()}]: ${msg.text()}`);
});

// Listen to errors
page.on('pageerror', error => {
  console.error(`Page Error: ${error}`);
});

// Listen to requests
page.on('request', request => {
  console.log(`Request: ${request.url()}`);
});

page.on('response', response => {
  console.log(`Response: ${response.url()} - ${response.status()}`);
});
```

---

## Troubleshooting - Complete Guide

| Issue | Possible Cause | Solution |
|-------|---------------|----------|
| **Target closed error** | Browser crashed | Check `timeout`, use `slowMo: 100` |
| **Selector not found** | Element not visible | Use `waitForLoadState`, check iframe |
| **Flaky tests** | Race condition | Use `waitForSelector`, increase `timeout` |
| **Timeout** | Slow network/page | Increase timeout per test |
| **Context not found** | Wrong baseDir | Verify `{baseDir}` is set |
| **Module not found** | Run from wrong dir | Execute from `SKILL_DIR` |
| **Browser not launching** | Display issues | Set `headless: true` for CI |

### Common Patterns for Stability

```javascript
// Wait for network idle
await page.goto(url, { waitUntil: 'networkidle' });

// Wait for specific state
await page.waitForLoadState('domcontentloaded');
await page.waitForLoadState('load');

// Retry logic
async function clickWithRetry(page, selector, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await page.click(selector);
      return;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await page.waitForTimeout(1000);
    }
  }
}

// Safe navigation
async function safeGoto(page, url, maxRetries = 2) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await page.goto(url, { timeout: 30000 });
      return;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
    }
  }
}
```

---

*mais-playwright REFERENCES v1.0 | Complete Playwright Documentation*