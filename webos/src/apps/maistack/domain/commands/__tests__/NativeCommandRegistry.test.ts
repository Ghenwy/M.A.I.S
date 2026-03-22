import { describe, it, expect } from 'vitest';
import { getNativeCommands, NATIVE_COMMANDS } from '../NativeCommandRegistry';

describe('NativeCommandRegistry', () => {
  describe('NATIVE_COMMANDS', () => {
    it('exports an array with at least 17 commands (AC-3.5)', () => {
      expect(NATIVE_COMMANDS.length).toBeGreaterThanOrEqual(17);
    });

    it('each entry has a non-empty name string', () => {
      for (const cmd of NATIVE_COMMANDS) {
        expect(typeof cmd.name).toBe('string');
        expect(cmd.name.trim().length).toBeGreaterThan(0);
      }
    });

    it('each entry has a non-empty description string', () => {
      for (const cmd of NATIVE_COMMANDS) {
        expect(typeof cmd.description).toBe('string');
        expect(cmd.description.trim().length).toBeGreaterThan(0);
      }
    });

    it('contains required known commands (AC-3.5)', () => {
      const names = NATIVE_COMMANDS.map((c) => c.name);
      const required = ['compact', 'clear', 'help', 'config', 'mcp'];
      for (const name of required) {
        expect(names).toContain(name);
      }
    });

    it('contains all 17 specified commands (AC-3.5)', () => {
      const names = NATIVE_COMMANDS.map((c) => c.name);
      const specified = [
        'compact',
        'clear',
        'help',
        'config',
        'context',
        'init',
        'login',
        'logout',
        'status',
        'doctor',
        'permissions',
        'terminal-setup',
        'listen',
        'mcp',
        'memory',
        'review',
        'cost',
      ];
      for (const name of specified) {
        expect(names).toContain(name);
      }
    });

    it('has no duplicate names', () => {
      const names = NATIVE_COMMANDS.map((c) => c.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });
  });

  describe('getNativeCommands()', () => {
    it('returns the same array as NATIVE_COMMANDS', () => {
      const result = getNativeCommands();
      expect(result).toEqual(NATIVE_COMMANDS);
    });

    it('returns array with length >= 17', () => {
      expect(getNativeCommands().length).toBeGreaterThanOrEqual(17);
    });

    it('each entry has name and description', () => {
      for (const cmd of getNativeCommands()) {
        expect(cmd.name).toBeTruthy();
        expect(cmd.description).toBeTruthy();
      }
    });
  });
});
