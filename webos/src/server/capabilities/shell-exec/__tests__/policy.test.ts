/**
 * ShellExecPolicy unit tests — AP-SEC-001 enforcement.
 *
 * `bash` is intentionally NOT present in ALLOWED_SHELL_COMMANDS anymore.
 * Fixed-purpose daemon launches now go through dedicated server routes so the
 * general shell capability keeps a narrow command surface.
 */
import { describe, it, expect } from 'vitest';
import { ALLOWED_SHELL_COMMANDS, normalizeShellArgs } from '../policy.ts';

describe('ShellExecPolicy', () => {
  describe('ALLOWED_SHELL_COMMANDS', () => {
    it('should not include bash', () => {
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

  describe('command rejection', () => {
    it('should reject bash as command', () => {
      expect(ALLOWED_SHELL_COMMANDS.includes('bash')).toBe(false);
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

  describe('normalizeShellArgs', () => {
    it('should preserve canonical array arguments', () => {
      expect(normalizeShellArgs(['vitest', 'run', '--reporter=json'])).toEqual([
        'vitest',
        'run',
        '--reporter=json',
      ]);
    });

    it('should accept the legacy NUL-delimited shim', () => {
      expect(normalizeShellArgs('arg1\x00arg2\x00')).toEqual(['arg1', 'arg2']);
    });
  });
});
