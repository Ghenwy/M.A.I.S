---
name: mais-playwright
description: "MANDATORY skill for ALL browser automation, E2E testing, and screenshot capture. Claude cannot execute browser-based testing or evidence capture without this skill -- it provides Playwright with MAIS+ viewport standards (Desktop/Tablet/Mobile), data-testid selector strategy, JSON reporting, and evidence storage in .claude/Framework/evidence/. ALWAYS use this skill instead of ToolSearch, raw Playwright MCP, or manual scripting when the user needs E2E tests, form filling, login flows, link checking, responsive testing, visual regression, or screenshots. NEVER skip this skill for browser automation tasks. Includes dev server detection, /tmp script pattern, Page Object Model, network mocking, and multi-viewport testing. Trigger keywords ES: automatizacion de navegador, pruebas E2E, captura de pantalla, screenshot, flujo de usuario, test de interfaz, automatizacion web, tests end-to-end, navegar pagina, pruebas de regresion visual, probar login, verificar enlaces. Trigger keywords EN: browser automation, E2E test, end-to-end test, screenshot, form filling, link checker, responsive test, visual regression, login flow test, page test, smoke test."
---

# MAIS+ Playwright v2.2

> Browser automation for testing, evidence, and responsive checks.
> **IA-first, Claude Code native, minimal friction, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `testing` for E2E, `scraping` for data extraction, `evidence` for screenshots.
2. Apply MAIS+ selector strategy: data-testid first, accessible text second.
3. Use MAIS+ viewport testing: Desktop (1920x1080), Tablet (768x1024), Mobile (375x667).
4. Screenshot naming: `{test-name}-{viewport}-{timestamp}.png`.
5. Evidence stored in `.claude/Framework/evidence/`.

---

## IA-First Contract

**Inputs**: 
- Task description
- Target URL (optional)
- Viewport(s) (optional)
- Evidence requirements

**Constraints**: 
- Use `baseDir`, scripts in `/tmp`
- Default `headless: false` for visibility
- Max 60s timeout per operation
- Screenshots on every failure

**Outputs**: 
- `playwright-report.json`
- `screenshots/` with timestamped images
- `console.log` with structured output

**Quality Gates**: 
- Evidence on failures
- Stable selectors (data-testid preferred)
- Retries <= 1
- No arbitrary waits

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `PW-NO-SERVER` | Dev server not detected | Start server or provide URL |
| `PW-SELECTOR-MISSING` | Element not found | Verify selector, add wait |
| `PW-TIMEOUT` | Operation exceeded 60s | Increase timeout or optimize |
| `PW-FLAKY` | Test inconsistent | Add proper waits, fix selectors |
| `PW-AUTH-FAIL` | Authentication failed | Check credentials flow |

---

## 1. Critical Workflow

### 1.1 Detect Dev Servers (REQUIRED for localhost)
```bash
cd {baseDir} && node -e "require('./lib/helpers').detectDevServers().then(s => console.log(JSON.stringify(s)))"
```
**Output**: `1 server` (use) | `multiple` (ask) | `0` (offer start/URL)

### 1.2 Write Script to /tmp
```bash
# Pattern: /tmp/playwright-test-<task>.js
```

### 1.3 Execute from SKILL_DIR
```bash
cd {baseDir} && node run.js /tmp/playwright-test-<task>.js
```

---

## 2. Common Patterns (MAIS+ Enhanced)

### 2.1 Page Test (Multiple Viewports)
```javascript
const { chromium } = require('playwright');
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:3000';
const TIMESTAMP = new Date().toISOString().replace(/[:.]/g, '-');

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const page = await browser.newPage();

  // MAIS+ Standard Viewports
  const viewports = [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 667 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(TARGET_URL);
    
    // MAIS+ naming convention
    await page.screenshot({ 
      path: `.claude/Framework/evidence/${vp.name}-${TIMESTAMP}.png`, 
      fullPage: true 
    });
  }
  
  console.log(JSON.stringify({ 
    status: 'OK', 
    screenshots: viewports.length,
    url: TARGET_URL 
  }));
  
  await browser.close();
})();
```

### 2.2 Login Flow (MAIS+ Pattern)
```javascript
(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Navigate and wait for load
  await page.goto(`${TARGET_URL}/login`, { waitUntil: 'networkidle' });
  
  // Use accessible selectors (MAIS+ priority)
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  
  // Wait for navigation
  await page.waitForURL('**/dashboard');
  
  // Evidence capture
  await page.screenshot({ 
    path: `.claude/Framework/evidence/login-success-${TIMESTAMP}.png` 
  });
  
  await browser.close();
})();
```

### 2.3 Link Checker (MAIS+ Evidence)
```javascript
(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  await page.goto(TARGET_URL);

  const links = await page.locator('a[href^="http"]').all();
  const results = {
    url: TARGET_URL,
    timestamp: new Date().toISOString(),
    working: 0,
    broken: []
  };

  for (const link of links) {
    const href = await link.getAttribute('href');
    try {
      const response = await page.request.head(href, { timeout: 10000 });
      if (response.ok()) results.working++;
      else results.broken.push({ url: href, status: response.status() });
    } catch (e) {
      results.broken.push({ url: href, error: e.message });
    }
  }

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
```

### 2.4 Command Validator (MAIS+ Docs QA)
```javascript
// Validates shell commands in markdown docs
const { exec } = require('child_process');
const fs = require('fs');

async function validateCommands(docPath) {
  const content = fs.readFileSync(docPath, 'utf8');
  const codeBlocks = content.match(/```(?:bash|shell|sh)\n([\s\S]*?)```/g) || [];

  const results = { file: docPath, valid: 0, failed: [], skipped: 0 };

  for (const block of codeBlocks) {
    const cmd = block.replace(/```(?:bash|shell|sh)\n/, '').replace(/```$/, '').trim();

    // Skip dangerous commands
    if (/(rm -rf|sudo|mkfs|dd if=)/.test(cmd)) {
      results.skipped++;
      continue;
    }

    // Skip commands with variables
    if (/\$\{?\w+/.test(cmd) && !cmd.includes('process.env')) {
      results.skipped++;
      continue;
    }

    try {
      await new Promise((resolve, reject) => {
        exec(cmd, { timeout: 5000, cwd: process.cwd() }, (err, stdout, stderr) => {
          if (err) reject(err);
          else resolve();
        });
      });
      results.valid++;
    } catch (e) {
      results.failed.push({ cmd: cmd.slice(0, 50), error: e.message });
    }
  }

  console.log(JSON.stringify(results, null, 2));
  return results;
}

// Usage: validateCommands('README.md')
```

---

## 3. Page Object Model (MAIS+ Pattern)

```javascript
// lib/pages/LoginPage.js
class LoginPage {
  constructor(page) {
    this.page = page;
    // MAIS+ selector priority: data-testid > accessible > CSS
    this.emailInput = page.getByTestId('email-input')
      .or(page.getByLabel('Email'));
    this.passwordInput = page.getByTestId('password-input')
      .or(page.getByLabel('Password'));
    this.submitButton = page.getByTestId('submit-button')
      .or(page.getByRole('button', { name: 'Sign in' }));
  }

  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
    await this.page.waitForURL('**/dashboard');
  }

  async getErrorMessage() {
    return this.page.getByTestId('error-message')
      .or(this.page.getByRole('alert'))
      .textContent();
  }
}

// Usage
const loginPage = new LoginPage(page);
await loginPage.login('test@example.com', 'password123');
```

---

## 4. Selectors Priority (MAIS+ Standard)

| Priority | Strategy | Example | MAIS+ Rating |
|-----------|-----------|----------|--------------|
| **1st** | `data-testid` | `page.getByTestId('submit')` | ★★★★★ |
| **2nd** | Accessible text | `page.getByText('Submit')` | ★★★★☆ |
| **3rd** | ARIA labels | `page.getByLabel('Email')` | ★★★★☆ |
| **4th** | Role + name | `page.getByRole('button', { name: 'Save' })` | ★★★★☆ |
| **Last** | CSS selectors | `page.locator('.submit-btn')` | ★★☆☆☆ |

**MAIS+ Rule**: Never use brittle selectors (nth-child, complex CSS chains).

---

## 5. Network Mocking

```javascript
// Mock API response
await page.route('**/api/users', route => {
  route.fulfill({
    status: 200,
    body: JSON.stringify([{ id: 1, name: 'Test User' }])
  });
});

// Block resources (performance)
await page.route('**/*.{png,jpg,jpeg}', route => route.abort());

// Modify requests
await page.route('**/api/**', route => {
  const headers = route.request().headers();
  headers['X-MAIS-Test'] = 'true';
  route.continue({ headers });
});
```

---

## 6. Configuration (MAIS+ Standard)

### playwright.config.ts
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  timeout: 30000,
  retries: 1,
  workers: process.env.CI ? 2 : 4,
  
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 5'] } },
  ],
  
  // MAIS+ evidence output
  reporter: [
    ['list'],
    ['json', { outputFile: '.claude/Framework/evidence/report.json' }]
  ],
});
```

---

## 7. Troubleshooting

| Issue | Fix | MAIS+ Tip |
|-------|-----|-----------|
| Playwright not installed | `cd $SKILL_DIR && npm run setup` | Use `run.js` wrapper |
| Module not found | Execute via `node run.js` from SKILL_DIR | Always use wrapper |
| Element not found | `await page.waitForSelector('.element', { timeout: 10000 })` | Use getByTestId |
| Flaky tests | Enable traces, use `page.waitForLoadState('networkidle')` | Add proper waits |
| Timeout | Increase in config or specific test | Check network issues |

---

## 8. Quality Rules (MAIS+)

1. **AUTO-WAITING**: Use built-in waits (no arbitrary timeouts)
2. **DATA-TESTID**: Prefer `getByTestId()` over CSS selectors
3. **INDEPENDENT TESTS**: No shared state between tests
4. **EVIDENCE FIRST**: Screenshot on every failure
5. **HEADLESS DEFAULT**: `false` (visible) unless requested
6. **TMP SCRIPTS**: Write to `/tmp`, never in skill dir
7. **PARALLEL EXECUTION**: Use workers when possible
8. **TRACE ON FAILURE**: Enable for debugging flaky tests
9. **STRUCTURED OUTPUT**: JSON logs for automation

---

## 9. Quick Reference

### Core Commands
```bash
npx playwright test                    # All tests
npx playwright test --ui              # UI mode
npx playwright test --debug            # Debug mode
npx playwright codegen https://example.com  # Record actions
cd {baseDir} && node run.js /tmp/script.js  # Execute script
```

### MAIS+ Viewport Standards
```javascript
const MAIS_VIEWPORTS = {
  desktop: { width: 1920, height: 1080 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 375, height: 667 }
};
```

---

## 10. Decision Checklist

Before implementing:
- [ ] Dev server detected/prompted?
- [ ] Target URL confirmed?
- [ ] Viewport(s) specified (MAIS+ standards)?
- [ ] Script location: `/tmp`?
- [ ] Evidence strategy defined?
- [ ] Selector strategy: data-testid first?
- [ ] Headless mode: false (default)?

---

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*mais-playwright v2.2 | MAIS+ Framework | Browser Automation*
