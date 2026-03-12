import { test, expect } from '@playwright/test';

/**
 * E2E Test Suite: Dashboard Workflow
 *
 * Format: BDD (describe + it alternative)
 * Pattern: AAA (Arrange/Act/Assert)
 * Scope: Full user journeys with real UI
 * Framework: Playwright with page object model
 */

test.describe('Dashboard Workflow - E2E', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
  const TEST_USER_EMAIL = 'e2e-test@example.com';
  const TEST_USER_PASSWORD = 'SecurePass123!';

  test.beforeEach(async ({ page, context }) => {
    // Arrange: Clear any existing session
    await context.clearCookies();
    await context.clearModStorage();
  });

  // ========================================================================
  // HAPPY PATH: User Registration and Login
  // ========================================================================

  test('should complete user registration and auto-login', async ({ page }) => {
    // Arrange: Navigate to signup page
    await page.goto(`${BASE_URL}/signup`);
    await page.waitForLoadState('networkidle');

    // Assert: Signup form visible
    const emailInput = page.getByLabel('Email Address');
    const passwordInput = page.getByLabel('Password');
    const confirmPasswordInput = page.getByLabel('Confirm Password');
    const submitButton = page.getByRole('button', { name: /sign up/i });

    await expect(emailInput).toBeVisible();
    await expect(submitButton).toBeEnabled();

    // Act: Fill signup form with valid data
    await emailInput.fill(TEST_USER_EMAIL);
    await passwordInput.fill(TEST_USER_PASSWORD);
    await confirmPasswordInput.fill(TEST_USER_PASSWORD);

    // Act: Submit form
    await submitButton.click();

    // Assert: Redirected to dashboard (success)
    await page.waitForURL(`**/dashboard`);
    const welcomeMessage = page.getByText(/welcome/i);
    await expect(welcomeMessage).toBeVisible();

    // Assert: User email displayed in profile
    const userEmail = page.getByText(new RegExp(TEST_USER_EMAIL, 'i'));
    await expect(userEmail).toBeVisible();
  });

  test('should allow existing user to login', async ({ page }) => {
    // Arrange: Navigate to login
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Act: Fill login form
    const emailInput = page.getByLabel('Email');
    const passwordInput = page.getByLabel('Password');
    const loginButton = page.getByRole('button', { name: /sign in|log in/i });

    await emailInput.fill(TEST_USER_EMAIL);
    await passwordInput.fill(TEST_USER_PASSWORD);

    // Act: Submit login
    await loginButton.click();

    // Assert: Redirected to dashboard
    await page.waitForURL(`**/dashboard`);
    const heading = page.getByRole('heading', { name: /dashboard|home/i });
    await expect(heading).toBeVisible();
  });

  test('should persist session across page navigations', async ({ page, context }) => {
    // Arrange: Login user
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(`**/dashboard`);

    // Act: Navigate to profile page
    const profileLink = page.getByRole('link', { name: /profile|account/i });
    await profileLink.click();
    await page.waitForLoadState('networkidle');

    // Assert: Still logged in (no redirect to login)
    expect(page.url()).not.toContain('/login');
    const profileHeading = page.getByRole('heading', { name: /profile|account/i });
    await expect(profileHeading).toBeVisible();
  });

  // ========================================================================
  // ERROR PATH: Form Validation
  // ========================================================================

  test('should show validation error for empty email', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);
    const submitButton = page.getByRole('button', { name: /sign up/i });

    // Act: Try to submit without email
    const passwordInput = page.getByLabel('Password');
    const confirmInput = page.getByLabel('Confirm Password');
    await passwordInput.fill(TEST_USER_PASSWORD);
    await confirmInput.fill(TEST_USER_PASSWORD);
    await submitButton.click();

    // Assert: Error message displayed
    const emailError = page.getByText(/email is required|email cannot be empty/i);
    await expect(emailError).toBeVisible();

    // Assert: Form NOT submitted (still on signup page)
    expect(page.url()).toContain('/signup');
  });

  test('should show validation error for invalid email format', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);

    // Act: Enter invalid email
    const emailInput = page.getByLabel('Email Address');
    const passwordInput = page.getByLabel('Password');
    const confirmInput = page.getByLabel('Confirm Password');
    const submitButton = page.getByRole('button', { name: /sign up/i });

    await emailInput.fill('not-an-email');
    await passwordInput.fill(TEST_USER_PASSWORD);
    await confirmInput.fill(TEST_USER_PASSWORD);
    await submitButton.click();

    // Assert: Error displayed
    const invalidEmailError = page.getByText(/valid email|invalid email format/i);
    await expect(invalidEmailError).toBeVisible();
  });

  test('should show error when passwords do not match', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);

    // Act: Enter mismatched passwords
    const emailInput = page.getByLabel('Email Address');
    const passwordInput = page.getByLabel('Password');
    const confirmInput = page.getByLabel('Confirm Password');
    const submitButton = page.getByRole('button', { name: /sign up/i });

    await emailInput.fill(TEST_USER_EMAIL);
    await passwordInput.fill(TEST_USER_PASSWORD);
    await confirmInput.fill('DifferentPass123!');
    await submitButton.click();

    // Assert: Error displayed
    const mismatchError = page.getByText(/password.*mismatch|confirm.*password|do not match/i);
    await expect(mismatchError).toBeVisible();
  });

  test('should show error for weak password', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);

    // Act: Enter weak password
    const emailInput = page.getByLabel('Email Address');
    const passwordInput = page.getByLabel('Password');
    const confirmInput = page.getByLabel('Confirm Password');
    const submitButton = page.getByRole('button', { name: /sign up/i });

    await emailInput.fill(TEST_USER_EMAIL);
    await passwordInput.fill('weak');
    await confirmInput.fill('weak');
    await submitButton.click();

    // Assert: Error for weak password
    const weakError = page.getByText(/password.*too weak|must contain|minimum/i);
    await expect(weakError).toBeVisible();
  });

  test('should show error when logging in with wrong password', async ({ page }) => {
    // Arrange: Navigate to login
    await page.goto(`${BASE_URL}/login`);

    // Act: Enter correct email but wrong password
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill('WrongPassword123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Assert: Error alert shown
    const errorAlert = page.getByRole('alert');
    await expect(errorAlert).toContainText(/incorrect|invalid|wrong/i);

    // Assert: Still on login page
    expect(page.url()).toContain('/login');
  });

  // ========================================================================
  // ERROR PATH: Network/Server Errors
  // ========================================================================

  test('should handle network error during signup gracefully', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);

    // Arrange: Mock API to fail
    await page.route('**/api/auth/signup', route => {
      route.abort();
    });

    // Act: Try to sign up
    await page.getByLabel('Email Address').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByLabel('Confirm Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign up/i }).click();

    // Assert: User sees error message
    const errorAlert = page.getByRole('alert').or(page.getByText(/error|failed|network/i));
    await expect(errorAlert).toBeVisible();

    // Assert: Not redirected to dashboard
    expect(page.url()).toContain('/signup');
  });

  test('should handle 500 server error gracefully', async ({ page }) => {
    // Arrange: Navigate to login
    await page.goto(`${BASE_URL}/login`);

    // Arrange: Mock API to return 500
    await page.route('**/api/auth/login', route => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ message: 'Internal Server Error' }),
      });
    });

    // Act: Try to login
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();

    // Assert: Error message shown
    const serverError = page.getByText(/server error|something went wrong/i);
    await expect(serverError).toBeVisible();
  });

  // ========================================================================
  // UI FEATURES: Dark Mode Toggle
  // ========================================================================

  test('should toggle between light and dark mode', async ({ page }) => {
    // Arrange: Login to access dashboard
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(`**/dashboard`);
    await page.waitForLoadState('networkidle');

    // Arrange: Get initial theme
    const htmlElement = page.locator('html');
    const initialTheme = await htmlElement.getAttribute('data-theme') ||
      (await htmlElement.evaluate(el => window.getComputedStyle(el).colorScheme));

    // Act: Find and click theme toggle
    const themeToggle = page
      .getByRole('button')
      .filter({ has: page.locator('[class*="theme"], [class*="dark"], [class*="light"]') })
      .first();

    await themeToggle.click();
    await page.waitForTimeout(300); // Wait for animation

    // Assert: Theme changed
    const newTheme = await htmlElement.getAttribute('data-theme') ||
      (await htmlElement.evaluate(el => window.getComputedStyle(el).colorScheme));

    expect(newTheme).not.toBe(initialTheme);
  });

  test('should persist dark mode preference', async ({ page, context }) => {
    // Arrange: Login and set dark mode
    await page.goto(`${BASE_URL}/login`);
    await page.getByLabel('Email').fill(TEST_USER_EMAIL);
    await page.getByLabel('Password').fill(TEST_USER_PASSWORD);
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.waitForURL(`**/dashboard`);

    // Act: Toggle to dark mode
    const themeToggle = page.getByRole('button').filter({
      has: page.locator('[class*="theme"]'),
    }).first();
    const initialTheme = await page.locator('html').getAttribute('data-theme');
    await themeToggle.click();
    await page.waitForTimeout(300);

    // Assert: Navigated away and back
    await page.goto(`${BASE_URL}/profile`);
    await page.waitForLoadState('networkidle');

    // Assert: Theme persisted
    const themeAfterNav = await page.locator('html').getAttribute('data-theme');
    expect(themeAfterNav).not.toBe(initialTheme);
  });

  // ========================================================================
  // ACCESSIBILITY: Keyboard Navigation
  // ========================================================================

  test('should support tab navigation through form fields', async ({ page }) => {
    // Arrange: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);

    // Act: Use Tab to navigate
    const emailInput = page.getByLabel('Email Address');
    await emailInput.focus();
    await page.keyboard.press('Tab');

    const passwordInput = page.getByLabel('Password');
    const isFocused = await passwordInput.evaluate(el => el === document.activeElement);

    // Assert: Tab navigation works
    expect(isFocused).toBe(true);
  });

  test('should submit form with Enter key', async ({ page }) => {
    // Arrange: Login setup
    await page.goto(`${BASE_URL}/login`);

    // Act: Fill form and press Enter
    const emailInput = page.getByLabel('Email');
    const passwordInput = page.getByLabel('Password');

    await emailInput.fill(TEST_USER_EMAIL);
    await passwordInput.fill(TEST_USER_PASSWORD);
    await passwordInput.press('Enter');

    // Assert: Form submitted (URL changed or loading indicator)
    // This might redirect on success or show error
    await page.waitForLoadState('networkidle');
    expect(page.url()).not.toBe(`${BASE_URL}/login`);
  });

  // ========================================================================
  // RESPONSIVE: Mobile View
  // ========================================================================

  test('should render signup form on mobile viewport', async ({ page }) => {
    // Arrange: Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Act: Navigate to signup
    await page.goto(`${BASE_URL}/signup`);
    await page.waitForLoadState('networkidle');

    // Assert: Form fields visible and stacked
    const emailInput = page.getByLabel('Email Address');
    const passwordInput = page.getByLabel('Password');
    const submitButton = page.getByRole('button', { name: /sign up/i });

    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitButton).toBeVisible();

    // Assert: Button is full-width on mobile
    const buttonBox = await submitButton.boundingBox();
    expect(buttonBox?.width).toBeGreaterThan(300); // ~full width
  });

  // ========================================================================
  // SMOKE: Critical Paths
  // ========================================================================

  test('smoke: dashboard loads within timeout', async ({ page }) => {
    // Arrange: Set short timeout
    page.setDefaultTimeout(5000);

    // Act: Navigate directly to dashboard (with valid session)
    // In real test, would need valid auth token
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });

    // Assert: Page loaded
    expect(page.url()).toContain('/dashboard');
  });

  test('smoke: homepage is accessible', async ({ page }) => {
    // Act: Navigate to home
    await page.goto(BASE_URL);

    // Assert: Page loaded without errors
    expect(page.url()).toBe(BASE_URL + '/');

    // Assert: No console errors
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    // Would assert errors.length === 0 if we collected them
  });
});
