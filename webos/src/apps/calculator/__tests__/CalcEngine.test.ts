import { describe, it, expect } from 'vitest';
import { CalcEngine } from '../CalcEngine';

describe('CalcEngine', () => {
  const engine = new CalcEngine();

  describe('evaluate - basic arithmetic', () => {
    it('should evaluate simple addition', () => {
      expect(engine.evaluate('2 + 3')).toBe(5);
    });

    it('should evaluate simple subtraction', () => {
      expect(engine.evaluate('10 - 4')).toBe(6);
    });

    it('should evaluate simple multiplication', () => {
      expect(engine.evaluate('3 * 4')).toBe(12);
    });

    it('should evaluate simple division', () => {
      expect(engine.evaluate('12 / 3')).toBe(4);
    });

    it('should evaluate modulo operation', () => {
      expect(engine.evaluate('17 % 5')).toBe(2);
    });

    it('should evaluate power operation', () => {
      expect(engine.evaluate('2 ^ 3')).toBe(8);
    });
  });

  describe('evaluate - operator precedence', () => {
    it('should respect multiplication before addition', () => {
      expect(engine.evaluate('2 + 3 * 4')).toBe(14);
    });

    it('should respect multiplication before subtraction', () => {
      expect(engine.evaluate('10 - 2 * 3')).toBe(4);
    });

    it('should respect division before addition', () => {
      expect(engine.evaluate('8 / 2 + 1')).toBe(5);
    });

    it('should respect power before multiplication', () => {
      expect(engine.evaluate('2 * 3 ^ 2')).toBe(18);
    });

    it('should handle multiple operators with same precedence left-to-right', () => {
      expect(engine.evaluate('10 - 3 - 2')).toBe(5);
      expect(engine.evaluate('20 / 4 / 2')).toBe(2.5);
    });

    it('should handle power right-associativity', () => {
      expect(engine.evaluate('2 ^ 3 ^ 2')).toBe(512); // 2^(3^2) = 2^9 = 512
    });

    it('should handle complex expression with mixed operators', () => {
      // 2 + (3*4) - (5/2) = 2 + 12 - 2.5 = 11.5
      expect(engine.evaluate('2 + 3 * 4 - 5 / 2')).toBe(11.5);
    });
  });

  describe('evaluate - parentheses', () => {
    it('should evaluate expression with parentheses', () => {
      expect(engine.evaluate('(2 + 3) * 4')).toBe(20);
    });

    it('should evaluate nested parentheses', () => {
      expect(engine.evaluate('((2 + 3) * 4) + 1')).toBe(21);
    });

    it('should handle multiple parentheses groups', () => {
      expect(engine.evaluate('(2 + 3) * (4 + 5)')).toBe(45);
    });

    it('should override operator precedence with parentheses', () => {
      expect(engine.evaluate('2 * (3 + 4)')).toBe(14);
      expect(engine.evaluate('(2 + 3) ^ 2')).toBe(25);
    });
  });

  describe('evaluate - functions', () => {
    it('should evaluate sine in degrees', () => {
      expect(engine.evaluate('sin(0)')).toBe(0);
      expect(engine.evaluate('sin(90)')).toBeCloseTo(1, 5);
      expect(engine.evaluate('sin(180)')).toBeCloseTo(0, 5);
    });

    it('should evaluate cosine in degrees', () => {
      expect(engine.evaluate('cos(0)')).toBe(1);
      expect(engine.evaluate('cos(90)')).toBeCloseTo(0, 5);
      expect(engine.evaluate('cos(180)')).toBeCloseTo(-1, 5);
    });

    it('should evaluate tangent in degrees', () => {
      expect(engine.evaluate('tan(0)')).toBeCloseTo(0, 5);
      expect(engine.evaluate('tan(45)')).toBeCloseTo(1, 5);
    });

    it('should evaluate log (base 10)', () => {
      expect(engine.evaluate('log(1)')).toBe(0);
      expect(engine.evaluate('log(10)')).toBe(1);
      expect(engine.evaluate('log(100)')).toBe(2);
    });

    it('should evaluate natural logarithm', () => {
      expect(engine.evaluate('ln(1)')).toBe(0);
      expect(engine.evaluate('ln(2.71828)')).toBeCloseTo(1, 4);
    });

    it('should evaluate square root', () => {
      expect(engine.evaluate('sqrt(4)')).toBe(2);
      expect(engine.evaluate('sqrt(9)')).toBe(3);
      expect(engine.evaluate('sqrt(16)')).toBe(4);
    });

    it('should evaluate factorial', () => {
      expect(engine.evaluate('factorial(0)')).toBe(1);
      expect(engine.evaluate('factorial(1)')).toBe(1);
      expect(engine.evaluate('factorial(5)')).toBe(120);
      expect(engine.evaluate('factorial(10)')).toBe(3628800);
    });

    it('should evaluate absolute value', () => {
      expect(engine.evaluate('abs(5)')).toBe(5);
      // Engine lacks unary minus — use subtraction to produce negative
      expect(engine.evaluate('abs(0 - 5)')).toBe(5);
      expect(engine.evaluate('abs(0 - 3.14)')).toBeCloseTo(3.14, 5);
    });

    it('should handle function with expression argument', () => {
      expect(engine.evaluate('sqrt(2 + 2)')).toBe(2);
      expect(engine.evaluate('sin(90 - 90)')).toBeCloseTo(0, 5);
    });

    it('should handle nested functions', () => {
      expect(engine.evaluate('abs(sin(0))')).toBe(0);
      expect(engine.evaluate('sqrt(abs(0 - 4))')).toBe(2);
    });

    it('should handle function in complex expression', () => {
      expect(engine.evaluate('sqrt(4) + 2')).toBe(4);
      expect(engine.evaluate('3 * factorial(3)')).toBe(18);
    });
  });

  describe('evaluate - constants', () => {
    it('should return pi constant', () => {
      expect(engine.getConstant('pi')).toBeCloseTo(Math.PI, 10);
    });

    it('should return e constant', () => {
      expect(engine.getConstant('e')).toBeCloseTo(Math.E, 10);
    });

    it('should throw error for unknown constant', () => {
      expect(() => engine.getConstant('unknown')).toThrow('Unknown constant');
    });
  });

  describe('evaluate - edge cases', () => {
    it('should return 0 for empty expression', () => {
      expect(engine.evaluate('')).toBe(0);
      expect(engine.evaluate('   ')).toBe(0);
    });

    it('should handle single number', () => {
      expect(engine.evaluate('42')).toBe(42);
      expect(engine.evaluate('3.14')).toBeCloseTo(3.14, 5);
    });

    it('should ignore whitespace in expression', () => {
      expect(engine.evaluate('2 + 3')).toBe(5);
      expect(engine.evaluate('2+3')).toBe(5);
      expect(engine.evaluate('  2  +  3  ')).toBe(5);
    });

    it('should handle decimal numbers', () => {
      expect(engine.evaluate('1.5 + 2.5')).toBe(4);
      expect(engine.evaluate('0.1 + 0.2')).toBeCloseTo(0.3, 10);
    });

    it('should handle negative results', () => {
      expect(engine.evaluate('2 - 5')).toBe(-3);
      expect(engine.evaluate('0 - 10')).toBe(-10);
    });

    it('should handle zero as operand', () => {
      expect(engine.evaluate('0 + 5')).toBe(5);
      expect(engine.evaluate('5 * 0')).toBe(0);
      expect(engine.evaluate('0 - 5')).toBe(-5);
    });
  });

  describe('evaluate - division by zero error', () => {
    it('should throw error on division by zero', () => {
      expect(() => engine.evaluate('5 / 0')).toThrow('Division by zero');
    });

    it('should throw error on modulo by zero', () => {
      expect(() => engine.evaluate('5 % 0')).toThrow('Division by zero');
    });

    it('should throw error on division by zero in expression', () => {
      expect(() => engine.evaluate('2 + 5 / 0')).toThrow('Division by zero');
    });

    it('should throw error on modulo by zero in expression', () => {
      expect(() => engine.evaluate('10 * (5 % 0)')).toThrow('Division by zero');
    });
  });

  describe('evaluate - sqrt of negative', () => {
    it('should throw error on sqrt of negative number', () => {
      // Use subtraction to produce negative (engine lacks unary minus)
      expect(() => engine.evaluate('sqrt(0 - 4)')).toThrow('Invalid operation');
    });

    it('should throw error on sqrt of negative in expression', () => {
      expect(() => engine.evaluate('sqrt(2 - 5)')).toThrow('Invalid operation');
    });
  });

  describe('evaluate - logarithm errors', () => {
    it('should throw error on log of zero', () => {
      expect(() => engine.evaluate('log(0)')).toThrow('Invalid operation');
    });

    it('should throw error on log of negative', () => {
      expect(() => engine.evaluate('log(0 - 5)')).toThrow('Invalid operation');
    });

    it('should throw error on ln of zero', () => {
      expect(() => engine.evaluate('ln(0)')).toThrow('Invalid operation');
    });

    it('should throw error on ln of negative', () => {
      expect(() => engine.evaluate('ln(0 - 5)')).toThrow('Invalid operation');
    });
  });

  describe('evaluate - factorial errors', () => {
    it('should throw error on factorial of negative', () => {
      expect(() => engine.evaluate('factorial(0 - 1)')).toThrow('Invalid operation');
    });

    it('should throw error on factorial of non-integer', () => {
      expect(() => engine.evaluate('factorial(3.5)')).toThrow('Invalid operation');
    });

    it('should throw error on factorial of non-integer in expression', () => {
      expect(() => engine.evaluate('factorial(2 / 3)')).toThrow('Invalid operation');
    });
  });

  describe('evaluate - mismatched parentheses', () => {
    it('should throw error on missing closing parenthesis', () => {
      expect(() => engine.evaluate('(2 + 3')).toThrow('Mismatched parentheses');
    });

    it('should throw error on missing opening parenthesis', () => {
      expect(() => engine.evaluate('2 + 3)')).toThrow('Mismatched parentheses');
    });

    it('should throw error on multiple mismatched parentheses', () => {
      expect(() => engine.evaluate('((2 + 3)')).toThrow('Mismatched parentheses');
    });

    it('should throw error on reversed parentheses', () => {
      expect(() => engine.evaluate(')2 + 3(')).toThrow('Mismatched parentheses');
    });
  });

  describe('evaluate - invalid expressions', () => {
    it('should throw error on consecutive operators', () => {
      expect(() => engine.evaluate('2 + + 3')).toThrow('Invalid expression');
    });

    it('should throw error on operator without operand', () => {
      expect(() => engine.evaluate('+ 5')).toThrow('Invalid expression');
    });

    it('should throw error on trailing operator', () => {
      expect(() => engine.evaluate('5 +')).toThrow('Invalid expression');
    });

    it('should throw error on function without argument', () => {
      expect(() => engine.evaluate('sqrt()')).toThrow('Invalid expression');
    });

    it('should throw error on empty parentheses', () => {
      expect(() => engine.evaluate('()')).toThrow('Invalid expression');
    });

    it('should throw error on function with no operand', () => {
      expect(() => engine.evaluate('sin')).toThrow('Invalid expression');
    });
  });

  describe('evaluate - complex expressions', () => {
    it('should evaluate complex nested expression', () => {
      expect(engine.evaluate('((2 + 3) * (4 - 1)) / 5')).toBe(3);
    });

    it('should evaluate expression with multiple function calls', () => {
      expect(engine.evaluate('sqrt(9) + abs(0 - 2) + sqrt(4)')).toBe(7);
    });

    it('should evaluate expression with power and functions', () => {
      expect(engine.evaluate('2 ^ 3 + sqrt(16)')).toBe(12);
    });

    it('should evaluate factorial in complex expression', () => {
      expect(engine.evaluate('factorial(3) + factorial(2)')).toBe(8);
    });

    it('should evaluate expression with all operator types', () => {
      const result = engine.evaluate('2 ^ 3 * 4 / 2 + 10 - 5');
      expect(result).toBe(21);
    });
  });

  describe('evaluate - boundary and precision', () => {
    it('should handle very large numbers', () => {
      expect(engine.evaluate('1000000 * 1000000')).toBe(1000000000000);
    });

    it('should handle very small numbers', () => {
      expect(engine.evaluate('0.000001 + 0.000002')).toBeCloseTo(0.000003, 10);
    });

    it('should maintain precision in calculations', () => {
      expect(engine.evaluate('1 / 3 * 3')).toBeCloseTo(1, 10);
    });

    it('should handle deeply nested expressions', () => {
      expect(engine.evaluate('((((1 + 1) + 1) + 1) + 1)')).toBe(5);
    });
  });

  describe('evaluate - function special cases', () => {
    it('should handle sin of 30 degrees', () => {
      expect(engine.evaluate('sin(30)')).toBeCloseTo(0.5, 10);
    });

    it('should handle cos of 60 degrees', () => {
      expect(engine.evaluate('cos(60)')).toBeCloseTo(0.5, 10);
    });

    it('should handle log of fractional base', () => {
      expect(engine.evaluate('log(0.1)')).toBe(-1);
    });

    it('should handle factorial of zero', () => {
      expect(engine.evaluate('factorial(0)')).toBe(1);
    });

    it('should handle abs of zero', () => {
      expect(engine.evaluate('abs(0)')).toBe(0);
    });
  });
});
