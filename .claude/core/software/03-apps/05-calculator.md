# 05 - Calculator App
## WebOS | MAIS+ Framework v10.3.2

---

## Purpose

Scientific and standard calculator with Plasma 6 (KDE) aesthetic. Keyboard-driven, expression-based, history tracking.

---

## App Manifest

```typescript
{
  id: 'calculator',
  name: 'Calculator',
  version: '1.0.0',
  description: 'Standard and scientific calculator',
  icon: 'src/apps/calculator/icon.svg',
  category: 'utility',
  entrypoint: 'src/apps/calculator/Calculator.svelte',
  windowDefaults: {
    width: 380,
    height: 600,
    minWidth: 300,
    minHeight: 400,
    resizable: false
  },
  permissions: {}
}
```

---

## Layout

### Standard Mode

```
[Display: 0 (result) | 3+5 (expression)]
[Button Grid - 4x5]
```

### Scientific Mode

```
[Display: same]
[Scientific Functions - 4 rows]
[Button Grid - 4x5]
```

### Display

**Top Line**: Result (--os-text-primary, aligned right, large font)
**Bottom Line**: Expression (--os-text-muted, smaller font)

---

## Button Grid — Standard Mode

```
Row 1:  [ C ]  [ ← ]  [ % ]  [ ÷ ]
Row 2:  [ 7 ]  [ 8 ]  [ 9 ]  [ × ]
Row 3:  [ 4 ]  [ 5 ]  [ 6 ]  [ − ]
Row 4:  [ 1 ]  [ 2 ]  [ 3 ]  [ + ]
Row 5:  [ 0 ]  [ . ]  [ = ]  [ = ]
```

### Button Colors

| Button | Color | Token |
|--------|-------|-------|
| Numbers (0-9) | Secondary | --os-surface-raised |
| Operations (+−×÷) | Accent | --os-accent |
| Clear (C) | Warning | --os-warning |
| Backspace (←) | Muted | --os-border-default |
| Equals (=) | Success | --os-success |
| Percent (%) | Info | --os-info |

### Scientific Functions (when enabled)

```
Row 1:  [ sin ]  [ cos ]  [ tan ]  [ π ]
Row 2:  [ log ]  [ ln  ]  [ x^y ]  [ e ]
Row 3:  [ √x ]  [ 1/x ]  [ x! ]  [ ± ]
Row 4:  [ deg ]  [ rad ]  [ ( ]  [ ) ]
```

---

## Keyboard Input

| Key | Action |
|-----|--------|
| 0-9 | Append digit |
| . | Add decimal point |
| + − × ÷ | Add operation |
| = Enter | Calculate |
| C Delete | Clear expression |
| Backspace ← | Remove last char |
| % | Percent operation |
| * / + − | Operators (keyboard) |
| ( ) | Parentheses (scientific) |
| s | sin |
| c | cos |
| t | tan |
| l | log |
| r | sqrt |
| ! | factorial |
| p | pi |
| e | euler |
| Shift+= | Plus (keyboard) |

---

## Operations

### Basic

| Operator | Symbol | Effect |
|----------|--------|--------|
| Add | + | a + b |
| Subtract | − | a - b |
| Multiply | × | a * b |
| Divide | ÷ | a / b |
| Percent | % | a * (b/100) |

### Scientific (when enabled)

| Function | Symbol | Input | Output |
|----------|--------|-------|--------|
| Sine | sin | radians | [-1, 1] |
| Cosine | cos | radians | [-1, 1] |
| Tangent | tan | radians | ℝ |
| Logarithm | log | x > 0 | ℝ |
| Natural Log | ln | x > 0 | ℝ |
| Square Root | √x | x >= 0 | [0, ∞) |
| Reciprocal | 1/x | x ≠ 0 | ℝ\{0} |
| Power | x^y | x,y ∈ ℝ | depends |
| Factorial | x! | x ∈ [0,170] | x! |
| Negate | ± | any | -x |

---

## History

- Stores last 20 calculations (session-based, not persistent)
- Format: "expression = result"
- Example: "3 + 5 = 8"
- Display: Scrollable list (toggle button or Ctrl+H)
- Click to recall calculation

### History Entry Format

```
[1] 5+3 = 8
[2] 12÷4 = 3
[3] sin(π) = 0
...
[20] 2^10 = 1024
```

---

## Error Handling

### L1 — Division by Zero

- State: `error_state`
- Display: "Cannot divide by zero" (red text)
- Animation: Shake the display (os-error-shake keyframe)
- Action: Clear and reset on next input

### L2 — Parse Error

- State: `error_state`
- Example: "(5 + )" or "5 ** 3"
- Display: "Syntax error" (red text)
- Animation: Shake
- Action: Clear on next digit

### L3 — Overflow

- State: `error_state`
- Example: "999999999^999999999"
- Display: "Result too large" (red text)
- Action: Clear on next input

### L4 — Domain Error (Math)

- State: `error_state`
- Example: "sqrt(-5)" or "log(0)"
- Display: "Domain error: {function}" (red text)
- Action: Clear on next input

---

## Precision

- Display: 14 significant digits (IEEE 754 native)
- Internal: Full JavaScript Number precision
- Rounding: Round half-up for display
- Example: 1/3 = 0.33333333333333 (14 digits)

---

## Component States

| State | Trigger | Display | Actions |
|-------|---------|---------|---------|
| idle | Start or clear | "0" | Input enabled |
| expression_building | Digit/operator entered | "3+5" | Input enabled |
| result_shown | = pressed | "8" (large) | More ops or clear |
| error_state | Division by zero / parse error | Red error msg | Shake, clear on next |
| scientific_mode | Shift+S or menu toggle | Extended button grid | Scientific ops enabled |

---

## Visual Styling (MAIS Tokens)

```css
/* Calculator container */
.calculator {
  background: var(--os-surface-raised);
  border-radius: var(--os-radius-window);
  padding: var(--os-space-4);
  box-shadow: var(--os-shadow-window);
  width: 380px;
  display: flex;
  flex-direction: column;
  gap: var(--os-space-4);
}

/* Display */
.display {
  background: var(--os-surface-sunken);
  border: 1px solid var(--os-border-default);
  border-radius: var(--os-radius-md);
  padding: var(--os-space-3);
  text-align: right;
}

.display-result {
  color: var(--os-text-primary);
  font-size: var(--os-text-2xl);
  font-weight: var(--os-weight-semibold);
  font-family: var(--os-font-mono);
  line-height: 1.4;
}

.display-expression {
  color: var(--os-text-muted);
  font-size: var(--os-text-sm);
  font-family: var(--os-font-mono);
}

.display.error {
  background: var(--os-error-subtle);
  border-color: var(--os-error);
  animation: os-error-shake var(--os-dur-normal) var(--os-ease-default);
}

.display.error .display-result {
  color: var(--os-error);
}

/* Button grid */
.button-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--os-space-2);
}

/* Button base */
.button {
  background: var(--os-surface-raised);
  border: 1px solid var(--os-border-subtle);
  border-radius: var(--os-radius-md);
  padding: var(--os-space-3);
  font-size: var(--os-text-lg);
  font-weight: var(--os-weight-semibold);
  cursor: pointer;
  transition: all var(--os-dur-fast) var(--os-ease-default);
}

.button:hover {
  background: var(--os-wash-neutral);
  border-color: var(--os-border-default);
}

.button:active {
  transform: scale(0.96);
  background: var(--os-accent-subtle);
}

/* Button variants */
.button.number {
  color: var(--os-text-primary);
  background: var(--os-surface-raised);
}

.button.operator {
  background: var(--os-accent-subtle);
  color: var(--os-accent);
  border-color: var(--os-accent);
  font-weight: var(--os-weight-bold);
}

.button.operator:hover {
  background: var(--os-accent);
  color: var(--os-accent-on);
}

.button.clear {
  background: var(--os-warning-subtle);
  color: var(--os-warning);
  border-color: var(--os-warning);
}

.button.clear:hover {
  background: var(--os-warning);
  color: var(--os-accent-on);
}

.button.equals {
  background: var(--os-success-subtle);
  color: var(--os-success);
  border-color: var(--os-success);
  grid-column: span 2;
}

.button.equals:hover {
  background: var(--os-success);
  color: var(--os-accent-on);
}

/* History panel */
.history-panel {
  background: var(--os-surface-soft);
  border-radius: var(--os-radius-md);
  padding: var(--os-space-3);
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid var(--os-border-subtle);
  display: none;
}

.history-panel.visible {
  display: block;
}

.history-item {
  padding: var(--os-space-2);
  border-bottom: 1px solid var(--os-border-subtle);
  font-family: var(--os-font-mono);
  font-size: var(--os-text-sm);
  color: var(--os-text-secondary);
  cursor: pointer;
  transition: background var(--os-dur-fast) var(--os-ease-default);
}

.history-item:hover {
  background: var(--os-wash-accent);
}

.history-item:last-child {
  border-bottom: none;
}
```

---

*05-calculator.md | WebOS | MAIS+ Framework v10.3.2*
