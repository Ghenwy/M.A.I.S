import { describe, it, expect } from 'vitest';
import {
  isPassiveDir,
  filterPassiveDirs,
  PASSIVE_DIR_LIST,
} from '@domain/rules/passive-dir-rules.js';

describe('passive-dir-rules', () => {
  describe('isPassiveDir', () => {
    it('should return true for node_modules', () => {
      expect(isPassiveDir('node_modules')).toBe(true);
    });

    it('should return true for dist', () => {
      expect(isPassiveDir('dist')).toBe(true);
    });

    it('should return true for .git', () => {
      expect(isPassiveDir('.git')).toBe(true);
    });

    it('should return false for src', () => {
      expect(isPassiveDir('src')).toBe(false);
    });

    it('should return false for unknown directory', () => {
      expect(isPassiveDir('myapp')).toBe(false);
    });
  });

  describe('filterPassiveDirs', () => {
    it('should filter out passive dirs from a list', () => {
      const dirs = ['src', 'node_modules', 'components', 'dist', 'utils'];
      const filtered = filterPassiveDirs(dirs);
      expect(filtered).toEqual(['src', 'components', 'utils']);
    });

    it('should return all if no passive dirs present', () => {
      const dirs = ['src', 'components', 'services'];
      const filtered = filterPassiveDirs(dirs);
      expect(filtered).toEqual(dirs);
    });
  });

  describe('PASSIVE_DIR_LIST', () => {
    it('should be a non-empty readonly array', () => {
      expect(PASSIVE_DIR_LIST.length).toBeGreaterThan(0);
    });

    it('should include standard passive directories', () => {
      expect(PASSIVE_DIR_LIST).toContain('node_modules');
      expect(PASSIVE_DIR_LIST).toContain('dist');
      expect(PASSIVE_DIR_LIST).toContain('.git');
    });
  });
});
