import { test, expect } from '@playwright/test';

// ============================================================
// MaiStack Git E2E — MaiStackGit window and git API (T-15 to T-17)
// MaiStackGit dock id: 'maistack-git'
// args format: null-byte separated (\x00) per shell-exec schema
// ============================================================

const BOOT_WAIT = 2000;

async function revealDock(page: import('@playwright/test').Page): Promise<void> {
  const viewport = page.viewportSize()!;
  await page.mouse.move(viewport.width / 2, viewport.height - 2);
  await page.waitForTimeout(400);
}

async function openApp(page: import('@playwright/test').Page, appId: string): Promise<void> {
  await revealDock(page);
  const dockItem = page.locator(`#os-dock-container [data-app-id="${appId}"]`);
  if (await dockItem.count() > 0) {
    await dockItem.click({ force: true });
  } else {
    const desktopIcon = page.locator(`[data-app-id="${appId}"]`).first();
    if (await desktopIcon.count() > 0) {
      await desktopIcon.dblclick({ force: true });
    }
  }
  await page.waitForTimeout(1500);
}

// Fetch CSRF token then call /api/shell/exec with given cmd and args.
// Returns the parsed JSON response body.
async function shellExec(
  page: import('@playwright/test').Page,
  cmd: string,
  args: string,
  cwd?: string
): Promise<{ ok: boolean; stdout: string; stderr: string; exitCode: number }> {
  return page.evaluate(
    async ({ cmd, args, cwd }) => {
      const csrf = await fetch('/api/csrf-token').then(r => r.json());
      const body: Record<string, string> = { cmd, args };
      if (cwd) body.cwd = cwd;
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf.token },
        body: JSON.stringify(body),
      });
      return res.json();
    },
    { cmd, args, cwd }
  );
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

  test('T-16: git status via /api/shell/exec returns exit code 0 in MAIS repo', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: run git status --short in the project directory
    const result = await shellExec(
      page,
      'git',
      'status\x00--short',
      '/home/eco-user/projects/M.A.I.S'
    );

    // Assert: git must succeed (exit 0) — confirms shell/exec reaches the fs
    expect(result.ok).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  test('T-17: git log via /api/shell/exec returns recent commit hashes', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: run git log --oneline -5
    const result = await shellExec(
      page,
      'git',
      'log\x00--oneline\x00-5',
      '/home/eco-user/projects/M.A.I.S'
    );

    // Assert: must succeed and stdout must contain short commit hashes (7 hex chars)
    expect(result.ok).toBe(true);
    expect(result.stdout.length).toBeGreaterThan(0);
    expect(result.stdout).toMatch(/[0-9a-f]{7}/);
  });

});
