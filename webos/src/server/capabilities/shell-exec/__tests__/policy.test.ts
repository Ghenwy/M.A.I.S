/**
 * ShellExecPolicy unit tests — AP-SEC-001 enforcement.
 * Verifies that the shell command allowlist excludes `bash` to prevent
 * arbitrary command execution via `bash -c <payload>`.
 */
import { describe, it, expect } from 'vitest';
import { ALLOWED_SHELL_COMMANDS } from '../policy';

describe('ShellExecPolicy', () => {
  describe('ALLOWED_SHELL_COMMANDS', () => {
    it('should NOT include bash (AP-SEC-001: prevents arbitrary shell execution)', () => {
      expect(ALLOWED_SHELL_COMMANDS).not.toContain('bash');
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
    it('should reject bash as command (not in allowlist)', () => {
      // Simulates validateShellRequest allowlist check logic.
      // A `bash -c "rm -rf /"` attack must fail the allowlist gate.
      const cmd = 'bash';
      expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(false);
    });

    it('should reject sh as command (not in allowlist)', () => {
      const cmd = 'sh';
      expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(false);
    });

    it('should reject commands not in the allowlist', () => {
      const dangerousCmds = ['bash', 'sh', 'zsh', 'python', 'perl', 'ruby', 'curl', 'wget'];
      for (const cmd of dangerousCmds) {
        expect(ALLOWED_SHELL_COMMANDS.includes(cmd)).toBe(false);
      }
    });
  });
});
