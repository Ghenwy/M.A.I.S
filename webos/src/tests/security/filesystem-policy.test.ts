// @vitest-environment node
/**
 * ATDD Security Tests — C-02 + C-03 path traversal hardening.
 *
 * AC-SEC-02:  Root filesystem listing via `||  resolved === '/'` backdoor REMOVED.
 * AC-SEC-02b: ensurePathAllowed('/') returns a 403 CapabilityError (not null).
 * AC-SEC-02c: /etc/passwd is unreachable even without a symlink.
 * AC-SEC-03:  Symlink inside /tmp pointing to /etc/passwd is BLOCKED after
 *             the policy resolves symlinks via fs.realpathSync before comparing
 *             against ALLOWED_ROOTS.
 *
 * These tests MUST be GREEN after the C-02 + C-03 fixes are applied to
 * webos/src/server/capabilities/filesystem-read/policy.ts.
 */
import { describe, it, expect, afterAll } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { isPathAllowed, ensurePathAllowed } from '../../server/capabilities/filesystem-read/policy';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Absolute path to a temp symlink created during this test run. */
let symlinkPath: string | null = null;

function expectCapabilityError(
  result: ReturnType<typeof ensurePathAllowed>
): Exclude<ReturnType<typeof ensurePathAllowed>, null> {
  expect(result).not.toBeNull();
  if (result === null) {
    throw new Error('Expected filesystem policy error');
  }
  return result;
}

afterAll(() => {
  // Clean up the symlink if it was created.
  if (symlinkPath) {
    try {
      fs.unlinkSync(symlinkPath);
    } catch {
      // best-effort
    }
    symlinkPath = null;
  }
});

// ---------------------------------------------------------------------------
// AC-SEC-02: `|| resolved === '/'` backdoor removed
// ---------------------------------------------------------------------------

describe('AC-SEC-02: root filesystem backdoor removed', () => {
  it('isPathAllowed("/") returns false — root is not in ALLOWED_ROOTS', () => {
    // Before fix: returned true due to `|| resolved === '/'`
    // After fix: must return false
    expect(isPathAllowed('/')).toBe(false);
  });

  it('isPathAllowed("/etc") returns false', () => {
    expect(isPathAllowed('/etc')).toBe(false);
  });

  it('isPathAllowed("/home/user/file.txt") still returns true — ALLOWED_ROOTS intact', () => {
    expect(isPathAllowed('/home/user/file.txt')).toBe(true);
  });

  it('isPathAllowed("/tmp/workfile") still returns true', () => {
    expect(isPathAllowed('/tmp/workfile')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// AC-SEC-02b: ensurePathAllowed('/') returns 403 error object
// ---------------------------------------------------------------------------

describe('AC-SEC-02b: ensurePathAllowed("/") produces 403 error', () => {
  it('returns a CapabilityError with http_status 403', () => {
    const result = expectCapabilityError(ensurePathAllowed('/'));
    expect(result.code).toBe('FS_PATH_FORBIDDEN');
    expect(result.http_status).toBe(403);
    expect(result.message).toBe('Path not allowed');
  });

  it('returns null (allowed) for /home/eco-user', () => {
    const result = ensurePathAllowed('/home/eco-user');
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// AC-SEC-02c: /etc/passwd is blocked without any symlink
// ---------------------------------------------------------------------------

describe('AC-SEC-02c: /etc/passwd is unreachable', () => {
  it('isPathAllowed("/etc/passwd") returns false', () => {
    expect(isPathAllowed('/etc/passwd')).toBe(false);
  });

  it('ensurePathAllowed("/etc/passwd") returns 403', () => {
    const result = expectCapabilityError(ensurePathAllowed('/etc/passwd'));
    expect(result.http_status).toBe(403);
  });
});

// ---------------------------------------------------------------------------
// AC-SEC-03: symlink inside /tmp pointing to /etc/passwd is BLOCKED
// ---------------------------------------------------------------------------

describe('AC-SEC-03: symlink traversal blocked via realpathSync resolution', () => {
  it('symlink in /tmp pointing to /etc/passwd is denied after symlink resolution', () => {
    // Create a symlink: /tmp/sec-test-symlink-<pid> -> /etc/passwd
    const tmpDir = os.tmpdir(); // typically /tmp
    const linkName = `sec-test-symlink-${process.pid}-${Date.now()}`;
    symlinkPath = path.join(tmpDir, linkName);

    try {
      fs.symlinkSync('/etc/passwd', symlinkPath);
    } catch (err: unknown) {
      // If symlink creation fails (e.g. tmpdir is not /tmp), skip this test.
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === 'EPERM' || nodeErr.code === 'EACCES') {
        console.warn('[AC-SEC-03] Skipping: cannot create symlink in', tmpDir);
        return;
      }
      throw err;
    }

    // The symlink path itself starts with /tmp — naive check would ALLOW it.
    // After C-03 fix (realpathSync resolution), it must resolve to /etc/passwd
    // which is outside ALLOWED_ROOTS, so the policy must BLOCK it.
    const allowed = isPathAllowed(symlinkPath);
    expect(allowed).toBe(false);
  });

  it('ensurePathAllowed on the symlink returns 403', () => {
    // Only meaningful if the symlink was created in the previous test.
    if (!symlinkPath) {
      // Symlink was not created (EPERM), skip gracefully.
      return;
    }

    const result = ensurePathAllowed(symlinkPath);
    expect(expectCapabilityError(result).http_status).toBe(403);
  });

  it('a real file under /tmp is still allowed (no false positives)', () => {
    // Verify that a legitimate /tmp path that actually exists is NOT blocked.
    const tmpFile = path.join(os.tmpdir(), `sec-test-real-${process.pid}-${Date.now()}`);

    // Write a real file so realpathSync can resolve it.
    fs.writeFileSync(tmpFile, 'test');
    try {
      expect(isPathAllowed(tmpFile)).toBe(true);
    } finally {
      fs.unlinkSync(tmpFile);
    }
  });
});
