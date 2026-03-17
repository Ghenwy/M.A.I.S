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
    <div class="expression-display">{expression || '0'}</div>
    <div class="result-display">{display}</div>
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
        <button class="btn btn-extended" onclick={() => handleToggleSign()}>+/-</button>
        <button class="btn" onclick={() => handleButtonClick('.')}>.</button>
        <button class="btn" onclick={() => handleButtonClick('=')}>=</button>
      </div>
    {:else}
      <div class="button-row">
        <button class="btn-function" onclick={() => handleClear()}>C</button>
        <button class="btn-function" onclick={() => handleClearEntry()}>CE</button>
        <button class="btn-function" onclick={() => handleBackspace()}>⌫</button>
        <button class="btn-function" onclick={() => handleToggleSign()}>+/-</button>
      </div>

      {#each scientificButtons as row}
        <div class="button-row">
          {#each row as btn}
            <button
              class="btn"
              class:btn-operator={['+', '-', '*', '/', '='].includes(btn)}
              class:btn-function={['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'pi', 'e'].includes(btn)}
              onclick={() => handleButtonClick(btn)}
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
  .calculator {
    display: flex;
    flex-direction: column;
    height: 100%;
    background-color: var(--os-surface-base);
    color: var(--os-text-primary);
    padding: var(--os-space-4);
    gap: var(--os-space-3);
    font-family: var(--os-font-sans);
  }

  .calculator.shake {
    animation: shake 0.6s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
  }

  @keyframes shake {
    10%,
    90% {
      transform: translate3d(-2px, 0, 0);
    }
    20%,
    80% {
      transform: translate3d(4px, 0, 0);
    }
    30%,
    50%,
    70% {
      transform: translate3d(-8px, 0, 0);
    }
    40%,
    60% {
      transform: translate3d(8px, 0, 0);
    }
  }

  .calculator-header {
    display: flex;
    gap: var(--os-space-2);
    justify-content: space-between;
    margin-bottom: var(--os-space-2);
  }

  .mode-toggle,
  .history-btn {
    padding: var(--os-space-2) var(--os-space-3);
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    color: var(--os-text-primary);
    border-radius: 4px;
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition: all 0.2s;
  }

  .mode-toggle:hover,
  .history-btn:hover {
    background-color: var(--os-surface-hover);
    border-color: var(--os-border-default);
  }

  .display-section {
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: 6px;
    padding: var(--os-space-3);
    margin-bottom: var(--os-space-3);
    text-align: right;
  }

  .expression-display {
    font-size: var(--os-text-sm);
    color: var(--os-text-muted);
    min-height: 20px;
    margin-bottom: var(--os-space-1);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-display {
    font-size: 32px;
    font-weight: var(--os-weight-bold);
    color: var(--os-text-primary);
    line-height: 1;
    word-wrap: break-word;
    word-break: break-all;
  }

  .buttons-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
  }

  .button-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: var(--os-space-2);
  }

  .btn,
  .btn-function {
    padding: var(--os-space-3);
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    color: var(--os-text-primary);
    border-radius: 4px;
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition: background-color 0.2s, border-color 0.2s, transform 0.1s ease;
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .btn:hover,
  .btn-function:hover {
    background-color: var(--os-surface-hover);
    border-color: var(--os-border-default);
    transform: translateY(-1px);
  }

  .btn:active,
  .btn-function:active {
    transform: translateY(1px) scale(0.95);
    background-color: var(--os-surface-pressed);
  }

  .btn-operator {
    background-color: var(--os-accent);
    color: var(--os-surface-base);
    border-color: var(--os-accent);
    font-weight: var(--os-weight-bold);
  }

  .btn-operator:hover {
    background-color: var(--os-accent-hover);
    border-color: var(--os-accent-hover);
  }

  .btn-function {
    background-color: var(--os-info);
    color: var(--os-surface-base);
    border-color: var(--os-info);
    font-weight: var(--os-weight-medium);
    font-size: var(--os-text-xs);
  }

  .btn-function:hover {
    background-color: var(--os-info-hover);
    border-color: var(--os-info-hover);
  }

  .btn-extended {
    grid-column: span 2;
  }

  .history-panel {
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: 6px;
    padding: var(--os-space-3);
    max-height: 30%;
    overflow-y: auto;
  }

  .history-panel h3 {
    margin: 0 0 var(--os-space-2) 0;
    font-size: var(--os-text-sm);
    color: var(--os-text-muted);
    font-weight: var(--os-weight-semibold);
  }

  .history-list {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-1);
  }

  .history-item {
    display: flex;
    justify-content: space-between;
    gap: var(--os-space-2);
    padding: var(--os-space-1);
    border-bottom: 1px solid var(--os-border-subtle);
    font-size: var(--os-text-xs);
  }

  .history-item:last-child {
    border-bottom: none;
  }

  .history-expr {
    color: var(--os-text-muted);
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .history-result {
    color: var(--os-text-primary);
    font-weight: var(--os-weight-semibold);
  }

  @media (prefers-reduced-motion: reduce) {
    .calculator.shake { animation: none; }
    .btn, .btn-function, .mode-toggle, .history-btn { transition: none; }
    .btn:hover, .btn-function:hover { transform: none; }
    .btn:active, .btn-function:active { transform: none; }
  }
</style>
