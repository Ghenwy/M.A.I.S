<script lang="ts">
  import { onMount } from 'svelte';
  import { CalcEngine } from './CalcEngine';
  import { CalcHistory } from './CalcHistory';

  let display = $state('0');
  let expression = $state('');
  let isScientific = $state(false);
  let showHistory = $state(false);
  let hasError = $state(false);
  let shakeAnimation = $state(false);

  const engine = new CalcEngine();
  const history = new CalcHistory();

  const standardButtons = [
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['0', '.', '=', '+'],
  ];

  const scientificButtons = [
    ['sin', 'cos', 'tan', '/'],
    ['log', 'ln', 'sqrt', '*'],
    ['(', ')', '^', '-'],
    ['pi', 'e', '=', '+'],
  ];

  function handleNumber(num: string) {
    if (hasError) {
      display = num;
      expression = num;
      hasError = false;
    } else {
      if (display === '0' && num !== '.') {
        display = num;
      } else if (num === '.' && display.includes('.')) {
        return;
      } else {
        display += num;
      }
      expression += num;
    }
  }

  function handleOperator(op: string) {
    if (hasError) return;

    if (display !== '' && display !== '0') {
      expression += op;
      display = '0';
    } else if (expression && !expression.endsWith(op)) {
      expression = expression.slice(0, -1) + op;
    }
  }

  function handleParenthesis(paren: string) {
    if (hasError) return;
    expression += paren;
    display = paren === '(' ? '0' : display;
  }

  function handleFunction(fn: string) {
    if (hasError) return;
    if (fn === 'pi') {
      const piValue = Math.PI.toString();
      expression += piValue;
      display = piValue;
    } else if (fn === 'e') {
      const eValue = Math.E.toString();
      expression += eValue;
      display = eValue;
    } else {
      expression += fn + '(';
      display = '0';
    }
  }

  function handleEquals() {
    if (!expression || hasError) return;

    try {
      const result = engine.evaluate(expression);
      history.add(expression, result);
      display = result.toString();
      expression = result.toString();
      hasError = false;
    } catch (error) {
      const isZeroDivision =
        error instanceof Error && error.message.includes('Division by zero');
      if (isZeroDivision) {
        shakeAnimation = true;
        setTimeout(() => (shakeAnimation = false), 600);
      }
      display = 'Error';
      hasError = true;
    }
  }

  function handleClear() {
    display = '0';
    expression = '';
    hasError = false;
  }

  function handleClearEntry() {
    display = '0';
    hasError = false;
  }

  function handleBackspace() {
    if (hasError) return;

    if (display.length > 1) {
      display = display.slice(0, -1);
    } else {
      display = '0';
    }

    if (expression.length > 0) {
      expression = expression.slice(0, -1);
    }
  }

  function handleToggleSign() {
    if (hasError) return;
    const num = parseFloat(display);
    display = (-num).toString();
    expression = expression.slice(0, -display.length) + display;
  }

  function handleButtonClick(btn: string) {
    if (/^\d$/.test(btn)) {
      handleNumber(btn);
    } else if (btn === '.') {
      handleNumber('.');
    } else if (['+', '-', '*', '/', '%', '^'].includes(btn)) {
      handleOperator(btn);
    } else if (btn === '=') {
      handleEquals();
    } else if (btn === 'C') {
      handleClear();
    } else if (btn === 'CE') {
      handleClearEntry();
    } else if (btn === '+/-') {
      handleToggleSign();
    } else if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'pi', 'e'].includes(btn)) {
      handleFunction(btn);
    } else if (btn === '(' || btn === ')') {
      handleParenthesis(btn);
    }
  }

  function handleKeyDown(e: KeyboardEvent | null = null) {
    if (!e) return;
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      handleNumber(e.key);
    } else if (e.key === '.') {
      e.preventDefault();
      handleNumber('.');
    } else if (['+', '-', '*', '/', '%'].includes(e.key)) {
      e.preventDefault();
      handleOperator(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      handleEquals();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClear();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handleBackspace();
    }
  }

  function toggleHistory() {
    showHistory = !showHistory;
  }

  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });
</script>

<div class="calculator" class:shake={shakeAnimation}>
  <div class="calculator-header">
    <button class="mode-toggle" onclick={() => (isScientific = !isScientific)} aria-label="Switch to {isScientific ? 'Standard' : 'Scientific'} mode">
      {isScientific ? 'Standard' : 'Scientific'}
    </button>
    <button class="history-btn" onclick={toggleHistory} aria-label="{showHistory ? 'Hide' : 'Show'} calculation history">
      {showHistory ? 'Hide' : 'History'}
    </button>
  </div>

  <div class="display-section">
    <div class="expression-display" aria-live="polite">{expression || '0'}</div>
    <div class="result-display" aria-live="polite" role="status">{display}</div>
  </div>

  <div class="buttons-section">
    {#if !isScientific}
      <div class="button-row">
        <button class="btn-function" onclick={() => handleClear()} aria-label="Clear all">C</button>
        <button class="btn-function" onclick={() => handleClearEntry()} aria-label="Clear entry">CE</button>
        <button class="btn-function" onclick={() => handleBackspace()} aria-label="Backspace">⌫</button>
        <button class="btn-function" onclick={() => handleOperator('%')} aria-label="Percent">%</button>
      </div>

      {#each standardButtons as row}
        <div class="button-row">
          {#each row as btn}
            <button
              class="btn"
              class:btn-operator={['+', '-', '*', '/', '='].includes(btn)}
              onclick={() => handleButtonClick(btn)}
              aria-label={btn === '=' ? 'Equals' : btn === '*' ? 'Multiply' : btn === '/' ? 'Divide' : btn === '+' ? 'Plus' : btn === '-' ? 'Minus' : btn}
            >
              {btn}
            </button>
          {/each}
        </div>
      {/each}

      <div class="button-row">
        <button class="btn btn-extended" onclick={() => handleToggleSign()} aria-label="Toggle sign">+/-</button>
        <button class="btn" onclick={() => handleButtonClick('.')}>.</button>
        <button class="btn" onclick={() => handleButtonClick('=')}>=</button>
      </div>
    {:else}
      <div class="button-row">
        <button class="btn-function" onclick={() => handleClear()} aria-label="Clear all">C</button>
        <button class="btn-function" onclick={() => handleClearEntry()} aria-label="Clear entry">CE</button>
        <button class="btn-function" onclick={() => handleBackspace()} aria-label="Backspace">⌫</button>
        <button class="btn-function" onclick={() => handleToggleSign()} aria-label="Toggle sign">+/-</button>
      </div>

      {#each scientificButtons as row}
        <div class="button-row">
          {#each row as btn}
            <button
              class="btn"
              class:btn-operator={['+', '-', '*', '/', '='].includes(btn)}
              class:btn-function={['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'pi', 'e'].includes(btn)}
              onclick={() => handleButtonClick(btn)}
              aria-label={btn === '=' ? 'Equals' : btn === '*' ? 'Multiply' : btn === '/' ? 'Divide' : btn === '+' ? 'Plus' : btn === '-' ? 'Minus' : btn === 'sin' ? 'Sine' : btn === 'cos' ? 'Cosine' : btn === 'tan' ? 'Tangent' : btn === 'log' ? 'Logarithm' : btn === 'ln' ? 'Natural logarithm' : btn === 'sqrt' ? 'Square root' : btn === 'pi' ? 'Pi' : btn === 'e' ? "Euler's number" : btn === '(' ? 'Left parenthesis' : btn === ')' ? 'Right parenthesis' : btn === '^' ? 'Power' : btn}
            >
              {btn}
            </button>
          {/each}
        </div>
      {/each}

      <div class="button-row">
        <button class="btn" onclick={() => handleButtonClick('(')}>(</button>
        <button class="btn" onclick={() => handleButtonClick(')')}>)</button>
        <button class="btn btn-extended" onclick={() => handleButtonClick('=')}>=</button>
      </div>
    {/if}
  </div>

  {#if showHistory && history.getSize() > 0}
    <div class="history-panel">
      <h3>History</h3>
      <div class="history-list">
        {#each history.getHistory() as entry}
          <div class="history-item">
            <span class="history-expr">{entry.expression}</span>
            <span class="history-result">= {entry.result.toFixed(8).replace(/\.?0+$/, '')}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  @import './calculator.css';
</style>
