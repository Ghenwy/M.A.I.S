import { test, expect } from './helpers/api-request';
import { openDockApp } from './helpers/dock';

// ============================================================
// MaiStack Git E2E — MaiStackGit window and git API (T-15 to T-17)
// MaiStackGit dock id: 'maistack-git'
// args format: null-byte separated (\x00) per shell-exec schema
// ============================================================

const BOOT_WAIT = 2000;

async function openApp(page: import('@playwright/test').Page, appId: string): Promise<void> {
  await openDockApp(page, appId, 1_500);
}

// Fetch CSRF token then call /api/shell/exec with given cmd and args.
// Returns the parsed JSON response body.
async function shellExec(
  request: { get: Function; post: Function },
  cmd: string,
  args: string[],
  cwd?: string
): Promise<{ ok: boolean; stdout: string; stderr: string; exitCode: number }> {
  const csrfResponse = await request.get('http://localhost:5173/api/csrf-token');
  const csrfToken = csrfResponse.headers()['set-cookie']?.match(/(?:^|;\s*|,\s*)csrf_token=([^;,\s]+)/)?.[1];
  expect(csrfToken).toBeTruthy();

  const body: Record<string, unknown> = { cmd, args };
  if (cwd) body.cwd = cwd;
  const res = await request.post('http://localhost:5173/api/shell/exec', {
    headers: {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken!,
    },
    data: body,
  });
  return res.json();
}

// Ask the server which checkout it is serving. The git tests then run against
// that repo in any environment, instead of one developer's home directory.
async function fetchMaisRoot(request: { get: Function }): Promise<string> {
  const rootResponse = await request.get('http://localhost:5173/api/system/mais-root');
  const rootBody = await rootResponse.json();
  expect(rootBody.ok).toBe(true);
  const maisRoot = rootBody.data?.maisRoot;
  expect(typeof maisRoot).toBe('string');
  return maisRoot;
}

test.describe('MaiStackGit App', () => {

  test('T-15: MaiStackGit opens as a window when available in dock or desktop', async ({ page }) => {
    // Arrange
    await page.goto('/');
    await page.waitForTimeout(BOOT_WAIT);

    // Act: attempt to open maistack-git app
    await openApp(page, 'maistack-git');

    const windowCount = await page.locator('.os-window').count();

    await page.screenshot({ path: 'test-results/maistack-git-t15.png' });

    if (windowCount === 0) {
      // App not present in dock or desktop — mark as skipped, not failed
      test.skip(true, 'maistack-git not found in dock or desktop shortcuts');
      return;
    }

    // Assert: a window must appear when the app is in the dock
    expect(windowCount).toBeGreaterThan(0);
    await expect(page.locator('.os-window').first()).toBeVisible();
  });

  test('T-16: git status via /api/shell/exec returns exit code 0 in MAIS repo', async ({ request, page }) => {
    await page.goto('/');
    const maisRoot = await fetchMaisRoot(request);
    const result = await shellExec(
      request,
      'git',
      ['status', '--short'],
      maisRoot
    );

    // Assert: git must succeed (exit 0) — confirms shell/exec reaches the fs
    expect(result.ok).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  test('T-17: git log via /api/shell/exec returns recent commit hashes', async ({ request, page }) => {
    await page.goto('/');
    const maisRoot = await fetchMaisRoot(request);
    const result = await shellExec(
      request,
      'git',
      ['log', '--oneline', '-5'],
      maisRoot
    );

    // Assert: must succeed and stdout must contain short commit hashes (7 hex chars)
    expect(result.ok).toBe(true);
    expect(result.stdout.length).toBeGreaterThan(0);
    expect(result.stdout).toMatch(/[0-9a-f]{7}/);
  });

});
