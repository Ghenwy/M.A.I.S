import { describe, it, expect } from 'vitest';
import { BracketMatcher } from '../BracketMatcher';

describe('BracketMatcher', () => {
  describe('findMatch — forward (opener to closer)', () => {
    it('should find matching ) for ( at position', () => {
      const text = '(hello)';
      const result = BracketMatcher.findMatch(text, 0);
      expect(result).toEqual({ open: 0, close: 6 });
    });

    it('should find matching ] for [ at position', () => {
      const text = '[1, 2, 3]';
      const result = BracketMatcher.findMatch(text, 0);
      expect(result).toEqual({ open: 0, close: 8 });
    });

    it('should find matching } for { at position', () => {
      const text = '{ key: val }';
      const result = BracketMatcher.findMatch(text, 0);
      expect(result).toEqual({ open: 0, close: 11 });
    });

    it('should handle nested brackets: ((()))', () => {
      const text = '((()))';
      const result = BracketMatcher.findMatch(text, 0);
      expect(result).toEqual({ open: 0, close: 5 });

      const inner = BracketMatcher.findMatch(text, 1);
      expect(inner).toEqual({ open: 1, close: 4 });

      const innermost = BracketMatcher.findMatch(text, 2);
      expect(innermost).toEqual({ open: 2, close: 3 });
    });

    it('should handle mixed brackets: ({[]})', () => {
      const text = '({[]})';
      const result = BracketMatcher.findMatch(text, 0);
      expect(result).toEqual({ open: 0, close: 5 });

      const curly = BracketMatcher.findMatch(text, 1);
      expect(curly).toEqual({ open: 1, close: 4 });

      const square = BracketMatcher.findMatch(text, 2);
      expect(square).toEqual({ open: 2, close: 3 });
    });
  });

  describe('findMatch — backward (closer to opener)', () => {
    it('should find matching ( for ) at position', () => {
      const text = '(hello)';
      const result = BracketMatcher.findMatch(text, 6);
      expect(result).toEqual({ open: 0, close: 6 });
    });

    it('should find matching [ for ] at position', () => {
      const text = '[x]';
      const result = BracketMatcher.findMatch(text, 2);
      expect(result).toEqual({ open: 0, close: 2 });
    });

    it('should find matching { for } at position', () => {
      const text = '{ a }';
      const result = BracketMatcher.findMatch(text, 4);
      expect(result).toEqual({ open: 0, close: 4 });
    });
  });

  describe('findMatch — edge cases', () => {
    it('should return null for unmatched bracket', () => {
      const text = '(hello';
      expect(BracketMatcher.findMatch(text, 0)).toBeNull();
    });

    it('should return null for non-bracket character', () => {
      const text = 'hello';
      expect(BracketMatcher.findMatch(text, 2)).toBeNull();
    });

    it('should return null for position out of range', () => {
      const text = '(x)';
      expect(BracketMatcher.findMatch(text, -1)).toBeNull();
      expect(BracketMatcher.findMatch(text, 100)).toBeNull();
    });

    it('should handle brackets inside strings (skip)', () => {
      const text = '"(" + x + ")"';
      // Position 0 is ", not a bracket
      expect(BracketMatcher.findMatch(text, 0)).toBeNull();
      // Position 1 is ( inside a string — should return null
      expect(BracketMatcher.findMatch(text, 1)).toBeNull();
    });

    it('should handle escaped quotes in strings', () => {
      const text = '"\\\"(" + (x)';
      // The ( at position after the string should match
      const parenPos = text.indexOf('(', text.indexOf('+'));
      if (parenPos !== -1) {
        const result = BracketMatcher.findMatch(text, parenPos);
        expect(result).not.toBeNull();
        if (result) {
          expect(result.open).toBe(parenPos);
        }
      }
    });
  });
});
