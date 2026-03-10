/**
 * Centralized selector map for Agent Lab E2E tests.
 * Prefers data-testid; falls back to class selector for backward compat.
 */
export const SEL = {
  // Control panel
  controlPanel:    '[data-testid="control-panel"], .control-panel',
  btnRunEval:      '[data-testid="btn-run-eval"]',
  btnRsiCycle:     '[data-testid="btn-rsi-cycle"]',
  btnDiagnose:     '[data-testid="btn-diagnose"]',

  // Score matrix
  scoreMatrix:     '[data-testid="score-matrix"]',
  agentRow: (name: string) => `[data-testid="agent-row-${name}"]`,

  // Agent detail pane
  agentDetail:     '[data-testid="agent-detail"]',
  agentDetailEmpty:'[data-testid="agent-detail-empty"]',

  // Iteration status bar
  iterBar:         '[data-testid="iter-status-bar"]',
  iterItem: (n: number) => `[data-testid="iter-item-${n}"]`,

  // Regression alert
  regressionAlert: '[data-testid="regression-alert"]',

  // RSI history panel
  rsiHistoryPanel: '[data-testid="rsi-history-panel"]',
  historyItem:     '[data-testid="history-item"]',

  // Terminal pane
  terminalPane:    '[data-testid="terminal-pane"]',
  terminalContent: '[data-testid="terminal-content"]',
} as const;
