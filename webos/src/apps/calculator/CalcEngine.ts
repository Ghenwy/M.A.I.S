export class CalcEngine {
  private operators: Map<string, { precedence: number; rightAssociative: boolean }> = new Map([
    ['+', { precedence: 1, rightAssociative: false }],
    ['-', { precedence: 1, rightAssociative: false }],
    ['*', { precedence: 2, rightAssociative: false }],
    ['/', { precedence: 2, rightAssociative: false }],
    ['%', { precedence: 2, rightAssociative: false }],
    ['^', { precedence: 3, rightAssociative: true }],
  ]);

  private functions: Set<string> = new Set([
    'sin',
    'cos',
    'tan',
    'log',
    'ln',
    'sqrt',
    'factorial',
    'abs',
  ]);

  evaluate(expression: string): number {
    try {
      if (!expression.trim()) return 0;

      const tokens = this.tokenize(expression);
      const rpn = this.shuntingYard(tokens);
      return this.evaluateRPN(rpn);
    } catch (e) {
      throw new Error(e instanceof Error ? e.message : 'Invalid expression');
    }
  }

  private tokenize(expression: string): string[] {
    const tokens: string[] = [];
    let current = '';
    const expr = expression.replace(/\s+/g, '');

    for (let i = 0; i < expr.length; i++) {
      const char = expr[i];

      if (/\d/.test(char) || char === '.') {
        current += char;
      } else if (char === '(') {
        if (current) tokens.push(current);
        tokens.push('(');
        current = '';
      } else if (char === ')') {
        if (current) tokens.push(current);
        tokens.push(')');
        current = '';
      } else if (this.operators.has(char)) {
        if (current) tokens.push(current);
        tokens.push(char);
        current = '';
      } else if (/[a-z]/.test(char)) {
        current += char;
      }
    }

    if (current) tokens.push(current);
    return tokens;
  }

  private getOperatorInfo(token: string): { precedence: number; rightAssociative: boolean } {
    const operator = this.operators.get(token);
    if (!operator) {
      throw new Error(`Unknown operator: ${token}`);
    }
    return operator;
  }

  private popStackValue<T>(stack: T[], message: string): T {
    const value = stack.pop();
    if (value === undefined) {
      throw new Error(message);
    }
    return value;
  }

  private shuntingYard(tokens: string[]): string[] {
    const output: string[] = [];
    const stack: string[] = [];

    for (const token of tokens) {
      if (this.isNumber(token)) {
        output.push(token);
      } else if (this.functions.has(token)) {
        stack.push(token);
      } else if (this.operators.has(token)) {
        const opInfo = this.getOperatorInfo(token);
        while (stack.length > 0) {
          const top = stack[stack.length - 1];
          const topInfo = this.operators.has(top) ? this.getOperatorInfo(top) : null;
          if (
            topInfo &&
            ((!opInfo.rightAssociative &&
              topInfo.precedence >= opInfo.precedence) ||
              (opInfo.rightAssociative &&
                topInfo.precedence > opInfo.precedence))
          ) {
            output.push(this.popStackValue(stack, 'Invalid operator stack'));
          } else {
            break;
          }
        }
        stack.push(token);
      } else if (token === '(') {
        stack.push(token);
      } else if (token === ')') {
        while (stack.length > 0 && stack[stack.length - 1] !== '(') {
          output.push(this.popStackValue(stack, 'Mismatched parentheses'));
        }
        if (stack.length === 0) throw new Error('Mismatched parentheses');
        this.popStackValue(stack, 'Mismatched parentheses'); // Remove '('

        if (stack.length > 0 && this.functions.has(stack[stack.length - 1])) {
          output.push(this.popStackValue(stack, 'Missing function token'));
        }
      }
    }

    while (stack.length > 0) {
      const top = this.popStackValue(stack, 'Mismatched parentheses');
      if (top === '(' || top === ')') throw new Error('Mismatched parentheses');
      output.push(top);
    }

    return output;
  }

  private evaluateRPN(tokens: string[]): number {
    const stack: number[] = [];

    for (const token of tokens) {
      if (this.isNumber(token)) {
        stack.push(parseFloat(token));
      } else if (this.functions.has(token)) {
        const operand = stack.pop();
        if (operand === undefined) throw new Error('Invalid expression');
        stack.push(this.applyFunction(token, operand));
      } else if (this.operators.has(token)) {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error('Invalid expression');
        stack.push(this.applyOperator(token, a, b));
      }
    }

    if (stack.length !== 1) throw new Error('Invalid expression');
    return stack[0];
  }

  private applyOperator(op: string, a: number, b: number): number {
    switch (op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        if (b === 0) throw new Error('Division by zero');
        return a / b;
      case '%':
        if (b === 0) throw new Error('Division by zero');
        return a % b;
      case '^':
        return Math.pow(a, b);
      default:
        throw new Error(`Unknown operator: ${op}`);
    }
  }

  private applyFunction(fn: string, value: number): number {
    switch (fn) {
      case 'sin':
        return Math.sin((value * Math.PI) / 180);
      case 'cos':
        return Math.cos((value * Math.PI) / 180);
      case 'tan':
        return Math.tan((value * Math.PI) / 180);
      case 'sqrt':
        if (value < 0) throw new Error('Invalid operation');
        return Math.sqrt(value);
      case 'log':
        if (value <= 0) throw new Error('Invalid operation');
        return Math.log10(value);
      case 'ln':
        if (value <= 0) throw new Error('Invalid operation');
        return Math.log(value);
      case 'abs':
        return Math.abs(value);
      case 'factorial':
        if (value < 0 || !Number.isInteger(value)) throw new Error('Invalid operation');
        if (value === 0) return 1;
        let result = 1;
        for (let i = 2; i <= value; i++) {
          result *= i;
        }
        return result;
      default:
        throw new Error(`Unknown function: ${fn}`);
    }
  }

  private isNumber(token: string): boolean {
    return !isNaN(parseFloat(token));
  }

  getConstant(name: string): number {
    switch (name) {
      case 'pi':
        return Math.PI;
      case 'e':
        return Math.E;
      default:
        throw new Error(`Unknown constant: ${name}`);
    }
  }
}
