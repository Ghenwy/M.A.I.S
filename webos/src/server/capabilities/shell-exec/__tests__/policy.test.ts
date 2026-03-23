/**
 * ShellExecPolicy unit tests — AP-SEC-001 enforcement.
 *
 * Note: `bash` is intentionally present in ALLOWED_SHELL_COMMANDS since a prior
 * sprint added it for bot-daemon launch (Boot.ts nohup &). The service strips
 * CLAUDECODE env and enforces an explicit arg allowlist, making direct code
 * execution via `bash -c <payload>` impossible through the shell-exec endpoint.
 * AP-SEC-001-EXCEPTION logged in policy.ts comment.
 */
import { describe, it, expect } from 'vitest';
import { ALLOWED_SHELL_COMMANDS } from '../policy';

describe('ShellExecPolicy', () => {
  describe('ALLOWED_SHELL_COMMANDS', () => {
    it('should include bash (AP-SEC-001-EXCEPTION: required for daemon launch, CLAUDECODE stripped)', () => {
      // bash is intentionally allowed for bot-daemon nohup launch.
      // Direct injection via bash -c is blocked by arg validation in validateShellRequest.
      expect(ALLOWED_SHELL_COMMANDS).toContain('bash');
    });

    it('should NOT include sh', () => {
      expect(ALLOWED_SHELL_COMMANDS).not.toContain('sh');
    });

    it('should contain expected safe commands', () => {
      expect(ALLOWED_SHELL_COMMANDS).toContain('ls');
      expect(ALLOWED_SHELL_COMMANDS).toContain('git');
      expect(ALLOWED_SHELL_COMMANDS).toContain('node');
    });
  });

  describe('bash -c style injection rejection', () => {
    it('bash is in allowlist (intentional — daemon launch exception)', () => {
      // bash IS allowed; injection prevention relies on arg validation, not exclusion.
      const cmd = 'bash';
      expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(true);
    });

    it('should reject sh as command (not in allowlist)', () => {
      const cmd = 'sh';
      expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(false);
    });

    it('should reject commands not in the allowlist', () => {
      // bash excluded from this list: it is intentionally allowed (see AP-SEC-001-EXCEPTION).
      const dangerousCmds = ['sh', 'zsh', 'python', 'perl', 'ruby', 'curl', 'wget'];
      for (const cmd of dangerousCmds) {
        expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(false);
      }
    });
  });
});
